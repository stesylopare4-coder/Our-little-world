package com.stesylnigel.ourlittleworld;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Receives the result of an in-app update and shows Android's "Install" screen when needed. */
public class UpdateReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) {
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { c.startActivity(confirm); MainActivity.updateState("confirm", ""); }
                catch (Exception e) { MainActivity.updateState("error", "Couldn't open the installer"); }
            }
        } else if (st == PackageInstaller.STATUS_SUCCESS) {
            MainActivity.updateState("done", "");
        } else if (st == PackageInstaller.STATUS_FAILURE_ABORTED) {
            MainActivity.updateState("cancelled", "");
        } else {
            String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            MainActivity.updateState("error", msg == null ? "" : msg);
        }
    }
}
