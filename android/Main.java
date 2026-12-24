package com.staymntl.daily;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** The MNTL. Daily app. It shows the live app, and falls back to the copy packed inside when there's no internet. */
public class Main extends Activity {
    static final String HOST = "bingtr33.github.io", PATH = "/mntl-daily/", HOME = "https://" + HOST + PATH;
    static final int PICK = 1, SAVE = 2, ASK = 3;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private byte[] saving;
    private volatile boolean packed; /* true once the live copy couldn't be reached */

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        /* Holding is how you start here, so Android's own long-press only runs in text boxes, for copy and paste. */
        web.setOnLongClickListener(v -> web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Bridge(), "MNTLApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        Remind.channel(this);
        web.loadUrl(HOME + where(getIntent()));
    }

    /** Opened from a reminder? Go straight to the right place. */
    private static String where(Intent i) {
        String go = i == null ? null : i.getStringExtra("go");
        return "move".equals(go) || "reflect".equals(go) ? "?go=" + go : "";
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); String g = where(i); if (!g.isEmpty()) web.loadUrl(HOME + g); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }
    @Override @SuppressWarnings("deprecation") public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }

    private boolean online() {
        ConnectivityManager c = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities n = c.getNetworkCapabilities(c.getActiveNetwork());
        return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private static boolean ours(Uri u) { return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(PATH); }

    private void js(String code) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (ours(u)) return false;
            String s = u.getScheme() == null ? "" : u.getScheme();
            String act = s.equals("tel") ? Intent.ACTION_DIAL : s.equals("sms") || s.equals("mailto") ? Intent.ACTION_SENDTO : s.equals("https") || s.equals("http") ? Intent.ACTION_VIEW : null;
            if (act != null) try { startActivity(new Intent(act, s.equals("sms") ? Uri.parse("smsto:" + u.getSchemeSpecificPart()) : u)); } catch (Exception ignored) { }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!ours(u) || !"GET".equals(r.getMethod()) || !(packed || !online())) return null;
            String f = u.getPath().substring(PATH.length());
            if (f.isEmpty()) f = "index.html";
            if (f.contains("..")) return null;
            try {
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-store");
                return new WebResourceResponse(mime(f), "utf-8", 200, "OK", h, getAssets().open("web/" + f));
            } catch (IOException e) { return null; }
        }

        /** Android sometimes kills the page's process to free memory. Start it again; everything is already saved. */
        @Override
        public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
            android.util.Log.w("MNTL", "page process gone, crashed=" + d.didCrash());
            long now = System.currentTimeMillis();
            boolean again = now - died < 15000;
            died = now;
            if (again) finish(); else recreate();
            return true;
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame() && !packed) { packed = true; v.loadUrl(HOME); }
        }
    }

    private static long died; /* when the drawing process was last lost */
    private static String mime(String f) {
        switch (f.substring(f.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "webmanifest": return "application/manifest+json";
            default: return "application/octet-stream";
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picking != null) picking.onReceiveValue(null);
            picking = cb;
            try { startActivityForResult(p.createIntent(), PICK); } catch (Exception e) { picking = null; return false; }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PICK && picking != null) { picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data)); picking = null; }
        if (code == SAVE) {
            boolean ok = false;
            if (result == RESULT_OK && data != null && data.getData() != null && saving != null)
                try (OutputStream o = getContentResolver().openOutputStream(data.getData(), "wt")) { o.write(saving); ok = true; } catch (Exception ignored) { }
            saving = null;
            js("window.__saved&&__saved(" + ok + ")");
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) { super.onRequestPermissionsResult(code, p, r); if (code == ASK) js("window.__perm&&__perm()"); }

    /** What the app can ask the phone to do. Only MNTL. Daily's own pages are ever loaded here. */
    private class Bridge {
        @JavascriptInterface public String version() { return "1"; }

        @JavascriptInterface
        public String perm() {
            if (getSystemService(NotificationManager.class).areNotificationsEnabled()) return "granted";
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                    && (!getSharedPreferences("app", 0).getBoolean("asked", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) return "default";
            return "denied";
        }

        @JavascriptInterface
        public void ask() {
            getSharedPreferences("app", 0).edit().putBoolean("asked", true).apply();
            if (Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK));
            else js("window.__perm&&__perm()");
        }

        @JavascriptInterface public void rem(String json) { Remind.keep(Main.this, json); }
        @JavascriptInterface public void note(String title, String body) { Remind.show(Main.this, 9, title, body, ""); }

        @JavascriptInterface
        public void settings() { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }

        /** "on,off,on..." in milliseconds. Short taps are softer, long ones are full strength. */
        @JavascriptInterface
        public void buzz(String list) {
            try {
                Vibrator v = getSystemService(Vibrator.class);
                if (v == null || !v.hasVibrator()) return;
                String[] p = list.split(",");
                long[] t = new long[p.length + 1];
                int[] a = new int[p.length + 1];
                for (int i = 0; i < p.length; i++) {
                    long ms = Math.max(0, Math.min(1000, Math.round(Double.parseDouble(p[i]))));
                    boolean on = i % 2 == 0;
                    t[i + 1] = on ? Math.max(12, ms) : ms;
                    a[i + 1] = !on ? 0 : ms < 10 ? 110 : ms < 16 ? 160 : ms < 24 ? 210 : 255;
                }
                v.vibrate(VibrationEffect.createWaveform(t, a, -1));
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void bar(String top, String bottom) {
            try {
                int a = Color.parseColor(top), b = Color.parseColor(bottom);
                runOnUiThread(() -> {
                    getWindow().setStatusBarColor(a);
                    getWindow().setNavigationBarColor(b);
                    int f = (Color.luminance(a) > .3 ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0) | (Color.luminance(b) > .3 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
                    getWindow().getDecorView().setSystemUiVisibility(f);
                });
            } catch (IllegalArgumentException ignored) { }
        }

        @JavascriptInterface
        public void save(String name, String type, String b64, boolean share) {
            try {
                byte[] d = Base64.decode(b64, Base64.DEFAULT);
                if (share) {
                    File dir = new File(getCacheDir(), "shared");
                    dir.mkdirs();
                    File f = new File(dir, name.replaceAll("[^\\w. -]", ""));
                    try (FileOutputStream o = new FileOutputStream(f)) { o.write(d); }
                    Uri u = new Uri.Builder().scheme("content").authority("com.staymntl.daily.shared").appendPath(f.getName()).build();
                    Intent i = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(ClipData.newRawUri("", u));
                    startActivity(Intent.createChooser(i, null));
                    js("window.__saved&&__saved(true)");
                } else {
                    saving = d;
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
                }
            } catch (Exception e) { saving = null; js("window.__saved&&__saved(false)"); }
        }
    }
}
