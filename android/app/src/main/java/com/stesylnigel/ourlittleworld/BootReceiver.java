package com.stesylnigel.ourlittleworld;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Turns location sharing back on after the phone restarts or the app updates, if it was on before. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        if (!AppActivity.inForeground) Season.apply(c);
        if (!Store.get(c).signedIn()) return;
        try { c.startForegroundService(new Intent(c, LocationService.class)); } catch (Exception ignored) { }
    }
}
