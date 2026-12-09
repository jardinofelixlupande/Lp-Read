package __PKG__;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/** DMRead – Activity principal: regista o plugin "Incoming" e entrega-lhe os PDFs recebidos (Abrir com / Partilhar). */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingPlugin.class);
        registerPlugin(UpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        IncomingPlugin.deliver(this, getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        IncomingPlugin.deliver(this, intent);
    }
}
