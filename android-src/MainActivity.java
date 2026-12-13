package __PKG__;

import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import com.getcapacitor.BridgeActivity;

/** LPRead – Activity principal: regista os plugins "Incoming" e "Updater" e entrega ao primeiro os PDFs recebidos (Abrir com / Partilhar). */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingPlugin.class);   // tem de vir ANTES de super.onCreate (é aí que a ponte é criada)
        registerPlugin(UpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        deliver(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        deliver(intent);
    }

    private void deliver(Intent intent) {
        try {
            IncomingPlugin.deliver(this, intent);   // protegido por "dm_handled": entregar duas vezes não importa duas vezes
        } catch (Exception e) {
            Log.e("LPRead", "falha ao receber o PDF", e);
        }
    }
}
