package com.stesylnigel.ourlittleworld;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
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

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    static final String HOME = "https://stesylopare4-coder.github.io/Our-little-world/";
    static volatile boolean inForeground = false;

    private WebView web;
    private GeolocationPermissions.Callback geoCallback;
    private PermissionRequest micRequest;
    private String geoOrigin;
    private ValueCallback<Uri[]> fileCallback;
    private boolean pendingChat;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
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
                    boolean wantsMic = false;
                    for (String res : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) wantsMic = true;
                    String host = r.getOrigin() != null ? r.getOrigin().getHost() : "";
                    if (!wantsMic || host == null || !host.endsWith("github.io")) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return;
                    }
                    if (micRequest != null) micRequest.deny();
                    micRequest = r;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 5);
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
    @Override protected void onResume() { super.onResume(); inForeground = true; }
    @Override protected void onPause() { super.onPause(); inForeground = false; }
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
        if (req == 5 && micRequest != null) {
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
                micRequest.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else micRequest.deny();
            micRequest = null;
        }
    }

    private void startSharingService() {
        Intent i = new Intent(this, LocationService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
    }

    class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public boolean canMic() { return true; }

        @JavascriptInterface public void setUser(String me, String partner) {
            Store.get(MainActivity.this).setUser(me, partner);
        }

        @JavascriptInterface public void foreground(boolean fg) { inForeground = fg; }

        @JavascriptInterface public void setAuth(String refreshToken, String me, String partner) {
            Store st = Store.get(MainActivity.this);
            st.setUser(me, partner);
            st.setRefresh(refreshToken);
            st.setSignedIn(true);
            runOnUiThread(MainActivity.this::startSharingService);
        }

        @JavascriptInterface public void signOut() {
            Store st = Store.get(MainActivity.this);
            st.setSharing(false);
            st.setSignedIn(false);
            runOnUiThread(() -> stopService(new Intent(MainActivity.this, LocationService.class)));
        }

        @JavascriptInterface public void startSharing(String refreshToken, String me, String partner) {
            Store st = Store.get(MainActivity.this);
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
            Store.get(MainActivity.this).setSharing(false);
            runOnUiThread(MainActivity.this::startSharingService); // keeps running for alerts, without location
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
