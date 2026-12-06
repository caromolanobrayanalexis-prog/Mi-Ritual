package com.miritual.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.PluginMethod;

@CapacitorPlugin(name = "RitualSteps", permissions = {
    @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION })
})
public class RitualStepsPlugin extends Plugin {
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(StepCounterService.PREFS, Context.MODE_PRIVATE);
    }

    private boolean available() {
        SensorManager sensors = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        return sensors != null && sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null;
    }

    @PluginMethod
    public void getSteps(PluginCall call) {
        SharedPreferences preferences = prefs();
        StepCounterService.rollDay(preferences);
        JSObject result = new JSObject();
        result.put("date", StepCounterService.todayKey());
        result.put("steps", preferences.getInt(StepCounterService.KEY_TODAY, 0));
        result.put("enabled", preferences.getBoolean(StepCounterService.KEY_ENABLED, false));
        result.put("available", available());
        result.put("permission", StepCounterService.hasMotionPermission(getContext()));
        result.put("lastReadingAt", preferences.getLong(StepCounterService.KEY_LAST_READING, 0));
        call.resolve(result);
    }

    @PluginMethod
    public void enable(PluginCall call) {
        if (!available()) {
            call.reject("Este teléfono no tiene un sensor de pasos compatible.");
            return;
        }
        if (!StepCounterService.hasMotionPermission(getContext())) {
            requestPermissionForAlias("activity", call, "onActivityPermission");
            return;
        }
        startCounting(call);
    }

    @PermissionCallback
    private void onActivityPermission(PluginCall call) {
        if (!StepCounterService.hasMotionPermission(getContext())) {
            call.reject("Se necesita permiso de actividad física para contar pasos.");
            return;
        }
        startCounting(call);
    }

    private void startCounting(PluginCall call) {
        prefs().edit().putBoolean(StepCounterService.KEY_ENABLED, true).apply();
        try {
            Intent intent = new Intent(getContext(), StepCounterService.class);
            if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(intent);
            else getContext().startService(intent);
            JSObject result = new JSObject();
            result.put("enabled", true);
            call.resolve(result);
        } catch (Exception error) {
            prefs().edit().putBoolean(StepCounterService.KEY_ENABLED, false).apply();
            call.reject("Android no permitió iniciar el conteo en segundo plano.", error);
        }
    }

    @PluginMethod
    public void disable(PluginCall call) {
        prefs().edit().putBoolean(StepCounterService.KEY_ENABLED, false).putInt(StepCounterService.KEY_LAST_RAW, -1).apply();
        getContext().stopService(new Intent(getContext(), StepCounterService.class));
        call.resolve();
    }
}