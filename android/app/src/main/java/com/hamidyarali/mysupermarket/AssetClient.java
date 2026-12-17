package com.hamidyarali.mysupermarket;

import android.app.Activity;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;

/** Serves assets/www/* at https://appassets.androidplatform.net/ (secure context, no network).
 *  Any other http(s) host is answered locally with 404, so the app never reaches the internet. */
final class AssetClient extends WebViewClient {
    private static final String HOST = "appassets.androidplatform.net";
    private final Activity act;
    AssetClient(Activity a) { act = a; }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (u == null) return null;
        String sc = u.getScheme();
        if (!"https".equals(sc) && !"http".equals(sc)) return null; // data:, blob: ... default handling
        if (HOST.equals(u.getHost())) {
            String p = u.getPath();
            if (p == null || "/".equals(p)) p = "/index.html";
            if (!p.contains("..")) {
                p = p.substring(1);
                try {
                    InputStream in = act.getAssets().open("www/" + p);
                    return new WebResourceResponse(mime(p), "UTF-8", in);
                } catch (IOException e) { /* fall through to 404 */ }
            }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        return !(u != null && HOST.equals(u.getHost()));
    }

    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        act.recreate(); // the renderer died (low memory): recreate the activity instead of crashing
        return true;
    }
}
