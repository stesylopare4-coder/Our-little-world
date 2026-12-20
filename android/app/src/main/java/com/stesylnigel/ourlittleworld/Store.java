package com.stesylnigel.ourlittleworld;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/** Saved settings plus small helpers for Firebase's REST APIs (used while the app is closed). */
public class Store {
    static final String API_KEY = "AIzaSyCaUWfXsF98TIjImtL-9RaZG8Z2NcbMfqU";
    static final String DOCS = "https://firestore.googleapis.com/v1/projects/our-little-world-28942/databases/(default)/documents/";

    private static Store inst;
    private final SharedPreferences p;
    private String idToken;
    private long idTokenExp;

    static synchronized Store get(Context c) {
        if (inst == null) inst = new Store(c.getApplicationContext());
        return inst;
    }
    private Store(Context c) { p = c.getSharedPreferences("olw", Context.MODE_PRIVATE); }

    void setUser(String me, String partner) { p.edit().putString("me", me).putString("partner", partner).apply(); }
    String me() { return p.getString("me", ""); }
    String partner() { return p.getString("partner", ""); }
    void setRefresh(String t) { if (t != null && !t.isEmpty()) p.edit().putString("refresh", t).apply(); }
    void setSharing(boolean on) { p.edit().putBoolean("sharing", on).apply(); }
    boolean sharing() { return p.getBoolean("sharing", false); }
    void setSignedIn(boolean on) { p.edit().putBoolean("signedIn", on).apply(); }
    boolean signedIn() { return p.getBoolean("signedIn", false) && !p.getString("refresh", "").isEmpty(); }
    int getInt(String k) { return p.getInt(k, -1); }
    void putInt(String k, int v) { p.edit().putInt(k, v).apply(); }
    long getLong(String k) { return p.getLong(k, 0); }
    void putLong(String k, long v) { p.edit().putLong(k, v).apply(); }

    synchronized String token() throws Exception {
        if (idToken != null && System.currentTimeMillis() < idTokenExp) return idToken;
        String refresh = p.getString("refresh", "");
        if (refresh.isEmpty()) throw new Exception("not signed in");
        String body = "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(refresh, "UTF-8");
        JSONObject r = new JSONObject(http("POST", "https://securetoken.googleapis.com/v1/token?key=" + API_KEY, body, "application/x-www-form-urlencoded", null));
        idToken = r.getString("id_token");
        if (r.has("refresh_token")) setRefresh(r.getString("refresh_token"));
        idTokenExp = System.currentTimeMillis() + 50 * 60 * 1000L;
        return idToken;
    }

    JSONObject getDoc(String path) throws Exception {
        try {
            String r = http("GET", DOCS + path, null, null, token());
            return new JSONObject(r).optJSONObject("fields");
        } catch (Exception e) {
            if (String.valueOf(e.getMessage()).contains("404")) return null;
            throw e;
        }
    }

    void setDoc(String path, JSONObject fields) throws Exception {
        JSONObject body = new JSONObject().put("fields", fields);
        http("PATCH", DOCS + path, body.toString(), "application/json", token());
    }

    org.json.JSONArray listDocs(String path) throws Exception {
        String r = http("GET", DOCS + path, null, null, token());
        org.json.JSONArray a = new JSONObject(r).optJSONArray("documents");
        return a == null ? new org.json.JSONArray() : a;
    }

    void deleteDoc(String fullName) throws Exception {
        http("DELETE", "https://firestore.googleapis.com/v1/" + fullName, null, null, token());
    }

    static double num(JSONObject f, String k) {
        if (f == null) return Double.NaN;
        JSONObject v = f.optJSONObject(k);
        if (v == null) return Double.NaN;
        if (v.has("doubleValue")) return v.optDouble("doubleValue");
        if (v.has("integerValue")) return Double.parseDouble(v.optString("integerValue"));
        return Double.NaN;
    }
    static String str(JSONObject f, String k) {
        if (f == null) return "";
        JSONObject v = f.optJSONObject(k);
        return v == null ? "" : v.optString("stringValue", "");
    }
    static boolean bool(JSONObject f, String k) {
        if (f == null) return false;
        JSONObject v = f.optJSONObject(k);
        return v != null && v.optBoolean("booleanValue", false);
    }

    static String http(String method, String url, String body, String type, String bearer) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        if ("PATCH".equals(method)) {
            c.setRequestMethod("POST");
            c.setRequestProperty("X-HTTP-Method-Override", "PATCH");
        } else c.setRequestMethod(method);
        c.setConnectTimeout(15000);
        c.setReadTimeout(20000);
        if (bearer != null) c.setRequestProperty("Authorization", "Bearer " + bearer);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", type);
            try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
        }
        int code = c.getResponseCode();
        InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
        StringBuilder sb = new StringBuilder();
        if (in != null) try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line; while ((line = r.readLine()) != null) sb.append(line);
        }
        c.disconnect();
        if (code >= 400) throw new Exception("HTTP " + code + ": " + sb);
        return sb.toString();
    }
}
