import { CapacitorPedometer } from "@capgo/capacitor-pedometer";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { localDateKey } from "./ritual";

export const STEP_SETTING_KEY = "mr_step_auto_enabled";

type AndroidSteps = {
  date: string;
  steps: number;
  enabled: boolean;
  available: boolean;
  permission: boolean;
  lastReadingAt: number;
};

const RitualSteps = registerPlugin<{
  getSteps(): Promise<AndroidSteps>;
  enable(): Promise<{ enabled: boolean }>;
  disable(): Promise<void>;
}>("RitualSteps");

export function stepPlatform() {
  return Capacitor.getPlatform();
}

export async function enableNativeSteps() {
  if (Capacitor.getPlatform() === "android") {
    const status = await RitualSteps.getSteps();
    if (!status.available) throw new Error("Este teléfono no tiene sensor de pasos compatible.");
    await RitualSteps.enable();
    return;
  }
  if (Capacitor.getPlatform() === "ios") {
    const status = await CapacitorPedometer.isAvailable();
    if (!status.stepCounting) throw new Error("Este iPhone no admite el conteo de pasos.");
    const permission = await CapacitorPedometer.checkPermissions();
    const granted = permission.activityRecognition === "granted" ? permission : await CapacitorPedometer.requestPermissions();
    if (granted.activityRecognition !== "granted") throw new Error("Activa Movimiento y actividad física en Ajustes para contar pasos.");
    return;
  }
  throw new Error("El podómetro nativo no está disponible en el navegador.");
}

export async function disableNativeSteps() {
  if (Capacitor.getPlatform() === "android") await RitualSteps.disable();
  // iOS uses Core Motion history: stopping means no longer reading it in this app.
}

export async function readNativeSteps(): Promise<{ date: string; steps: number; enabled: boolean } | null> {
  const platform = Capacitor.getPlatform();
  if (platform === "android") {
    const status = await RitualSteps.getSteps();
    if (!status.available || !status.permission || !status.enabled) return null;
    return { date: status.date, steps: status.steps, enabled: true };
  }
  if (platform === "ios") {
    const permission = await CapacitorPedometer.checkPermissions();
    if (permission.activityRecognition !== "granted") return null;
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const result = await CapacitorPedometer.getMeasurement({ start: start.getTime(), end: now.getTime() });
    return { date: localDateKey(now), steps: result.numberOfSteps ?? 0, enabled: true };
  }
  return null;
}