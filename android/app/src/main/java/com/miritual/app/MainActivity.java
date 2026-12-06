package com.miritual.app;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RitualStepsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
