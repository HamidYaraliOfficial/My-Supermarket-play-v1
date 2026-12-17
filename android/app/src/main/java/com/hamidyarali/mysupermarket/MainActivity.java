package com.hamidyarali.mysupermarket;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** My Supermarket - WebView shell. Developers: Hamid & Hamed Yarali.
 *  Java equivalent of the hand-written smali used by the offline build (android-shell/). */
public class MainActivity extends Activity {
    private WebView web;

    private void hideSystemUi() {
        Window w = getWindow();
        if (w == null) return;
        View d = w.getDecorView();
        if (d == null) return;
        // IMMERSIVE_STICKY | LAYOUT_FULLSCREEN | LAYOUT_HIDE_NAVIGATION | LAYOUT_STABLE | FULLSCREEN | HIDE_NAVIGATION
        d.setSystemUiVisibility(0x1706);
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        web.setWebViewClient(new AssetClient(this));
        web.setWebChromeClient(new WebChromeClient());
        web.setBackgroundColor(0xFF123B4A);
        setContentView(web);
        hideSystemUi();
        web.loadUrl("https://appassets.androidplatform.net/index.html");
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideSystemUi(); }

    @Override protected void onPause() {
        super.onPause();
        if (web != null) { web.evaluateJavascript("try{window.__ic&&window.__ic.pause&&window.__ic.pause()}catch(e){}", null); web.onPause(); }
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.evaluateJavascript("try{window.__ic&&window.__ic.resume&&window.__ic.resume()}catch(e){}", null); }
        hideSystemUi();
    }

    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){try{return (window.__ic&&window.__ic.back)?String(window.__ic.back()):'exit'}catch(e){return 'exit'}})()", new BackCallback(this));
    }

    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
