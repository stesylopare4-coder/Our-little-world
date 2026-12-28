package com.stesylnigel.ourlittleworld;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.app.PendingIntent;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;

public class AppActivity extends Activity {
    static final String HOME = "https://stesylopare4-coder.github.io/Our-little-world/";
    static volatile boolean inForeground = false;

    private WebView web;
    private static AppActivity current;
    private android.media.MediaPlayer ringer;
    private void stopRinger() {
        try { if (ringer != null) { ringer.stop(); ringer.release(); } } catch (Exception ignored) { }
        ringer = null;
        try { android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE); if (v != null) v.cancel(); } catch (Exception ignored) { }
    }
    private String pendingUpdate;
    private volatile boolean updating = false;
    private GeolocationPermissions.Callback geoCallback;
    private PermissionRequest micRequest;
    private String geoOrigin;
    private ValueCallback<Uri[]> fileCallback;
    private boolean pendingChat;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        current = this;
        getWindow().setStatusBarColor(0xFF5B3C99);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView v, String url) {
                if (pendingChat) { pendingChat = false; v.evaluateJavascript("setTimeout(function(){window.openChat&&window.openChat()},1800)", null); }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String host = u.getHost() == null ? "" : u.getHost();
                if (host.equals("stesylopare4-coder.github.io") || host.endsWith("firebaseapp.com") || host.endsWith("googleapis.com")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (hasFine()) { cb.invoke(origin, true, false); return; }
                geoOrigin = origin; geoCallback = cb;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
            }
            @Override
            public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(() -> {
                    String host = r.getOrigin() != null ? r.getOrigin().getHost() : "";
                    if (host == null || !host.endsWith("github.io")) { r.deny(); return; }
                    List<String> need = new ArrayList<>();
                    boolean any = false;
                    for (String res : r.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) { any = true; if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.RECORD_AUDIO); }
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) { any = true; if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.CAMERA); }
                    }
                    if (!any) { r.deny(); return; }
                    if (need.isEmpty()) { grantMedia(r); return; }
                    if (micRequest != null) micRequest.deny();
                    micRequest = r;
                    requestPermissions(need.toArray(new String[0]), 5);
                });
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try { startActivityForResult(p.createIntent(), 9); } catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });
        askBasics();
        String target = HOME;
        String open0 = getIntent() != null ? getIntent().getStringExtra("open") : null;
        if (open0 != null && open0.startsWith("#") && !open0.equals("#chat")) target = HOME + open0;
        pendingChat = "#chat".equals(open0) || "chat".equals(open0);
        if (saved != null) web.restoreState(saved); else web.loadUrl(target);
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String open = i.getStringExtra("open");
        if ("chat".equals(open) || "#chat".equals(open)) web.evaluateJavascript("window.openChat&&window.openChat()", null);
        else if (open != null && open.startsWith("#")) web.evaluateJavascript("location.hash=" + org.json.JSONObject.quote(open), null);
    }
    @Override protected void onResume() {
        super.onResume(); inForeground = true; current = this;
        try { ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(LocationService.ID_CALL); } catch (Exception ignored) { }
        if (pendingUpdate != null && getPackageManager().canRequestPackageInstalls()) { String u = pendingUpdate; pendingUpdate = null; startUpdate(u); }
    }
    @Override protected void onDestroy() { stopRinger(); if (current == this) current = null; super.onDestroy(); }

    private void grantMedia(PermissionRequest r) {
        List<String> ok = new ArrayList<>();
        for (String res : r.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ok.add(res);
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) ok.add(res);
        }
        if (ok.isEmpty()) r.deny(); else r.grant(ok.toArray(new String[0]));
    }
    /* ---------- one-tap updates ---------- */
    static void updateState(String state, String info) {
        AppActivity a = current;
        if (a == null || a.web == null) return;
        if (!"confirm".equals(state)) a.updating = false;
        String js = "window.olwUpd&&window.olwUpd(" + org.json.JSONObject.quote(state) + "," + org.json.JSONObject.quote(info == null ? "" : info) + ")";
        a.runOnUiThread(() -> { try { a.web.evaluateJavascript(js, null); } catch (Exception ignored) { } });
    }
    private void startUpdate(String url) {
        if (updating) return;
        if (!getPackageManager().canRequestPackageInstalls()) {
            pendingUpdate = url;
            updateState("allow", "");
            try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { }
            return;
        }
        updating = true;
        new Thread(() -> {
            PackageInstaller.Session session = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(30000);
                c.connect();
                if (c.getResponseCode() != 200) throw new Exception("Download failed (" + c.getResponseCode() + ")");
                long len = c.getContentLengthLong();
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(getPackageName());
                if (len > 0) sp.setSize(len);
                int id = pi.createSession(sp);
                session = pi.openSession(id);
                try (InputStream in = c.getInputStream(); OutputStream out = session.openWrite("app.apk", 0, len > 0 ? len : -1)) {
                    byte[] buf = new byte[65536]; long done = 0; int n, last = -1;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n); done += n;
                        int pct = len > 0 ? (int) (done * 100 / len) : -1;
                        if (pct != last && (pct % 5 == 0 || pct < 0)) { last = pct; updateState("progress", String.valueOf(pct)); }
                    }
                    session.fsync(out);
                }
                Intent i = new Intent(this, UpdateReceiver.class);
                PendingIntent p = PendingIntent.getBroadcast(this, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
                updateState("installing", "");
                session.commit(p.getIntentSender());
                session.close();
            } catch (Exception e) {
                if (session != null) try { session.abandon(); } catch (Exception ignored) { }
                updateState("error", e.getMessage() == null ? "" : e.getMessage());
            }
        }).start();
    }
    @Override protected void onPause() { super.onPause(); inForeground = false; }
    @Override protected void onStop() { super.onStop(); Season.apply(getApplicationContext()); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 9 && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
        }
    }

    private boolean online() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
            return nc != null && nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) { return true; }
    }

    private boolean hasFine() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void askBasics() {
        List<String> want = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            want.add(Manifest.permission.POST_NOTIFICATIONS);
        if (!want.isEmpty()) requestPermissions(want.toArray(new String[0]), 2);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == 1 && geoCallback != null) {
            geoCallback.invoke(geoOrigin, hasFine(), false);
            geoCallback = null;
        }
        if (req == 3 && hasFine()) startSharingService();
        if (req == 5 && micRequest != null) { grantMedia(micRequest); micRequest = null; }
    }

    private void startSharingService() {
        Intent i = new Intent(this, LocationService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
    }

    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public boolean canMic() { return true; }
        @JavascriptInterface public void setSpeaker(boolean on) {
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                    am.setMode(AudioManager.MODE_IN_COMMUNICATION);
                    if (Build.VERSION.SDK_INT >= 31) {
                        if (on) {
                            for (AudioDeviceInfo d : am.getAvailableCommunicationDevices())
                                if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) { am.setCommunicationDevice(d); break; }
                        } else am.clearCommunicationDevice();
                    } else am.setSpeakerphoneOn(on);
                } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface public void ringStart() {
            runOnUiThread(() -> {
                try {
                    if (ringer != null) return;
                    ringer = new android.media.MediaPlayer();
                    ringer.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                    ringer.setDataSource(AppActivity.this, android.net.Uri.parse("android.resource://" + getPackageName() + "/" + R.raw.olw_ring));
                    ringer.setLooping(true);
                    ringer.prepare();
                    ringer.start();
                    android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                    if (v != null) v.vibrate(android.os.VibrationEffect.createWaveform(new long[]{0, 600, 400, 600, 1200}, 0));
                } catch (Exception e) { ringer = null; }
            });
        }
        @JavascriptInterface public void ringStop() { runOnUiThread(AppActivity.this::stopRinger); }
        @JavascriptInterface public void callEnded() {
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
                    if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice(); else am.setSpeakerphoneOn(false);
                    am.setMode(AudioManager.MODE_NORMAL);
                } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface public int version() {
            try { return (int) getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode(); } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public void installUpdate(String url) {
            if (url == null || !url.startsWith("https://github.com/stesylopare4-coder/Our-little-world/releases/download/")) return;
            runOnUiThread(() -> startUpdate(url));
        }

        @JavascriptInterface public void setUser(String me, String partner) {
            Store.get(AppActivity.this).setUser(me, partner);
        }

        @JavascriptInterface public void foreground(boolean fg) { inForeground = fg; }

        @JavascriptInterface public void setAuth(String refreshToken, String me, String partner) {
            Store st = Store.get(AppActivity.this);
            st.setUser(me, partner);
            st.setRefresh(refreshToken);
            st.setSignedIn(true);
            runOnUiThread(AppActivity.this::startSharingService);
        }

        @JavascriptInterface public void signOut() {
            Store st = Store.get(AppActivity.this);
            st.setSharing(false);
            st.setSignedIn(false);
            runOnUiThread(() -> stopService(new Intent(AppActivity.this, LocationService.class)));
        }

        @JavascriptInterface public void startSharing(String refreshToken, String me, String partner) {
            Store st = Store.get(AppActivity.this);
            st.setUser(me, partner);
            st.setRefresh(refreshToken);
            st.setSharing(true);
            st.setSignedIn(true);
            runOnUiThread(() -> {
                if (hasFine()) startSharingService();
                else requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 3);
            });
        }

        @JavascriptInterface public void stopSharing() {
            Store.get(AppActivity.this).setSharing(false);
            runOnUiThread(AppActivity.this::startSharingService); // keeps running for alerts, without location
        }

        @JavascriptInterface public void requestBackgroundLocation() {
            runOnUiThread(() -> {
                if (!hasFine()) {
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
                    return;
                }
                if (Build.VERSION.SDK_INT >= 30) {
                    // Android 11+ only allows "all the time" from the app's settings page.
                    Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } else if (Build.VERSION.SDK_INT >= 29) {
                    requestPermissions(new String[]{Manifest.permission.ACCESS_BACKGROUND_LOCATION}, 4);
                }
            });
        }

        @JavascriptInterface public void openBatterySettings() {
            runOnUiThread(() -> {
                try {
                    PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                    if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                        return;
                    }
                } catch (Exception ignored) { }
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            });
        }
    }
}
