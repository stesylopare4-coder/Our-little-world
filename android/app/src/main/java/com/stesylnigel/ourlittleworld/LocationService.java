package com.stesylnigel.ourlittleworld;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;

import org.json.JSONObject;

import java.util.Locale;

/** Runs while signed in: delivers messages and game alerts; when sharing is on, also shares location and watches the distance. */
public class LocationService extends Service implements LocationListener {
    static final String CH_SVC = "sharing", CH_NEAR = "near", CH_CHAT = "chat", CH_GAME = "games", CH_LOVE = "love", CH_CALL = "calls_v1";
    static final int ID_SVC = 1, ID_NEAR = 2, ID_CHAT = 3, ID_GAME = 4, ID_CALL = 5;
    static final long CALL_TICK = 10_000L;
    private String shownCall = "";
    static final long TICK = 45_000L;

    private Handler bg;
    private HandlerThread thread;
    private LocationManager lm;
    private Location last;
    private long lastSentAt;
    private Location lastSent;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        channels();
        thread = new HandlerThread("olw-bg");
        thread.start();
        bg = new Handler(thread.getLooper());
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Store st = Store.get(this);
        boolean share = st.sharing() && hasLoc();
        Notification n = share ? svcNote("Sharing your location with " + nameOr(st.partner()), "Tap to open")
                               : svcNote("Our little world", "Keeping you in the loop 💜");
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE | (share ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0);
                startForeground(ID_SVC, n, type);
            } else if (Build.VERSION.SDK_INT >= 29 && share) startForeground(ID_SVC, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(ID_SVC, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (!st.signedIn()) { stopSelf(); return START_NOT_STICKY; }
        if (share) startLocation();
        else { try { if (lm != null) lm.removeUpdates(this); } catch (Exception ignored) { } last = null; }
        bg.removeCallbacksAndMessages(null);
        bg.post(tick);
        bg.post(callTick);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        try { if (lm != null) lm.removeUpdates(this); } catch (Exception ignored) { }
        if (bg != null) bg.removeCallbacksAndMessages(null);
        if (thread != null) thread.quitSafely();
        super.onDestroy();
    }

    private String nameOr(String n) { return n == null || n.isEmpty() ? "your love" : n; }

    private boolean hasLoc() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void startLocation() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return;
        lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) return;
        try { lm.removeUpdates(this); } catch (Exception ignored) { }
        for (String prov : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
            try {
                if (lm.isProviderEnabled(prov)) {
                    lm.requestLocationUpdates(prov, 30_000L, 15f, this, Looper.getMainLooper());
                    Location l = lm.getLastKnownLocation(prov);
                    if (better(l)) last = l;
                }
            } catch (SecurityException | IllegalArgumentException ignored) { }
        }
    }

    private boolean better(Location l) {
        if (l == null) return false;
        if (last == null) return true;
        if (l.getTime() - last.getTime() > 60_000) return true;
        return l.getAccuracy() <= last.getAccuracy();
    }

    @Override public void onLocationChanged(Location l) {
        if (better(l)) last = l;
        if (lastSent == null || l.distanceTo(lastSent) > 25 || System.currentTimeMillis() - lastSentAt > 45_000) bg.post(this::sendLocation);
    }
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!AppActivity.inForeground) Season.apply(getApplicationContext());
            Store st = Store.get(LocationService.this);
            if (!st.signedIn()) { stopSelf(); return; }
            if (st.sharing()) { sendLocation(); checkPartner(); }
            checkInbox();
            bg.postDelayed(this, TICK);
        }
    };

    private void sendLocation() {
        Location l = last;
        Store st = Store.get(this);
        if (l == null || st.me().isEmpty()) return;
        try {
            JSONObject f = new JSONObject()
                .put("lat", new JSONObject().put("doubleValue", l.getLatitude()))
                .put("lng", new JSONObject().put("doubleValue", l.getLongitude()))
                .put("acc", new JSONObject().put("integerValue", String.valueOf(Math.round(l.getAccuracy()))))
                .put("at", new JSONObject().put("integerValue", String.valueOf(System.currentTimeMillis())))
                .put("src", new JSONObject().put("stringValue", "app"));
            st.setDoc("locations/" + st.me(), f);
            lastSent = l;
            lastSentAt = System.currentTimeMillis();
        } catch (Exception ignored) { }
    }

    private void checkPartner() {
        Store st = Store.get(this);
        Location me = last;
        if (me == null || st.partner().isEmpty()) return;
        try {
            JSONObject f = st.getDoc("locations/" + st.partner());
            double lat = Store.num(f, "lat"), lng = Store.num(f, "lng"), at = Store.num(f, "at");
            if (Double.isNaN(lat) || Double.isNaN(lng)) return;
            float[] out = new float[1];
            Location.distanceBetween(me.getLatitude(), me.getLongitude(), lat, lng, out);
            float m = out[0];
            boolean fresh = !Double.isNaN(at) && System.currentTimeMillis() - at < 30 * 60_000L;
            String d = fmt(m);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID_SVC,
                svcNote(st.partner() + " is " + d + " away", fresh ? "Sharing your location · tap to open" : st.partner() + "'s location is a while old"));
            int band = m <= 50 ? 4 : m <= 200 ? 3 : m <= 1000 ? 2 : m <= 5000 ? 1 : 0;
            int prev = st.getInt("band");
            if (fresh && band > prev && band >= 1) {
                String title = band == 4 ? "Right here! 💞" : band == 3 ? "So close! 😍" : band == 2 ? "Same area 👀" : "Same town 💜";
                note(CH_NEAR, ID_NEAR, title, st.partner() + " is only " + d + " away", "#map");
            }
            if (band != prev && (band > prev || m > bandEdge(prev) * 1.5f)) st.putInt("band", band);
        } catch (Exception ignored) { }
    }

    private float bandEdge(int band) { return band == 4 ? 50 : band == 3 ? 200 : band == 2 ? 1000 : band == 1 ? 5000 : Float.MAX_VALUE / 2; }

    /** New things the other person did (messages, games, notes, hearts…) wait in our inbox; show them, then clear them. */
    /* Rings this phone when the other one calls, even if the app is closed. */
    private final Runnable callTick = new Runnable() {
        @Override public void run() {
            Store st = Store.get(LocationService.this);
            if (!st.signedIn()) return;
            try { checkCall(st); } catch (Exception ignored) { }
            bg.postDelayed(this, CALL_TICK);
        }
    };

    private void checkCall(Store st) throws Exception {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (AppActivity.inForeground || st.me().isEmpty()) { if (!shownCall.isEmpty()) { nm.cancel(ID_CALL); shownCall = ""; } return; }
        JSONObject d = st.getDoc("calls/current");
        JSONObject f = d == null ? null : d.optJSONObject("fields");
        if (f == null) return;
        String state = Store.str(f, "state"), to = Store.str(f, "to"), from = Store.str(f, "from"), id = Store.str(f, "id"), type = Store.str(f, "type");
        long at = (long) Store.num(f, "at");
        boolean ringing = "ringing".equals(state) && st.me().equals(to) && System.currentTimeMillis() - at < 45_000L;
        if (ringing && !id.equals(shownCall)) {
            shownCall = id;
            Intent i = new Intent(this, AppActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("open", "#chat");
            PendingIntent pi = PendingIntent.getActivity(this, 77, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification n = new Notification.Builder(this, CH_CALL)
                .setSmallIcon(R.drawable.ic_stat).setColor(0xFFE2557F)
                .setContentTitle(("video".equals(type) ? "🎥 " : "📞 ") + from + " is calling you")
                .setContentText("Tap to open and answer 💜")
                .setCategory(Notification.CATEGORY_CALL)
                .setContentIntent(pi).setFullScreenIntent(pi, true)
                .setAutoCancel(true).setTimeoutAfter(Math.max(5_000L, 45_000L - (System.currentTimeMillis() - at)))
                .build();
            n.flags |= Notification.FLAG_INSISTENT;
            nm.notify(ID_CALL, n);
        } else if (!ringing && !shownCall.isEmpty()) {
            nm.cancel(ID_CALL);
            shownCall = "";
        }
    }

    private void checkInbox() {
        Store st = Store.get(this);
        if (st.me().isEmpty()) return;
        try {
            org.json.JSONArray docs = st.listDocs("inbox/" + st.me() + "/items?orderBy=at%20desc&pageSize=20");
            long seen = st.getLong("inboxSeen"), newest = seen;
            boolean quiet = AppActivity.inForeground;
            int n = docs.length();
            for (int k = n - 1; k >= 0; k--) {
                JSONObject d = docs.getJSONObject(k);
                JSONObject f = d.optJSONObject("fields");
                long at = (long) Store.num(f, "at");
                String kind = Store.str(f, "kind"), from = Store.str(f, "from"), text = Store.str(f, "text"), link = Store.str(f, "link");
                if (at > seen && !quiet && System.currentTimeMillis() - at < 6 * 3600_000L) {
                    if ("chat".equals(kind)) note(CH_CHAT, ID_CHAT, from, text, "#chat");
                    else if ("game".equals(kind)) note(CH_GAME, ID_GAME, from, text, link);
                    else note(CH_LOVE, 10 + Math.abs(kind.hashCode() % 50), from + " " + text, "Tap to open", link);
                }
                newest = Math.max(newest, at);
                try { st.deleteDoc(d.getString("name")); } catch (Exception ignored) { }
            }
            if (newest > seen) st.putLong("inboxSeen", newest);
        } catch (Exception ignored) { }
    }

    static String fmt(float m) {
        if (m < 1000) return Math.round(m) + " m";
        if (m < 10000) return String.format(Locale.UK, "%.2f km", m / 1000f);
        if (m < 100000) return String.format(Locale.UK, "%.1f km", m / 1000f);
        return Math.round(m / 1000f) + " km";
    }

    private void channels() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(CH_SVC, "Location sharing", NotificationManager.IMPORTANCE_LOW));
        NotificationChannel near = new NotificationChannel(CH_NEAR, "You're close!", NotificationManager.IMPORTANCE_HIGH);
        near.enableVibration(true);
        nm.createNotificationChannel(near);
        NotificationChannel chat = new NotificationChannel(CH_CHAT, "Messages", NotificationManager.IMPORTANCE_HIGH);
        chat.enableVibration(true);
        nm.createNotificationChannel(chat);
        NotificationChannel games = new NotificationChannel(CH_GAME, "Games", NotificationManager.IMPORTANCE_HIGH);
        games.enableVibration(true);
        nm.createNotificationChannel(games);
        NotificationChannel love = new NotificationChannel(CH_LOVE, "Hearts, notes and moods", NotificationManager.IMPORTANCE_DEFAULT);
        nm.createNotificationChannel(love);
        NotificationChannel calls = new NotificationChannel(CH_CALL, "Calls", NotificationManager.IMPORTANCE_HIGH);
        calls.enableVibration(true);
        calls.setVibrationPattern(new long[]{0, 600, 400, 600, 400, 600});
        calls.setSound(android.net.Uri.parse("android.resource://" + getPackageName() + "/" + R.raw.olw_ring),
            new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        nm.createNotificationChannel(calls);
    }

    private PendingIntent openApp(String link) {
        Intent i = new Intent(this, AppActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (link != null && !link.isEmpty()) i.putExtra("open", link);
        int code = link == null ? 1 : 100 + Math.abs(link.hashCode() % 1000);
        return PendingIntent.getActivity(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification svcNote(String title, String text) {
        return new Notification.Builder(this, CH_SVC)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFFE2557F)
            .setContentTitle(title).setContentText(text)
            .setOngoing(true).setContentIntent(openApp(null)).build();
    }

    private void note(String ch, int id, String title, String text, String link) {
        Notification n = new Notification.Builder(this, ch)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFFE2557F)
            .setContentTitle(title).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text))
            .setAutoCancel(true).setContentIntent(openApp(link)).build();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(id, n);
    }
}
