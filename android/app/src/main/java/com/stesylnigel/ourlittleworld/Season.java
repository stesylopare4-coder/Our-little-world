package com.stesylnigel.ourlittleworld;

import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import java.util.Calendar;

/** Switches the app icon for festive seasons: Christmas (1–26 Dec) and New Year (27 Dec – 3 Jan). */
final class Season {
    private static final String PKG = "com.stesylnigel.ourlittleworld";
    private static final String[][] ICONS = {
        {"default", PKG + ".MainActivity"},
        {"xmas", PKG + ".LauncherXmas"},
        {"newyear", PKG + ".LauncherNewYear"},
    };

    static String now() {
        Calendar c = Calendar.getInstance();
        int m = c.get(Calendar.MONTH) + 1, d = c.get(Calendar.DAY_OF_MONTH);
        if (m == 12 && d <= 26) return "xmas";
        if ((m == 12 && d >= 27) || (m == 1 && d <= 3)) return "newyear";
        return "default";
    }

    /** Safe to call often: only touches the launcher when the season changes. Call while the app is in the background. */
    static void apply(Context ctx) {
        try {
            String want = now();
            SharedPreferences sp = ctx.getSharedPreferences("olw-season", Context.MODE_PRIVATE);
            if (want.equals(sp.getString("icon", "default")) && isOn(ctx, want)) return;
            PackageManager pm = ctx.getPackageManager();
            // enable the new icon first, then turn the others off, so the app always has one
            for (String[] ic : ICONS) if (ic[0].equals(want))
                pm.setComponentEnabledSetting(new ComponentName(ctx, ic[1]), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String[] ic : ICONS) if (!ic[0].equals(want))
                pm.setComponentEnabledSetting(new ComponentName(ctx, ic[1]),
                    ic[0].equals("default") ? PackageManager.COMPONENT_ENABLED_STATE_DISABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT,
                    PackageManager.DONT_KILL_APP);
            sp.edit().putString("icon", want).apply();
        } catch (Exception ignored) { }
    }

    private static boolean isOn(Context ctx, String key) {
        for (String[] ic : ICONS) if (ic[0].equals(key)) {
            int s = ctx.getPackageManager().getComponentEnabledSetting(new ComponentName(ctx, ic[1]));
            boolean byDefault = key.equals("default");
            return s == PackageManager.COMPONENT_ENABLED_STATE_ENABLED || (byDefault && s == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT);
        }
        return false;
    }
}
