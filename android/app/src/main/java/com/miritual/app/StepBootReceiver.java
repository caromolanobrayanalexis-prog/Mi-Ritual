package com.miritual.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

public class StepBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent == null ? "" : intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        SharedPreferences prefs = context.getSharedPreferences(StepCounterService.PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(StepCounterService.KEY_ENABLED, false) || !StepCounterService.hasMotionPermission(context)) return;
        try {
            Intent service = new Intent(context, StepCounterService.class);
            if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(service);
            else context.startService(service);
        } catch (RuntimeException ignored) {
            // Some devices defer restarts; the app will retry on its next launch.
        }
    }
}