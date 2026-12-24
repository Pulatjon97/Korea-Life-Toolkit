package app.korealifetoolkit;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.AtomicFile;
import android.util.Log;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Shows the screens bundled in assets/web and keeps the person's records in one private file.
 * Everything stays on the device: requests are answered from the app itself, never the network.
 */
public class MainActivity extends Activity {
    /** A made-up address. ".invalid" can never be a real website. */
    private static final String HOST = "app.korealifetoolkit.invalid";
    private static final String HOME = "https://" + HOST + "/dashboard";
    private static final int NIGHT = Color.parseColor("#0a0b12");
    private static final int DAY = Color.parseColor("#f7f7fb");
    /** View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, added in Android 8. */
    private static final int LIGHT_NAVIGATION_BAR = 0x10;

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        web.addJavascriptInterface(new Bridge(), "KoreaLife");
        web.setWebViewClient(new Screens());
        setContentView(web);
        web.loadUrl(HOME);
    }

    /** The screens decide what Back closes. When there's nothing left to close, leave the app. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? window.goBack() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        // Language and day or night are cookies. Write them now rather than some seconds later.
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** What the screens can ask of the device. See android/app/on-device/storage.ts. */
    private class Bridge {
        /** Writes a new copy before replacing the old one, so a crash can't lose both. */
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "records.json"));

        @JavascriptInterface
        public synchronized String load() throws IOException {
            try {
                return new String(file.readFully(), StandardCharsets.UTF_8);
            } catch (FileNotFoundException firstTime) {
                return null;
            }
        }

        @JavascriptInterface
        public synchronized boolean save(String text) {
            FileOutputStream out = null;
            try {
                out = file.startWrite();
                out.write(text.getBytes(StandardCharsets.UTF_8));
                file.finishWrite(out);
                return true;
            } catch (IOException error) {
                Log.e("KoreaLifeToolkit", "Could not save", error);
                if (out != null) file.failWrite(out);
                return false;
            }
        }

        @JavascriptInterface
        public void setTheme(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    paintSystemBars(dark);
                }
            });
        }
    }

    @SuppressWarnings("deprecation")
    private void paintSystemBars(boolean dark) {
        int color = dark ? NIGHT : DAY;
        int darkIcons = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | LIGHT_NAVIGATION_BAR;
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : darkIcons);
        web.setBackgroundColor(color);
    }

    private class Screens extends WebViewClient {
        private final Map<String, String> types = new HashMap<String, String>();

        Screens() {
            types.put("js", "text/javascript");
            types.put("css", "text/css");
            types.put("woff2", "font/woff2");
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri address = request.getUrl();
            if (!HOST.equals(address.getHost())) return notFound();
            String path = address.getPath();
            boolean isAsset = path != null && path.startsWith("/assets/");
            // Every screen is the same page, which then reads the address.
            String name = isAsset ? "web" + path : "web/index.html";
            String type = types.get(name.substring(name.lastIndexOf('.') + 1));
            try {
                InputStream body = getAssets().open(name);
                return new WebResourceResponse(type == null ? "text/html" : type, "UTF-8", body);
            } catch (IOException missing) {
                return notFound();
            }
        }

        private WebResourceResponse notFound() {
            WebResourceResponse response =
                new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            response.setStatusCodeAndReasonPhrase(404, "Not Found");
            return response;
        }

        /** Official exam pages open in the person's own browser. */
        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            Uri address = Uri.parse(url);
            if (HOST.equals(address.getHost())) return false;
            String scheme = address.getScheme();
            if ("https".equals(scheme) || "http".equals(scheme)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, address));
                } catch (ActivityNotFoundException noBrowser) {
                    Log.w("KoreaLifeToolkit", "No browser to open " + url);
                }
            }
            return true;
        }
    }
}
