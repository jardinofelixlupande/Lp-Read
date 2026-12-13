package __PKG__;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * LPRead – recebe PDFs enviados pelo Android (ACTION_VIEW e ACTION_SEND, incluindo content://).
 * O ficheiro é copiado em blocos (sem Base64) para a cache da app; o JavaScript lê-o por convertFileSrc
 * (ou, em plano B, por readChunk). Os documentos ficam em fila até o JavaScript os receber, mesmo que a app
 * ainda esteja a arrancar, e são recuperados se o processo morrer a meio (ficheiro + ficheiro .meta na cache).
 * Cada item tem um "id" próprio: erros e ficheiros são retirados da fila com discard({id}) (e, por compatibilidade, discard({path})).
 */
@CapacitorPlugin(name = "Incoming")
public class IncomingPlugin extends Plugin {
    static final int API = 2;
    private static final long MAX_BYTES = 300L * 1024 * 1024;
    private static final long KEEP_MS = 6L * 60 * 60 * 1000;     // ficheiros temporários mais velhos são apagados
    private static final long RECOVER_MS = 30L * 60 * 1000;      // janela em que um PDF interrompido ainda é retomado
    private static final long ORPHAN_MS = 10L * 60 * 1000;       // ficheiros sem .meta só são apagados depois disto
    private static final int HEAD = 1024;                        // o cabeçalho %PDF- pode não estar no byte 0
    private static final List<JSObject> pending = new ArrayList<>();
    private static IncomingPlugin instance;
    private static String lastUri = "";
    private static long lastAt = 0;

    @Override
    public void load() {
        instance = this;
        try {
            recover(getContext().getApplicationContext());
        } catch (Exception ignored) {
        }
    }

    // ---------------------------------------------------------------- receção

    /** Chamado pela MainActivity em onCreate e onNewIntent. */
    @SuppressWarnings("deprecation")
    static void deliver(final Context ctx, final Intent intent) {
        if (intent == null || intent.getBooleanExtra("dm_handled", false)) return;
        Uri uri = null;
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
            if (uri == null) {
                ClipData clip = intent.getClipData();
                if (clip != null && clip.getItemCount() > 0) uri = clip.getItemAt(0).getUri();
            }
        } else if (Intent.ACTION_SEND.equals(action)) {
            if (Build.VERSION.SDK_INT >= 33) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
            else uri = (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri == null) {
                ClipData clip = intent.getClipData();
                if (clip != null && clip.getItemCount() > 0) uri = clip.getItemAt(0).getUri();
            }
        }
        if (uri == null) return;
        intent.putExtra("dm_handled", true);
        final Uri source = uri;
        synchronized (pending) {   // o mesmo URI entregue duas vezes seguidas (onCreate + onNewIntent) conta uma só vez
            long now = System.currentTimeMillis();
            if (source.toString().equals(lastUri) && now - lastAt < 3000) return;
            lastUri = source.toString();
            lastAt = now;
        }
        final Context app = ctx.getApplicationContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                publish(copy(app, source));
            }
        }).start();
    }

    private static void publish(JSObject file) {
        file.put("id", UUID.randomUUID().toString());
        synchronized (pending) {
            pending.add(file);
        }
        IncomingPlugin p = instance;
        if (p != null) p.notifyListeners("fileReceived", file, true);
    }

    private static String displayName(ContentResolver cr, Uri uri) {
        String name = null;
        if ("content".equals(uri.getScheme())) {
            Cursor c = null;
            try {
                c = cr.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null);
                if (c != null && c.moveToFirst()) name = c.getString(0);
            } catch (Exception ignored) {
            } finally {
                if (c != null) c.close();
            }
        }
        if (name == null || name.isEmpty()) name = uri.getLastPathSegment();
        if (name == null || name.isEmpty()) name = "documento.pdf";
        return name.replace('\n', ' ').replace('\r', ' ');
    }

    private static File incomingDir(Context ctx) {
        File dir = new File(ctx.getCacheDir(), "incoming");
        dir.mkdirs();
        return dir;
    }

    /** true se "%PDF-" aparece nos primeiros bytes (a norma admite lixo antes do cabeçalho). */
    static boolean hasPdfHeader(byte[] b, int n) {
        for (int i = 0; i + 4 < n; i++) {
            if (b[i] == '%' && b[i + 1] == 'P' && b[i + 2] == 'D' && b[i + 3] == 'F' && b[i + 4] == '-') return true;
        }
        return false;
    }

    private static void cleanOld(File dir) {
        File[] old = dir.listFiles();
        if (old == null) return;
        long now = System.currentTimeMillis();
        for (File f : old) {
            long age = now - f.lastModified();
            if (age > KEEP_MS) f.delete();
            else if (age > ORPHAN_MS && f.getName().endsWith(".pdf") && !new File(f.getPath() + ".meta").exists()) f.delete();
        }
    }

    private static void writeMeta(File pdf, String name, long size) {
        try {
            FileOutputStream os = new FileOutputStream(new File(pdf.getPath() + ".meta"));
            try {
                os.write((name + "\n" + size + "\n").getBytes(StandardCharsets.UTF_8));
            } finally {
                os.close();
            }
        } catch (Exception ignored) {
        }
    }

    /** Copia o conteúdo de uri para a cache. Devolve {path,name,size} ou {error}. */
    static JSObject copy(Context ctx, Uri uri) {
        JSObject out = new JSObject();
        File dst = null;
        try {
            ContentResolver cr = ctx.getContentResolver();
            String name = displayName(cr, uri);
            File dir = incomingDir(ctx);
            cleanOld(dir);
            dst = new File(dir, UUID.randomUUID() + ".pdf");
            InputStream in = cr.openInputStream(uri);
            if (in == null) throw new FileNotFoundException("sem fluxo");
            OutputStream os = new FileOutputStream(dst);
            long total = 0;
            try {
                // 1) lê o início por inteiro (um fornecedor de conteúdo pode devolver leituras curtas) e valida o cabeçalho
                byte[] head = new byte[HEAD];
                int hl = 0;
                while (hl < head.length) {
                    int r = in.read(head, hl, head.length - hl);
                    if (r < 0) break;
                    hl += r;
                }
                if (hl == 0) {
                    out.put("error", "empty");
                    return fail(out, dst, os, in);
                }
                if (!hasPdfHeader(head, hl)) {
                    out.put("error", "invalid");
                    return fail(out, dst, os, in);
                }
                os.write(head, 0, hl);
                total = hl;
                // 2) resto do ficheiro
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) != -1) {
                    if (n == 0) continue;
                    total += n;
                    if (total > MAX_BYTES) {
                        out.put("error", "too_large");
                        return fail(out, dst, os, in);
                    }
                    os.write(buf, 0, n);
                }
            } finally {
                try { os.close(); } catch (Exception ignored) { }
                try { in.close(); } catch (Exception ignored) { }
            }
            writeMeta(dst, name, total);
            out.put("path", dst.getAbsolutePath());
            out.put("name", name);
            out.put("size", total);
        } catch (SecurityException e) {
            out.put("error", "no_permission");
            if (dst != null) dst.delete();
        } catch (FileNotFoundException e) {
            out.put("error", "not_found");
            if (dst != null) dst.delete();
        } catch (IOException e) {
            String m = String.valueOf(e.getMessage());
            out.put("error", m.contains("ENOSPC") || m.contains("No space") ? "no_space" : "read_failed");
            if (dst != null) dst.delete();
        } catch (Exception e) {
            out.put("error", "read_failed");
            if (dst != null) dst.delete();
        }
        return out;
    }

    private static JSObject fail(JSObject out, File dst, OutputStream os, InputStream in) {
        try { os.close(); } catch (Exception ignored) { }
        try { in.close(); } catch (Exception ignored) { }
        if (dst != null) dst.delete();
        return out;
    }

    /** Retoma PDFs copiados antes de o processo morrer (têm .meta e menos de 30 min) e limpa o que ficou velho. */
    private static void recover(Context ctx) {
        File dir = incomingDir(ctx);
        cleanOld(dir);
        File[] list = dir.listFiles();
        if (list == null) return;
        long now = System.currentTimeMillis();
        for (File f : list) {
            if (!f.getName().endsWith(".pdf")) continue;
            File meta = new File(f.getPath() + ".meta");
            if (!meta.exists() || now - f.lastModified() > RECOVER_MS) continue;
            boolean known = false;
            synchronized (pending) {
                for (JSObject o : pending) if (f.getAbsolutePath().equals(o.getString("path"))) known = true;
            }
            if (known) continue;
            try {
                byte[] raw = new byte[(int) Math.min(meta.length(), 4096)];
                FileInputStream is = new FileInputStream(meta);
                int len;
                try {
                    len = is.read(raw);
                } finally {
                    is.close();
                }
                String[] parts = new String(raw, 0, Math.max(0, len), StandardCharsets.UTF_8).split("\n");
                JSObject o = new JSObject();
                o.put("id", UUID.randomUUID().toString());
                o.put("path", f.getAbsolutePath());
                o.put("name", parts.length > 0 && !parts[0].isEmpty() ? parts[0] : "documento.pdf");
                o.put("size", f.length());
                synchronized (pending) {
                    pending.add(o);
                }
            } catch (Exception ignored) {
            }
        }
    }

    /** Só apaga ficheiros que estão mesmo dentro de cache/incoming. */
    private static boolean deleteTemp(Context ctx, String path) {
        if (path == null || path.isEmpty()) return false;
        try {
            File f = new File(path).getCanonicalFile();
            File dir = incomingDir(ctx).getCanonicalFile();
            if (!dir.equals(f.getParentFile())) return false;
            new File(f.getPath() + ".meta").delete();
            return !f.exists() || f.delete();
        } catch (Exception e) {
            return false;
        }
    }

    // ---------------------------------------------------------------- métodos para o JavaScript

    @PluginMethod
    public void getPending(PluginCall call) {
        JSArray list = new JSArray();
        synchronized (pending) {
            for (JSObject o : pending) list.put(o);
        }
        JSObject r = new JSObject();
        r.put("files", list);
        call.resolve(r);
    }

    @PluginMethod
    public void discard(PluginCall call) {
        String id = call.getString("id");
        String path = call.getString("path");
        Context ctx = getContext().getApplicationContext();
        synchronized (pending) {
            for (int i = pending.size() - 1; i >= 0; i--) {
                JSObject o = pending.get(i);
                boolean byId = id != null && !id.isEmpty() && id.equals(o.getString("id"));
                boolean byPath = path != null && !path.isEmpty() && path.equals(o.getString("path"));
                if (byId || byPath) {
                    deleteTemp(ctx, o.getString("path"));
                    pending.remove(i);
                }
            }
        }
        deleteTemp(ctx, path);   // compatibilidade: chamadas antigas só com path
        call.resolve();
    }

    /** Impressão digital (8 caracteres) do certificado que assinou esta instalação: igual em todas as versões = atualiza por cima. */
    private String signature() {
        try {
            Signature[] sigs;
            if (Build.VERSION.SDK_INT >= 28) {
                PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                sigs = pi.signingInfo.getApkContentsSigners();
            } else {
                PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNATURES);
                sigs = pi.signatures;
            }
            byte[] d = MessageDigest.getInstance("SHA-256").digest(sigs[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int k = 0; k < 4; k++) sb.append(String.format("%02X", d[k]));
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    /** Prova de vida do plugin (o JavaScript mostra o resultado em ⋮ → rodapé). */
    @PluginMethod
    public void ping(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", true);
        r.put("api", API);
        r.put("sig", signature());
        synchronized (pending) {
            r.put("pending", pending.size());
        }
        call.resolve(r);
    }

    /** Leitura em blocos (alternativa à leitura direta quando o servidor local do WebView não serve o ficheiro). */
    @PluginMethod
    public void readChunk(PluginCall call) {
        try {
            String path = call.getString("path");
            if (path == null) {
                call.reject("caminho");
                return;
            }
            File f = new File(path).getCanonicalFile();
            File dir = incomingDir(getContext().getApplicationContext()).getCanonicalFile();
            if (!dir.equals(f.getParentFile())) {
                call.reject("caminho");
                return;
            }
            int off = call.getInt("offset", 0);
            int len = Math.max(0, Math.min(call.getInt("length", 1048576), 4 * 1048576));
            RandomAccessFile raf = new RandomAccessFile(f, "r");
            try {
                raf.seek(off);
                byte[] buf = new byte[len];
                int n = raf.read(buf);
                if (n < 0) n = 0;
                JSObject r = new JSObject();
                r.put("data", Base64.encodeToString(Arrays.copyOf(buf, n), Base64.NO_WRAP));
                call.resolve(r);
            } finally {
                raf.close();
            }
        } catch (Exception e) {
            call.reject(e.getClass().getSimpleName());
        }
    }

    /** Grava um ficheiro de texto em Transferências (backup). */
    @PluginMethod
    public void saveFile(PluginCall call) {
        try {
            String name = call.getString("name", "lpread-backup.json").replaceAll("[\\\\/:*?\"<>|]", "_");
            String text = call.getString("text");
            if (text == null) {
                call.reject("vazio");
                return;
            }
            byte[] data = text.getBytes("UTF-8");
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                ContentResolver cr = getContext().getContentResolver();
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) {
                    call.reject("sem_destino");
                    return;
                }
                OutputStream os = cr.openOutputStream(uri);
                try {
                    os.write(data);
                } finally {
                    os.close();
                }
                r.put("where", "Transferências");
            } else {
                File f = new File(getContext().getExternalFilesDir(null), name);
                FileOutputStream os = new FileOutputStream(f);
                try {
                    os.write(data);
                } finally {
                    os.close();
                }
                r.put("where", f.getAbsolutePath());
            }
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getClass().getSimpleName());
        }
    }
}
