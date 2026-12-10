package __PKG__;

import android.content.ClipData;
import android.content.ContentValues;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import java.security.MessageDigest;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import java.io.RandomAccessFile;
import java.util.Arrays;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * DMRead – recebe PDFs enviados pelo Android (ACTION_VIEW e ACTION_SEND, incluindo content://).
 * O ficheiro é copiado em blocos (sem Base64) para a cache da app; o JavaScript lê-o por convertFileSrc.
 * Os documentos ficam em fila até o JavaScript os receber, mesmo que a app ainda esteja a arrancar.
 */
@CapacitorPlugin(name = "Incoming")
public class IncomingPlugin extends Plugin {
    private static final long MAX_BYTES = 300L * 1024 * 1024;
    private static final long KEEP_MS = 6L * 60 * 60 * 1000;
    private static final List<JSObject> pending = new ArrayList<>();
    private static IncomingPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    /** Chamado pela MainActivity em onCreate e onNewIntent. */
    @SuppressWarnings("deprecation")
    static void deliver(final Context ctx, final Intent intent) {
        if (intent == null || intent.getBooleanExtra("dm_handled", false)) return;
        Uri uri = null;
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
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
        final Context app = ctx.getApplicationContext();
        new Thread(new Runnable() {
            @Override
            public void run() {
                publish(copy(app, source));
            }
        }).start();
    }

    private static void publish(JSObject file) {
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
        return name;
    }

    private static JSObject copy(Context ctx, Uri uri) {
        JSObject out = new JSObject();
        try {
            ContentResolver cr = ctx.getContentResolver();
            String name = displayName(cr, uri);
            File dir = new File(ctx.getCacheDir(), "incoming");
            dir.mkdirs();
            File[] old = dir.listFiles();
            if (old != null) {
                long limit = System.currentTimeMillis() - KEEP_MS;
                for (File f : old) if (f.lastModified() < limit) f.delete();
            }
            File dst = new File(dir, UUID.randomUUID() + ".pdf");
            long total = 0;
            boolean first = true;
            InputStream in = cr.openInputStream(uri);
            if (in == null) throw new FileNotFoundException("sem fluxo");
            OutputStream os = new FileOutputStream(dst);
            try {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) {
                    if (first) {
                        first = false;
                        if (n < 5 || buf[0] != '%' || buf[1] != 'P' || buf[2] != 'D' || buf[3] != 'F') {
                            os.close();
                            in.close();
                            dst.delete();
                            out.put("error", "invalid");
                            return out;
                        }
                    }
                    total += n;
                    if (total > MAX_BYTES) {
                        os.close();
                        in.close();
                        dst.delete();
                        out.put("error", "too_large");
                        return out;
                    }
                    os.write(buf, 0, n);
                }
            } finally {
                try { os.close(); } catch (Exception ignored) { }
                try { in.close(); } catch (Exception ignored) { }
            }
            if (total == 0) {
                dst.delete();
                out.put("error", "empty");
                return out;
            }
            out.put("path", dst.getAbsolutePath());
            out.put("name", name);
            out.put("size", total);
        } catch (SecurityException e) {
            out.put("error", "no_permission");
        } catch (FileNotFoundException e) {
            out.put("error", "not_found");
        } catch (Exception e) {
            out.put("error", "read_failed");
        }
        return out;
    }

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
        String path = call.getString("path");
        if (path != null) {
            File f = new File(path);
            File parent = f.getParentFile();
            if (parent != null && "incoming".equals(parent.getName())) f.delete();
            synchronized (pending) {
                for (int i = pending.size() - 1; i >= 0; i--) {
                    if (path.equals(pending.get(i).getString("path"))) pending.remove(i);
                }
            }
        }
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

    @PluginMethod
    public void ping(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", true);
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
            File f = new File(call.getString("path"));
            File parent = f.getParentFile();
            if (parent == null || !"incoming".equals(parent.getName())) {
                call.reject("caminho");
                return;
            }
            int off = call.getInt("offset", 0);
            int len = call.getInt("length", 1048576);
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
            String name = call.getString("name", "dmread-backup.json");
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
