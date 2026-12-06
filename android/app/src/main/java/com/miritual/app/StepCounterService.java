package com.miritual.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class StepCounterService extends Service implements SensorEventListener {
    public static final String ACTION_STOP = "com.miritual.app.STOP_STEPS";
    public static final String PREFS = "mi_ritual_step_sensor";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_DAY = "day";
    public static final String KEY_TODAY = "today";
    public static final String KEY_LAST_RAW = "last_raw";
    public static final String KEY_LAST_READING = "last_reading";

    private static final String CHANNEL_ID = "miritual-steps";
    private static final int NOTIFICATION_ID = 4700;

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private SharedPreferences preferences;
    private long lastNotificationAt = 0;

    public static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static void rollDay(SharedPreferences prefs) {
        String today = todayKey();
        if (!today.equals(prefs.getString(KEY_DAY, ""))) {
            // The counter is cumulative since reboot; a new day needs a new raw baseline.
            prefs.edit().putString(KEY_DAY, today).putInt(KEY_TODAY, 0).putInt(KEY_LAST_RAW, -1).apply();
        }
    }

    public static boolean hasMotionPermission(Context context) {
        return Build.VERSION.SDK_INT < 29 || ContextCompat.checkSelfPermission(context, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        preferences = getSharedPreferences(PREFS, MODE_PRIVATE);
        rollDay(preferences);
        sensorManager = (SensorManager) getSystemService(SENSOR_SERVICE);
        stepSensor = sensorManager == null ? null : sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (stepSensor == null || !hasMotionPermission(this) || !preferences.getBoolean(KEY_ENABLED, false)) {
            preferences.edit().putBoolean(KEY_ENABLED, false).apply();
            stopSelf();
            return;
        }

        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Conteo de pasos", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Mi Ritual cuenta tus pasos mientras llevas el teléfono contigo.");
            manager.createNotificationChannel(channel);
        }
        startForeground(NOTIFICATION_ID, makeNotification(preferences.getInt(KEY_TODAY, 0)));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if ((intent != null && ACTION_STOP.equals(intent.getAction())) || !preferences.getBoolean(KEY_ENABLED, false)) {
            if (sensorManager != null) sensorManager.unregisterListener(this);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (stepSensor == null || !hasMotionPermission(this)) {
            preferences.edit().putBoolean(KEY_ENABLED, false).apply();
            stopSelf();
            return START_NOT_STICKY;
        }
        sensorManager.unregisterListener(this);
        if (!sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_NORMAL)) {
            preferences.edit().putBoolean(KEY_ENABLED, false).apply();
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() != Sensor.TYPE_STEP_COUNTER) return;
        rollDay(preferences);
        int raw = Math.round(event.values[0]);
        int previousRaw = preferences.getInt(KEY_LAST_RAW, -1);
        int delta = previousRaw < 0 || raw < previousRaw ? 0 : Math.max(0, raw - previousRaw);
        int today = preferences.getInt(KEY_TODAY, 0) + delta;
        preferences.edit().putInt(KEY_TODAY, today).putInt(KEY_LAST_RAW, raw).putLong(KEY_LAST_READING, System.currentTimeMillis()).apply();
        long now = System.currentTimeMillis();
        if (now - lastNotificationAt > 60000) {
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIFICATION_ID, makeNotification(today));
            lastNotificationAt = now;
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    private Notification makeNotification(int count) {
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_ritual_notification)
            .setContentTitle("Mi Ritual está contando tus pasos")
            .setContentText(String.format(Locale.getDefault(), "%d pasos detectados hoy", count))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build();
    }

    @Override
    public void onDestroy() {
        if (sensorManager != null) sensorManager.unregisterListener(this);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}