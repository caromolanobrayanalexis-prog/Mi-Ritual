import { App as CapacitorApp } from "@capacitor/app";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Share } from "@capacitor/share";
import type { PluginListenerHandle } from "@capacitor/core";
import type { AppState } from "./ritual";
import { getReminders } from "./ritual";

const REMINDER_ID_START = 3200;
const REMINDER_ID_END = 3500;
const SNOOZE_ID = 3900;
const CHANNEL_ID = "miritual-reminders";
const ACTION_TYPE_ID = "miritual-actions";

export function isNativeApp() {
  return Capacitor.isNativePlatform();
}

export async function chooseNativePhoto(target: "plate" | "label" | "ingredients" | "progress" = "plate"): Promise<string> {
  const photo = await Camera.getPhoto({
    quality: target === "label" || target === "ingredients" ? 75 : 66,
    width: target === "label" || target === "ingredients" ? 1500 : 780,
    height: target === "label" || target === "ingredients" ? 1500 : 780,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Prompt,
    promptLabelHeader: "Añadir una foto",
    promptLabelPhoto: "Elegir de la galería",
    promptLabelPicture: "Tomar una foto",
  });

  if (photo.dataUrl) return photo.dataUrl;
  if (photo.base64String) return `data:image/${photo.format || "jpeg"};base64,${photo.base64String}`;
  throw new Error("No se pudo cargar la imagen seleccionada.");
}

export async function shareCalendarFile(contents: string) {
  const file = await Filesystem.writeFile({
    path: "Mi-Ritual-recordatorios.ics",
    data: contents,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({
    title: "Recordatorios de Mi Ritual",
    files: [file.uri],
    dialogTitle: "Añadir tus horarios al calendario",
  });
}

export async function sharePlainText(title: string, text: string) {
  if (isNativeApp()) {
    await Share.share({ title, text, dialogTitle: title });
    return true;
  }
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    await navigator.share({ title, text });
    return true;
  }
  return false;
}

export async function requestAndScheduleReminders(state: AppState) {
  if (!isNativeApp()) return { status: "web" as const };

  const current = await LocalNotifications.checkPermissions();
  const permission = current.display === "granted" ? current : await LocalNotifications.requestPermissions();
  if (permission.display !== "granted") return { status: "denied" as const };

  if (Capacitor.getPlatform() === "android") {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: "Recordatorios de Mi Ritual",
      description: "Pausas y horarios que elegiste en Mi Ritual.",
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  }

  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: ACTION_TYPE_ID,
        actions: [
          { id: "snooze", title: "Posponer 10 min", foreground: true },
          { id: "open", title: "Abrir Mi Ritual", foreground: true },
        ],
      },
    ],
  });

  const pending = await LocalNotifications.getPending();
  const managed = pending.notifications
    .filter((notification) => notification.id >= REMINDER_ID_START && notification.id < REMINDER_ID_END)
    .map(({ id }) => ({ id }));
  if (managed.length) await LocalNotifications.cancel({ notifications: managed });

  const notifications = getReminders(state).map((reminder, index) => {
    const [hour, minute] = reminder.time.split(":").map(Number);
    return {
      id: REMINDER_ID_START + index,
      title: reminder.title,
      body: reminder.body,
      schedule: { on: { hour, minute } },
      actionTypeId: ACTION_TYPE_ID,
      channelId: CHANNEL_ID,
      extra: { reminderId: reminder.id, tab: reminder.tab },
      autoCancel: true,
    };
  });

  await LocalNotifications.schedule({ notifications });
  const exact = Capacitor.getPlatform() === "android"
    ? await LocalNotifications.checkExactNotificationSetting()
    : { exact_alarm: "granted" as const };

  return {
    status: "scheduled" as const,
    exact: exact.exact_alarm === "granted",
    count: notifications.length,
  };
}

export async function cancelNativeReminders() {
  if (!isNativeApp()) return;
  const pending = await LocalNotifications.getPending();
  const managed = pending.notifications
    .filter((notification) => notification.id >= REMINDER_ID_START && notification.id < REMINDER_ID_END)
    .map(({ id }) => ({ id }));
  if (managed.length) await LocalNotifications.cancel({ notifications: managed });
}

export async function scheduleNativeSnooze(at: number) {
  if (!isNativeApp()) return;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.some((notification) => notification.id === SNOOZE_ID)) {
    await LocalNotifications.cancel({ notifications: [{ id: SNOOZE_ID }] });
  }
  await LocalNotifications.schedule({
    notifications: [
      {
        id: SNOOZE_ID,
        title: "Un recordatorio pendiente",
        body: "Tu pausa sigue aquí cuando estés lista.",
        schedule: { at: new Date(at) },
        actionTypeId: ACTION_TYPE_ID,
        channelId: CHANNEL_ID,
        extra: { reminderId: "snooze" },
      },
    ],
  });
}

export type DevicePermState = "granted" | "denied" | "prompt" | "unsupported";

export async function checkNotificationStatus(): Promise<{ display: DevicePermState; exact: DevicePermState }> {
  if (isNativeApp()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      const display: DevicePermState = perm.display === "granted" ? "granted" : perm.display === "denied" ? "denied" : "prompt";
      if (Capacitor.getPlatform() === "android") {
        const exact = await LocalNotifications.checkExactNotificationSetting();
        return {
          display,
          exact: exact.exact_alarm === "granted" ? "granted" : exact.exact_alarm === "denied" ? "denied" : "prompt",
        };
      }
      return { display, exact: "granted" };
    } catch {
      return { display: "unsupported", exact: "unsupported" };
    }
  }
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { display: "unsupported", exact: "unsupported" };
  }
  const status = Notification.permission;
  return {
    display: status === "granted" ? "granted" : status === "denied" ? "denied" : "prompt",
    exact: "unsupported",
  };
}

export async function requestNotificationPermission(): Promise<DevicePermState> {
  if (isNativeApp()) {
    const result = await LocalNotifications.requestPermissions();
    return result.display === "granted" ? "granted" : result.display === "denied" ? "denied" : "prompt";
  }
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  const result = await Notification.requestPermission();
  return result === "granted" ? "granted" : result === "denied" ? "denied" : "prompt";
}

export function showSystemWebNotification(title: string, body: string) {
  if (isNativeApp() || typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: `miritual-${title}`,
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification.
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: "/icon-192.png" }))
        .catch(() => undefined);
    }
  }
}

export async function openExactAlarmSettings() {
  if (!isNativeApp() || Capacitor.getPlatform() !== "android") return;
  await LocalNotifications.changeExactNotificationSetting();
}

export async function addNativeListeners(options: {
  onSnooze: () => void;
  onCameraRestored: (image: string) => void;
}) {
  if (!isNativeApp()) return () => undefined;
  const handles: PluginListenerHandle[] = [];

  const notificationHandle = await LocalNotifications.addListener("localNotificationActionPerformed", (event) => {
    if (event.actionId === "snooze") options.onSnooze();
  });
  handles.push(notificationHandle);

  const restoredHandle = await CapacitorApp.addListener("appRestoredResult", (event) => {
    if (event.pluginId !== "Camera" || event.methodName !== "getPhoto" || !event.success) return;
    const result = event.data as { dataUrl?: string; base64String?: string; format?: string };
    const image = result.dataUrl ?? (result.base64String ? `data:image/${result.format || "jpeg"};base64,${result.base64String}` : "");
    if (image) options.onCameraRestored(image);
  });
  handles.push(restoredHandle);

  return () => {
    handles.forEach((handle) => void handle.remove());
  };
}