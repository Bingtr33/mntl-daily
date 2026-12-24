package com.staymntl.daily;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.DocumentsContract;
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
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONObject;

/** The MNTL. Daily app. It shows the live app, and falls back to the copy packed inside when there's no internet. */
public class Main extends Activity {
    static final String HOST = "bingtr33.github.io", PATH = "/mntl-daily/", HOME = "https://" + HOST + PATH;
    static final int PICK = 1, SAVE = 2, ASK = 3, FOLDER = 4;
    static final List<String> PLACES = Arrays.asList("move", "reflect", "note", "walk", "mood0", "mood1", "mood2", "mood3", "mood4");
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
        boolean old = state != null || (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0; /* coming back from recents shouldn't repeat the last tap */
        web.loadUrl(HOME + (old ? "" : where(getIntent())));
    }

    /** Opened from a reminder, the widget or a shortcut? Go straight to the right place. */
    private static String where(Intent i) {
        String go = i == null ? null : i.getStringExtra("go");
        return go != null && PLACES.contains(go) ? "?go=" + go : "";
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); String g = where(i); if (!g.isEmpty()) web.evaluateJavascript("window.__go&&__go('" + g.substring(4) + "')", r -> { if (!"true".equals(r)) web.loadUrl(HOME + g); }); }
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
        if (code == FOLDER) {
            String name = "";
            if (result == RESULT_OK && data != null && data.getData() != null) try {
                getContentResolver().takePersistableUriPermission(data.getData(), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                getSharedPreferences("app", 0).edit().putString("tree", data.getData().toString()).commit();
                name = folderName();
            } catch (Exception ignored) { }
            js("window.__folder&&__folder(" + JSONObject.quote(name) + ")");
        }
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

    private static final java.util.concurrent.atomic.AtomicReference<String> latest = new java.util.concurrent.atomic.AtomicReference<>();
    private static final java.util.concurrent.ExecutorService writer = java.util.concurrent.Executors.newSingleThreadExecutor();

    /** Written whole beside the old one, then swapped in, so there's never a half-saved journal. */
    private void writeState() {
        String s = latest.getAndSet(null);
        if (s == null) return;
        File n = new File(getFilesDir(), "state.new");
        try (FileOutputStream o = new FileOutputStream(n)) { o.write(s.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); } catch (IOException e) { return; }
        n.renameTo(new File(getFilesDir(), "state.json"));
    }

    /** The folder they picked for backups, or nothing if there isn't one we can still write to. */
    private Uri tree() {
        String t = getSharedPreferences("app", 0).getString("tree", "");
        if (!t.isEmpty()) for (android.content.UriPermission p : getContentResolver().getPersistedUriPermissions()) if (p.isWritePermission() && p.getUri().toString().equals(t)) return p.getUri();
        return null;
    }

    private String folderName() {
        Uri t = tree();
        if (t == null) return "";
        String id = DocumentsContract.getTreeDocumentId(t);
        try (Cursor c = getContentResolver().query(DocumentsContract.buildDocumentUriUsingTree(t, id), new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (Exception ignored) { }
        return id.substring(id.lastIndexOf(':') + 1);
    }

    /** Copies a finished backup into their folder, over the older of the two copies. */
    private boolean put(String name, File from) {
        Uri t = tree();
        if (t == null) return false;
        String root = DocumentsContract.getTreeDocumentId(t);
        try {
            Uri to = null;
            try (Cursor c = getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(t, root), new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
                while (c != null && c.moveToNext()) if (name.equals(c.getString(1))) to = DocumentsContract.buildDocumentUriUsingTree(t, c.getString(0));
            }
            if (to == null) to = DocumentsContract.createDocument(getContentResolver(), DocumentsContract.buildDocumentUriUsingTree(t, root), "application/json", name);
            if (to == null) return false;
            try (InputStream in = new FileInputStream(from); OutputStream o = getContentResolver().openOutputStream(to, "wt")) {
                byte[] b = new byte[1 << 16];
                for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            }
            return true;
        } catch (Exception e) { return false; }
    }

    /** What the app can ask the phone to do. Only MNTL. Daily's own pages are ever loaded here. */
    private class Bridge {
        @JavascriptInterface public String version() { return "2"; }

        /** The journal, written straight to the phone. Web storage can wait a few seconds, which is too long if the app is about to be closed. */
        @JavascriptInterface public void keepState(String json) { if (latest.getAndSet(json) == null) writer.execute(Main.this::writeState); }
        @JavascriptInterface
        public String state() {
            File f = new File(getFilesDir(), "state.json");
            if (!f.exists()) return "";
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int at = 0;
                for (int n; at < b.length && (n = in.read(b, at, b.length - at)) > 0; ) at += n;
                return new String(b, 0, at, StandardCharsets.UTF_8);
            } catch (IOException e) { return ""; }
        }

        @JavascriptInterface public void widget(String json) { Widget.keep(Main.this, json); }
        @JavascriptInterface public int widgets() { return AppWidgetManager.getInstance(Main.this).getAppWidgetIds(new ComponentName(Main.this, Widget.class)).length; }
        @JavascriptInterface public boolean pin() { try { AppWidgetManager m = AppWidgetManager.getInstance(Main.this); return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(Main.this, Widget.class), null, null); } catch (Exception e) { return false; } }

        @JavascriptInterface public String folder() { return folderName(); }
        @JavascriptInterface
        public void pickFolder() {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    .putExtra(DocumentsContract.EXTRA_INITIAL_URI, DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Documents")), FOLDER); }
            catch (Exception e) { js("window.__folder&&__folder('')"); }
        }
        @JavascriptInterface
        public void forget() {
            Uri t = tree();
            if (t != null) try { getContentResolver().releasePersistableUriPermission(t, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (Exception ignored) { }
            getSharedPreferences("app", 0).edit().remove("tree").commit();
        }
        /** Backups arrive in pieces, are finished here first, then copied across. */
        @JavascriptInterface
        public void keep(String name, String part, boolean first, boolean last) {
            File f = new File(getCacheDir(), "backup.part");
            boolean ok = true;
            try (FileOutputStream o = new FileOutputStream(f, !first)) { o.write(part.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { ok = false; }
            if (!last) return;
            boolean done = ok && put(name.replaceAll("[^\\w. -]", ""), f);
            f.delete();
            js("window.__kept&&__kept(" + done + ")");
        }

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
