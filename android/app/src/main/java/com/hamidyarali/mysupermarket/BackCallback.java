package com.hamidyarali.mysupermarket;

import android.app.Activity;
import android.webkit.ValueCallback;

/** Receives the result of window.__ic.back(): 'exit' | 'game' | 'menu' | 'busy'. Only 'exit' (or no result) closes the app. */
final class BackCallback implements ValueCallback<String> {
    private final Activity act;
    BackCallback(Activity a) { act = a; }
    @Override public void onReceiveValue(String v) {
        if (v == null || v.contains("exit")) act.finish();
    }
}
