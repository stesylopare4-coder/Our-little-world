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

/** Runs while location sharing is on: shares this phone's location, watches the distance and new chat messages. */
public class LocationService extends Service implements LocationListener {
    static final String CH_SVC = "sharing", CH_NEAR = "near", CH_CHAT = "chat";
    static final int ID_SVC = 1, ID_NEAR = 2, ID_CHAT = 3;
    static final long TICK = 60_000L;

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
        Notification n = svcNote("Sharing your location with " + nameOr(st.partner()), "Tap to open");
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID_SVC, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(ID_SVC, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (!st.sharing()) { stopSelf(); return START_NOT_STICKY; }
        startLocation();
        bg.removeCallbacksAndMessages(null);
        bg.post(tick);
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
            Store st = Store.get(LocationService.this);
            if (!st.sharing()) { stopSelf(); return; }
            sendLocation();
            checkPartner();
            checkChat();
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
                note(CH_NEAR, ID_NEAR, title, st.partner() + " is only " + d + " away", false);
            }
            if (band != prev && (band > prev || m > bandEdge(prev) * 1.5f)) st.putInt("band", band);
        } catch (Exception ignored) { }
    }

    private float bandEdge(int band) { return band == 4 ? 50 : band == 3 ? 200 : band == 2 ? 1000 : band == 1 ? 5000 : Float.MAX_VALUE / 2; }

    private void checkChat() {
        if (MainActivity.inForeground) return;
        Store st = Store.get(this);
        try {
            JSONObject f = st.getDoc("chatmeta/last");
            if (f == null) return;
            String from = Store.str(f, "from"), text = Store.str(f, "text");
            long at = (long) Store.num(f, "at");
            if (!from.equals(st.partner()) || at <= st.getLong("chatSeen")) return;
            st.putLong("chatSeen", at);
            if (System.currentTimeMillis() - at > 30 * 60_000L) return;
            note(CH_CHAT, ID_CHAT, from, text, true);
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
    }

    private PendingIntent openApp(boolean chat) {
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (chat) i.putExtra("open", "chat");
        return PendingIntent.getActivity(this, chat ? 2 : 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification svcNote(String title, String text) {
        return new Notification.Builder(this, CH_SVC)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFFE2557F)
            .setContentTitle(title).setContentText(text)
            .setOngoing(true).setContentIntent(openApp(false)).build();
    }

    private void note(String ch, int id, String title, String text, boolean chat) {
        Notification n = new Notification.Builder(this, ch)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFFE2557F)
            .setContentTitle(title).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text))
            .setAutoCancel(true).setContentIntent(openApp(chat)).build();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(id, n);
    }
}
