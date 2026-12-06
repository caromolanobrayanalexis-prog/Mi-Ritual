import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Capacitor } from "@capacitor/core";
import {
  Activity,
  AlarmClock,
  Check,
  Download,
  Heart,
  Leaf,
  LockKeyhole,
  Moon,
  Sparkles,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AlertsDialog,
  InstallDialog,
  ProfileDialog,
  RecipeDialog,
  type AlertFormValues,
  type ProfileFormValues,
} from "./components/Dialogs";
import {
  CareView,
  DashboardView,
  FastingView,
  OfficeView,
  ProgressView,
  ReminderBanner,
  WorkoutDialog,
} from "./components/Views";
import {
  ACCOUNTS_KEY,
  PLATE_PARTS,
  STORAGE_KEY,
  WORKOUTS,
  defaultDay,
  estimateTargets,
  getCurrentDay,
  getReminders,
  loadAccounts,
  loadState,
  localDateKey,
  makeCalendarFile,
  normalizeState,
  normalizeDay,
  saveAccounts,
  type AppState,
  type DayRecord,
  type ExerciseModelMode,
  type TabId,
} from "./lib/ritual";
import { analyzeFoodImage, type VisionKind, type VisionResult } from "./lib/foodAi";
import { BASIC_IDS, CATALOG, PANTRY_RECIPES, SUGGESTED_MARKET_PLANS, formatCop, getPantry, matchCatalogItem } from "./lib/pantry";
import { STEP_SETTING_KEY, disableNativeSteps, enableNativeSteps, readNativeSteps, stepPlatform } from "./lib/steps";
import {
  addNativeListeners,
  cancelNativeReminders,
  chooseNativePhoto,
  isNativeApp,
  openExactAlarmSettings,
  requestAndScheduleReminders,
  scheduleNativeSnooze,
  shareCalendarFile,
  sharePlainText,
} from "./lib/native";

type Modal = "profile" | "alerts" | "install" | null;
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type AlertMessage = { title: string; body: string; tab: TabId };
type PlateEstimate = { k: number; p: number; missing: string; adjust: string; snack: string };
type WorkoutSession = { id: string; initialStep: number; startedAt: number };
type PhotoTarget = "plate" | "label" | "ingredients" | "progress";

const WELCOME_QUOTES = [
  "Cada pequeño cuidado que eliges hoy es una forma de estar contigo.",
  "No necesitas un día perfecto para sentirte bien con tu camino.",
  "Hacer una pausa también es una manera de avanzar.",
  "Tu ritmo merece respeto. Respira y vuelve a empezar cuando quieras.",
  "Las cosas bonitas comienzan con un gesto pequeño y posible.",
  "Hoy puedes cuidar de ti sin exigirte más de la cuenta.",
  "La constancia se construye con cariño, no con prisa.",
  "Escucharte es una parte importante de cualquier rutina.",
  "A veces avanzar es simplemente volver a intentarlo con calma.",
  "Haz espacio para lo que te hace bien, un momento a la vez.",
];

function pickNewQuote() {
  try {
    const last = Number(localStorage.getItem("mr_last_quote") ?? -1);
    let next = Math.floor(Math.random() * (WELCOME_QUOTES.length - 1));
    if (next >= last && last >= 0 && last < WELCOME_QUOTES.length) next += 1;
    localStorage.setItem("mr_last_quote", String(next));
    return WELCOME_QUOTES[next];
  } catch {
    return WELCOME_QUOTES[Math.floor(Math.random() * WELCOME_QUOTES.length)];
  }
}

const OPENING_QUOTE = pickNewQuote();

const NAV_ITEMS = [
  { id: "hoy", label: "Hoy", Icon: Sparkles },
  { id: "ayuno", label: "Ayuno y mercado", Icon: Leaf },
  { id: "oficina", label: "Oficina y pasos", Icon: Activity },
  { id: "cuidado", label: "Piel y sueño", Icon: Heart },
  { id: "progreso", label: "Progreso", Icon: Sun },
] satisfies { id: TabId; label: string; Icon: typeof Sparkles }[];

function scheduleSignature(state: AppState) {
  return [
    state.al.nativeOn ? "on" : "off",
    state.al.bf,
    state.al.sf,
    state.al.sn,
    state.al.lead,
    state.al.oMin,
    state.ofi.s,
    state.ofi.e,
  ].join("|");
}

function normalizeUsername(value: string) {
  return value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._@-]+/g, ".").replace(/^\.+|\.+$/g, "");
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function legacyPinHash(pin: string) {
  const value = [...pin].reduce((hash, character) => ((hash << 5) + hash) ^ character.charCodeAt(0), 5381);
  return `h${value}`;
}

async function hashPin(pin: string) {
  if (!globalThis.crypto?.subtle) return legacyPinHash(pin);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 120000 }, key, 256);
  return `pbkdf2$120000$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(digest))}`;
}

async function verifyPin(pin: string, stored: string) {
  if (!stored) return true;
  if (!stored.startsWith("pbkdf2$")) return stored === legacyPinHash(pin);
  if (!globalThis.crypto?.subtle) return false;
  const [, iterationText, saltHex, expected] = stored.split("$");
  const salt = new Uint8Array(saltHex.match(/.{2}/g)?.map((part) => Number.parseInt(part, 16)) ?? []);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: Number(iterationText) }, key, 256);
  return bytesToHex(new Uint8Array(digest)) === expected;
}

function compressImage(file: File, target: PhotoTarget): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la foto."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("El archivo no parece ser una imagen válida."));
      image.onload = () => {
        const scale = Math.min(1, (["label", "ingredients"].includes(target) ? 1500 : 760) / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) return reject(new Error("No se pudo procesar la foto."));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", ["label", "ingredients"].includes(target) ? 0.76 : 0.68));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function BrandMark() {
  return <span className="brand-mark" aria-label="Mi Ritual"><svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="20" r="8" fill="#FACFA2"/><path d="M7 29c4-3 9-5 17-5s13 2 17 5" stroke="#FFF8E9" strokeWidth="2.1" strokeLinecap="round"/><path d="M10 34c4-2 9-3 14-3s10 1 14 3" stroke="#FFF8E9" strokeWidth="2.1" strokeLinecap="round"/><path d="M15 39c3-1.4 6-2 9-2s6 .6 9 2" stroke="#FFF8E9" strokeWidth="2.1" strokeLinecap="round"/><path d="M24 6v3M9 14l3 2M39 14l-3 2" stroke="#FACFA2" strokeWidth="2" strokeLinecap="round"/></svg></span>;
}

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [tab, setTab] = useState<TabId>("hoy");
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState("");
  const [activeAlert, setActiveAlert] = useState<AlertMessage | null>(null);
  const [platePhoto, setPlatePhoto] = useState("");
  const [labelPhoto, setLabelPhoto] = useState("");
  const [ingredientsPhoto, setIngredientsPhoto] = useState("");
  const [selectedPlate, setSelectedPlate] = useState<string[]>(["pr", "vg", "cb"]);
  const [plateResult, setPlateResult] = useState<PlateEstimate | null>(null);
  const [visionResults, setVisionResults] = useState<{ plate: VisionResult | null; label: VisionResult | null }>({ plate: null, label: null });
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [pedometerOn, setPedometerOn] = useState(() => isNativeApp() && localStorage.getItem(STEP_SETTING_KEY) === "1");
  const [stepStatus, setStepStatus] = useState("");
  const welcomeQuote = OPENING_QUOTE;
  const [recipeKey, setRecipeKey] = useState<string | null>(null);
  const [selectedRecipes, setSelectedRecipes] = useState<string[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(() =>
    isNativeApp() || (typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches),
  );
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | null>(null);
  const [now, setNow] = useState(Date.now());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoTargetRef = useRef<PhotoTarget>("progress");
  const stateRef = useRef(state);
  const toastTimerRef = useRef<number | undefined>(undefined);
  const syncSignatureRef = useRef("");
  const motionHandlerRef = useRef<((event: DeviceMotionEvent) => void) | null>(null);
  const lastStepRef = useRef(0);
  const pendingStepsRef = useRef(0);
  const visionRequestRef = useRef(0);
  const initialMinute = new Date();
  const lastReminderMinuteRef = useRef(initialMinute.getHours() * 60 + initialMinute.getMinutes());
  const lastReminderCheckRef = useRef(Date.now());
  stateRef.current = state;

  const day = getCurrentDay(state);
  const habitScore = (day.h.length / 6) * 40;
  const waterScore = (Math.min(1, day.w / Math.max(1, state.prof.wGoal))) * 30;
  const moveScore = (Math.min(1, day.s / Math.max(1, state.prof.sGoal))) * 30;
  const dayScore = Math.min(100, Math.round(habitScore + waterScore + moveScore));
  const dateLabel = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const inMeetingMute = state.al.mute > now;
  const muteMinutesLeft = inMeetingMute ? Math.max(1, Math.ceil((state.al.mute - now) / 60000)) : 0;

  function notify(message: string) {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3000);
  }

  function updateDay(update: (current: DayRecord) => DayRecord) {
    const date = localDateKey();
    setState((current) => {
      const dayRecord = normalizeDay(current.days[date]);
      return { ...current, days: { ...current.days, [date]: update(dayRecord) } };
    });
  }

  function navigateTo(nextTab: TabId) {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openInspector() {
    setTab("ayuno");
    window.setTimeout(() => document.getElementById("food-inspector")?.scrollIntoView({ behavior: "smooth", block: "start" }), 90);
  }

  function playChime() {
    if (stateRef.current.al.mute > Date.now()) return;
    try {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = 640;
      gain.gain.value = 0.055;
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.2);
    } catch {
      // Browsers can block audio until the user interacts with the page.
    }
  }

  function addWater(amount: number) {
    updateDay((current) => ({ ...current, w: Math.max(0, current.w + amount) }));
    if (amount > 0) playChime();
  }

  function addSteps(amount: number) {
    updateDay((current) => {
      const manualSteps = Math.max(0, (current.manualSteps ?? current.s) + amount);
      return { ...current, manualSteps, s: manualSteps + (current.autoSteps ?? 0) };
    });
  }

  function syncAutomaticSteps(date: string, count: number) {
    if (date !== localDateKey() || !Number.isFinite(count)) return;
    setState((current) => {
      const previous = normalizeDay(current.days[date]);
      const autoSteps = Math.max(0, Math.round(count));
      if (previous.autoSteps === autoSteps) return current;
      const updated = { ...previous, autoSteps, s: (previous.manualSteps ?? 0) + autoSteps };
      return { ...current, days: { ...current.days, [date]: updated } };
    });
  }

  function flushSensorSteps() {
    const pending = pendingStepsRef.current;
    if (pending <= 0) return;
    pendingStepsRef.current = 0;
    addSteps(pending);
  }

  function toggleHabit(index: number) {
    updateDay((current) => ({
      ...current,
      h: current.h.includes(index) ? current.h.filter((item) => item !== index) : [...current.h, index],
    }));
  }

  function startFast(offsetHours = 0) {
    const start = Date.now() - offsetHours * 60 * 60 * 1000;
    setState((current) => ({ ...current, fast: { ...current.fast, on: true, t0: start, rem: false } }));
    notify("El cronómetro de ayuno está en marcha.");
  }

  function endFast(feeling: string) {
    setState((current) => {
      if (!current.fast.on) return current;
      const hours = Math.max(0, (Date.now() - current.fast.t0) / 3600000).toFixed(1);
      const hist = [...current.fast.hist, { d: localDateKey(), h: hours, f: feeling }].slice(-30);
      return { ...current, fast: { ...current.fast, on: false, rem: false, hist } };
    });
    notify("Sesión guardada. Gracias por escuchar tu cuerpo.");
  }

  function setFastProtocol(id: string) {
    setState((current) => ({ ...current, fast: { ...current.fast, p: id } }));
  }

  function evaluatePlate() {
    const selected = PLATE_PARTS.filter((part) => selectedPlate.includes(part.id));
    const calories = selected.reduce((sum, part) => sum + part.k, 0) || 400;
    const protein = selected.reduce((sum, part) => sum + part.p, 0) || 18;
    const hasProtein = selectedPlate.includes("pr");
    const hasVegetables = selectedPlate.includes("vg");
    setPlateResult({
      k: calories,
      p: protein,
      missing: !hasProtein ? "Prueba añadir una proteína que disfrutes." : !hasVegetables ? "Añade verduras o fruta de varios colores." : "Ya incluyes proteína y verduras en tu plato.",
      adjust: selectedPlate.includes("ex") ? "Puedes reducir la porción extra o elegir una preparación distinta." : "Ajusta cantidades según tu hambre y la comida del día.",
      snack: protein < 22 ? "Yogur griego con fruta o frutos secos." : "Fruta con un puñado pequeño de almendras.",
    });
  }

  function addPlateToDay() {
    if (!plateResult) return;
    updateDay((current) => ({ ...current, meals: [...current.meals, { n: "Plato evaluado", k: plateResult.k }] }));
    setPlateResult(null);
    notify("Estimación añadida al resumen del día.");
  }

  function addRecipeToDay(key: string) {
    const recipe = PANTRY_RECIPES.find((item) => item.key === key);
    if (!recipe) return;
    updateDay((current) => ({ ...current, meals: [...current.meals, { n: recipe.t, k: recipe.k }] }));
    notify(`"${recipe.t}" sumada a tu registro de hoy.`);
  }

  async function analyzePhoto(kind: VisionKind) {
    const image = kind === "plate" ? platePhoto : labelPhoto;
    if (!image) return;
    const requestId = ++visionRequestRef.current;
    setAiBusy(true);
    setAiError("");
    try {
      const result = await analyzeFoodImage(kind, image, state.prof.allergies ?? "", ingredientsPhoto);
      if (requestId === visionRequestRef.current) setVisionResults((current) => ({ ...current, [kind]: result }));
    } catch (error) {
      if (requestId === visionRequestRef.current) setAiError(error instanceof Error ? error.message : "No fue posible leer la foto.");
    } finally {
      if (requestId === visionRequestRef.current) setAiBusy(false);
    }
  }

  function registerVision(result: VisionResult) {
    if (result.calories === null) return;
    updateDay((current) => ({ ...current, meals: [...current.meals, { n: result.name, k: result.calories! }] }));
    setVisionResults((current) => ({ ...current, [result.kind]: null }));
    notify("Porción añadida al resumen de hoy.");
  }

  function addToPantry(name: string, aisle: string) {
    const match = matchCatalogItem(name);
    setState((current) => {
      if (match) {
        if (current.foods.includes(match.id)) return current;
        return { ...current, foods: [...current.foods, match.id] };
      }
      const id = `custom-${Date.now()}`;
      return {
        ...current,
        customFoods: [...current.customFoods, { id, n: name.trim(), a: aisle, q: "" }],
        foods: [...current.foods, id],
      };
    });
  }

  function removeFromPantry(id: string) {
    setState((current) => ({
      ...current,
      foods: current.foods.filter((item) => item !== id),
    }));
  }

  function addBasicsToPantry() {
    setState((current) => ({
      ...current,
      foods: Array.from(new Set([...current.foods, ...BASIC_IDS])),
    }));
    notify("Básicos agregados a tu despensa.");
  }

  function toggleRecipe(key: string) {
    setSelectedRecipes((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  }

  function planMarketItems(ids: string[], source: string) {
    setState((current) => {
      const existing = new Map((current.marketPlan ?? []).map((entry) => [entry.id, entry]));
      ids.forEach((id) => {
        if (current.foods.includes(id)) return;
        const prev = existing.get(id);
        existing.set(id, {
          id,
          source: prev?.source && !prev.source.includes(source) ? `${prev.source}, ${source}` : (prev?.source ?? source),
        });
      });
      return { ...current, marketPlan: Array.from(existing.values()) };
    });
    notify("Agregado a tu lista de mercado con precio estimado en COP.");
  }

  function applySuggestedPlan(planId: "esencial" | "completo") {
    const plan = SUGGESTED_MARKET_PLANS.find((entry) => entry.id === planId) ?? SUGGESTED_MARKET_PLANS[0];
    const missing = plan.ids.filter((id) => !state.foods.includes(id));
    if (!missing.length) {
      notify("¡Ya tienes todos los alimentos de ese plan en tu despensa!");
      return;
    }
    const prices = state.marketPrices ?? {};
    const total = missing.reduce((sum, id) => sum + (prices[id] ?? CATALOG.find((item) => item.id === id)?.cop ?? 0), 0);
    setState((current) => {
      const map = new Map((current.marketPlan ?? []).map((entry) => [entry.id, entry]));
      missing.forEach((id) => {
        if (!map.has(id)) map.set(id, { id, source: plan.title });
      });
      return { ...current, marketPlan: Array.from(map.values()) };
    });
    notify(`${plan.title} listo: ${missing.length} productos (~${formatCop(total, true)}).`);
  }

  function addCustomMarketItem(name: string, aisle: string, cop: number) {
    const id = `mcustom-${Date.now()}`;
    setState((current) => ({
      ...current,
      marketCustom: [...(current.marketCustom ?? []), { id, n: name, a: aisle, q: "1 unidad", cop }],
    }));
    notify(`${name} agregado al mercado (~${formatCop(cop, true)}).`);
  }

  function updateMarketPrice(id: string, cop: number) {
    setState((current) => ({
      ...current,
      marketPrices: { ...(current.marketPrices ?? {}), [id]: Math.max(0, Math.round(cop)) },
    }));
    notify(`Precio actualizado a ${formatCop(cop, true)}.`);
  }

  function toggleMarketItem(id: string) {
    setState((current) => ({
      ...current,
      mkt: current.mkt.includes(id) ? current.mkt.filter((item) => item !== id) : [...current.mkt, id],
    }));
  }

  function removeFromMarket(id: string) {
    setSelectedRecipes((current) =>
      current.filter((key) => {
        const recipe = PANTRY_RECIPES.find((entry) => entry.key === key);
        return !recipe?.r.includes(id);
      }),
    );
    setState((current) => ({
      ...current,
      mkt: current.mkt.filter((item) => item !== id),
      marketPlan: (current.marketPlan ?? []).filter((entry) => entry.id !== id),
      marketCustom: (current.marketCustom ?? []).filter((entry) => entry.id !== id),
    }));
  }

  function clearMarket() {
    setSelectedRecipes([]);
    setState((current) => ({ ...current, mkt: [], marketPlan: [], marketCustom: [] }));
    notify("Lista de mercado vaciada.");
  }

  function sendCheckedToPantry(ids: string[]) {
    if (!ids.length) return;
    const idSet = new Set(ids);
    setState((current) => {
      const customToMove = (current.marketCustom ?? []).filter((entry) => idSet.has(entry.id));
      const newCustomFoods = [
        ...current.customFoods,
        ...customToMove.map((entry) => ({ id: entry.id, n: entry.n, a: entry.a, q: entry.q })),
      ];
      const nextFoods = Array.from(new Set([...current.foods, ...ids]));
      return {
        ...current,
        foods: nextFoods,
        customFoods: newCustomFoods,
        mkt: current.mkt.filter((item) => !idSet.has(item)),
        marketPlan: (current.marketPlan ?? []).filter((entry) => !idSet.has(entry.id)),
        marketCustom: (current.marketCustom ?? []).filter((entry) => !idSet.has(entry.id)),
      };
    });
    notify(`${ids.length} ${ids.length === 1 ? "producto pasó" : "productos pasaron"} a tu despensa. ¡Ideas actualizadas!`);
  }

  function copyText(text: string, successMessage = "Lista copiada lista para pegar en WhatsApp.") {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(() => notify(successMessage)).catch(() => notify("No se pudo copiar automáticamente."));
      return;
    }
    notify("Copia el texto manualmente desde Compartir.");
  }

  async function shareWhatsAppText(text: string) {
    try {
      const shared = await sharePlainText("Lista de Mercado · Mi Ritual", text);
      if (!shared) copyText(text, "Lista copiada al portapapeles para compartir.");
    } catch {
      // User cancelled native share sheet.
    }
  }

  function downloadBackup() {
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), state }, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Mi-Ritual-respaldo-${localDateKey()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
    notify("Copia de respaldo descargada (.json).");
  }

  function importBackup(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { state?: Partial<AppState> } & Partial<AppState>;
        const rawState = parsed.state && typeof parsed.state === "object" ? parsed.state : parsed;
        const restored = normalizeState(rawState);
        setState(restored);
        setModal(null);
        notify("¡Tus datos y despensa fueron restaurados!");
      } catch {
        notify("El archivo seleccionado no es un respaldo válido.");
      }
    };
    reader.readAsText(file);
  }

  async function triggerPwaInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      notify("¡Instalando Mi Ritual en tu dispositivo!");
    }
  }

  function saveWeight(weight: number) {
    if (!Number.isFinite(weight) || weight < 30 || weight > 300) {
      notify("Revisa que el peso esté entre 30 y 300 kg.");
      return;
    }
    setState((current) => {
      const date = localDateKey();
      const profile = { ...current.prof, w: weight };
      const targets = estimateTargets(profile);
      const weights = [...current.weights.filter((item) => item.d !== date), { d: date, w: weight }].slice(-60);
      return { ...current, prof: { ...profile, ...targets }, weights };
    });
    notify("Peso guardado en tu progreso.");
  }

  function removePhotos() {
    if (!window.confirm("¿Eliminar todas las fotos guardadas de este dispositivo?")) return;
    setState((current) => ({ ...current, photos: [] }));
    notify("Fotos eliminadas del dispositivo.");
  }

  function savePhoto(image: string, target: PhotoTarget) {
    if (target === "plate") {
      visionRequestRef.current += 1;
      setAiBusy(false);
      setPlatePhoto(image);
      setPlateResult(null);
      setVisionResults((current) => ({ ...current, plate: null }));
      setAiError("");
      return;
    }
    if (target === "label") {
      visionRequestRef.current += 1;
      setAiBusy(false);
      setLabelPhoto(image);
      setVisionResults((current) => ({ ...current, label: null }));
      setAiError("");
      return;
    }
    if (target === "ingredients") {
      visionRequestRef.current += 1;
      setAiBusy(false);
      setIngredientsPhoto(image);
      setVisionResults((current) => ({ ...current, label: null }));
      setAiError("");
      return;
    }
    setState((current) => ({
      ...current,
      photos: [...current.photos, { d: localDateKey(), w: current.prof.w, img: image }].slice(-8),
    }));
    notify("Foto guardada de forma privada en este dispositivo.");
  }

  async function requestPhoto(target: PhotoTarget) {
    photoTargetRef.current = target;
    try {
      sessionStorage.setItem("mr_photo_intent", target);
    } catch {
      // Session storage may be unavailable in private browsing.
    }
    if (isNativeApp()) {
      try {
        const image = await chooseNativePhoto(target);
        savePhoto(image, target);
      } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo abrir la cámara.";
        if (!/cancel/i.test(message)) notify(message);
      } finally {
        try { sessionStorage.removeItem("mr_photo_intent"); } catch { /* Storage can be disabled. */ }
      }
    } else {
      fileInputRef.current?.click();
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    try { sessionStorage.removeItem("mr_photo_intent"); } catch { /* Storage can be disabled. */ }
    if (!file) return;
    try {
      const image = await compressImage(file, photoTargetRef.current);
      savePhoto(image, photoTargetRef.current);
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo procesar la foto.");
    }
  }

  function snoozeReminder() {
    const snoozeAt = Date.now() + 10 * 60 * 1000;
    setState((current) => ({ ...current, al: { ...current.al, snz: snoozeAt } }));
    void scheduleNativeSnooze(snoozeAt).catch(() => notify("No se pudo programar el aviso pospuesto."));
    setActiveAlert(null);
    notify("Te lo recordaré en 10 minutos.");
  }

  async function exportCalendar() {
    const contents = makeCalendarFile(state);
    if (isNativeApp()) {
      try {
        await shareCalendarFile(contents);
        notify("Elige tu calendario en el menú para guardar los horarios.");
        return;
      } catch {
        notify("No se pudo abrir Compartir. Descargando el archivo .ics.");
      }
    }
    const blob = new Blob([contents], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Mi-Ritual-recordatorios.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
    notify("Calendario .ics descargado.");
  }

  function openReminderAction() {
    if (activeAlert) navigateTo(activeAlert.tab);
    setActiveAlert(null);
  }

  function toggleMute() {
    const currentNow = Date.now();
    const muted = state.al.mute > currentNow;
    const nextMute = muted ? 0 : currentNow + 60 * 60 * 1000;
    setNow(currentNow);
    setState((current) => ({ ...current, al: { ...current.al, mute: nextMute } }));
    notify(muted ? "Sonidos de la app reactivados." : "Sonidos silenciados durante 1 hora (modo reunión).");
  }

  function setExerciseModel(mode: ExerciseModelMode) {
    setState((current) => ({ ...current, exerciseModel: mode }));
  }

  function startWorkout(id: string, initialStep = 0) {
    setActiveWorkout({ id, initialStep, startedAt: Date.now() });
  }

  function completeWorkout(minutes: number) {
    updateDay((current) => ({ ...current, m: current.m + minutes }));
    setActiveWorkout(null);
    notify(`Pausa completada (+${minutes} min). Un buen momento para volver.`);
  }

  function closeWorkout(elapsedSeconds = 0) {
    if (activeWorkout) {
      const workout = WORKOUTS.find((item) => item.id === activeWorkout.id);
      const minutes = Math.min(workout?.duration ?? 5, Math.floor(elapsedSeconds / 60));
      if (minutes > 0) updateDay((current) => ({ ...current, m: current.m + minutes }));
    }
    setActiveWorkout(null);
  }

  async function togglePedometer() {
    if (pedometerOn) {
      if (motionHandlerRef.current) window.removeEventListener("devicemotion", motionHandlerRef.current);
      motionHandlerRef.current = null;
      flushSensorSteps();
      if (isNativeApp()) {
        try { await disableNativeSteps(); } catch { notify("No se pudo detener el servicio de pasos."); return; }
      }
      setPedometerOn(false);
      localStorage.removeItem(STEP_SETTING_KEY);
      setStepStatus("");
      notify("Conteo automático desactivado.");
      return;
    }

    if (isNativeApp()) {
      try {
        await enableNativeSteps();
        localStorage.setItem(STEP_SETTING_KEY, "1");
        setPedometerOn(true);
        setStepStatus("");
        const reading = await readNativeSteps();
        if (reading) syncAutomaticSteps(reading.date, reading.steps);
        notify(stepPlatform() === "android" ? "El conteo seguirá activo con el teléfono bloqueado." : "Core Motion sumará pasos incluso cuando cierres la app.");
      } catch (error) {
        setStepStatus(error instanceof Error ? error.message : "No se pudo activar el sensor.");
      }
      return;
    }

    if (!("DeviceMotionEvent" in window)) {
      setStepStatus("Este navegador no ofrece acceso al sensor de movimiento.");
      return;
    }
    const motionType = window.DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };
    if (typeof motionType.requestPermission === "function") {
      try {
        const permission = await motionType.requestPermission();
        if (permission !== "granted") {
          setStepStatus("Necesitas permitir el movimiento para usar el podómetro del navegador.");
          return;
        }
      } catch {
        setStepStatus("No se pudo activar el sensor de movimiento.");
        return;
      }
    }

    let recovering = false;
    const onMotion = (event: DeviceMotionEvent) => {
      const acceleration = event.acceleration;
      let magnitude: number;
      if (acceleration?.x !== null && acceleration?.x !== undefined) {
        magnitude = Math.hypot(acceleration.x, acceleration.y ?? 0, acceleration.z ?? 0);
      } else {
        const gravity = event.accelerationIncludingGravity;
        if (gravity?.x === null || gravity?.x === undefined) return;
        magnitude = Math.abs(Math.hypot(gravity.x, gravity.y ?? 0, gravity.z ?? 0) - 9.81);
      }
      if (magnitude < 0.65) recovering = false;
      if (magnitude > 1.35 && !recovering && Date.now() - lastStepRef.current > 330) {
        recovering = true;
        lastStepRef.current = Date.now();
        pendingStepsRef.current += 1;
      }
    };
    motionHandlerRef.current = onMotion;
    window.addEventListener("devicemotion", onMotion);
    setPedometerOn(true);
    setStepStatus("");
    notify("Sensor activo. Lleva el móvil contigo para estimar pasos.");
  }

  async function saveProfile(values: ProfileFormValues) {
    const name = values.n.trim();
    const username = normalizeUsername(values.u || name);
    if (!username) throw new Error("Añade un usuario o un nombre válido para guardar el perfil.");
    if (!Number.isFinite(values.w) || values.w < 30 || values.w > 300) throw new Error("Revisa el peso actual.");
    if (!Number.isFinite(values.gw) || values.gw < 30 || values.gw > 300) throw new Error("Revisa la meta personal.");
    if (!Number.isFinite(values.h) || values.h < 120 || values.h > 230) throw new Error("Revisa la estatura.");
    if (!Number.isFinite(values.age) || values.age < 18 || values.age > 100) throw new Error("La estimación del perfil está pensada para personas adultas.");

    const accounts = loadAccounts();
    const existing = accounts[username];
    if (existing && username !== state.acc.u) throw new Error("Ese usuario ya existe. Ábrelo desde la pestaña Cambiar perfil.");
    const pinHash = values.pin ? await hashPin(values.pin) : existing?.ph ?? "";
    const profile = { ...state.prof, n: name, age: values.age, sex: values.sex, w: values.w, gw: values.gw, h: values.h, allergies: values.allergies.trim().slice(0, 180) };
    const targets = estimateTargets(profile);
    const nextState = normalizeState({
      ...state,
      ok: true,
      prof: { ...profile, ...targets },
      ofi: { s: values.officeStart, e: values.officeEnd },
      al: { ...state.al, bf: values.bf, sf: values.sf, sn: values.sn },
      acc: { u: username, pin: Boolean(pinHash) },
    });

    accounts[username] = { u: username, n: name, ph: pinHash, st: nextState };
    saveAccounts(accounts);
    setState(nextState);
    setModal(null);
    notify(`Perfil de ${name} guardado en este dispositivo.`);
  }

  async function switchAccount(username: string, pin: string) {
    const account = loadAccounts()[username];
    if (!account) throw new Error("No encontramos ese perfil en este dispositivo.");
    if (account.ph && !(await verifyPin(pin, account.ph))) throw new Error("El PIN no coincide.");
    const nextState = normalizeState(account.st);
    visionRequestRef.current += 1;
    setAiBusy(false);
    setState(nextState);
    navigateTo("hoy");
    setPlatePhoto("");
    setLabelPhoto("");
    setIngredientsPhoto("");
    setPlateResult(null);
    setVisionResults({ plate: null, label: null });
    setAiError("");
    setModal(null);
    notify(`Hola, ${nextState.prof.n || username}.`);
  }

  function saveAlertSettings(values: AlertFormValues) {
    setState((current) => ({
      ...current,
      ofi: { s: values.officeStart, e: values.officeEnd },
      al: { ...current.al, bf: values.bf, sf: values.sf, sn: values.sn, lead: values.lead, oMin: values.oMin },
    }));
    setModal(null);
    notify("Horarios actualizados.");
  }

  async function toggleNativeNotifications() {
    if (!isNativeApp()) {
      notify("En el navegador puedes descargar el calendario .ics.");
      return;
    }
    if (state.al.nativeOn) {
      await cancelNativeReminders();
      const next = { ...state, al: { ...state.al, nativeOn: false } };
      syncSignatureRef.current = scheduleSignature(next);
      setState(next);
      notify("Avisos nativos desactivados.");
      return;
    }

    try {
      const result = await requestAndScheduleReminders(state);
      if (result.status !== "scheduled") {
        notify("No hay permiso para mostrar notificaciones. Revisa los ajustes del teléfono.");
        return;
      }
      const next = { ...state, al: { ...state.al, nativeOn: true } };
      syncSignatureRef.current = scheduleSignature(next);
      setState(next);
      notify(result.exact ? `${result.count} recordatorios programados.` : "Avisos programados. Android puede entregarlos con retraso.");
    } catch {
      notify("No se pudieron programar los avisos. Revisa los permisos del teléfono.");
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.lang = "es";
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (state.acc.u) {
        const accounts = loadAccounts();
        const existing = accounts[state.acc.u];
        accounts[state.acc.u] = {
          u: state.acc.u,
          n: state.prof.n || state.acc.u,
          ph: existing?.ph,
          st: state,
        };
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      }
    } catch {
      notify("No se pudo guardar todo el registro. Libera espacio de almacenamiento.");
    }
  }, [state]);

  useEffect(() => {
    const signature = scheduleSignature(state);
    if (!isNativeApp() || syncSignatureRef.current === signature) return;
    syncSignatureRef.current = signature;
    if (!state.al.nativeOn) {
      void cancelNativeReminders().catch(() => undefined);
      return;
    }
    let active = true;
    void requestAndScheduleReminders(stateRef.current).then((result) => {
      if (!active || result.status === "scheduled") return;
      setState((current) => ({ ...current, al: { ...current.al, nativeOn: false } }));
      notify("Los permisos de notificación cambiaron. Actívalos de nuevo en Ajustes.");
    }).catch(() => {
      if (!active) return;
      setState((current) => ({ ...current, al: { ...current.al, nativeOn: false } }));
      notify("No se pudieron actualizar los avisos del dispositivo.");
    });
    return () => { active = false; };
  }, [state.al.nativeOn, state.al.bf, state.al.sf, state.al.sn, state.al.lead, state.al.oMin, state.ofi.s, state.ofi.e]);

  useEffect(() => {
    let dispose: () => void = () => {};
    let mounted = true;
    void addNativeListeners({
      onSnooze: () => {
        const snoozeAt = Date.now() + 10 * 60 * 1000;
        setState((current) => ({ ...current, al: { ...current.al, snz: snoozeAt } }));
        void scheduleNativeSnooze(snoozeAt);
      },
      onCameraRestored: (image) => {
        const storedTarget = sessionStorage.getItem("mr_photo_intent") as PhotoTarget | null;
        savePhoto(image, storedTarget ?? photoTargetRef.current);
        sessionStorage.removeItem("mr_photo_intent");
      },
    }).then((remove) => {
      if (mounted) dispose = remove;
      else remove();
    }).catch(() => undefined);
    return () => {
      mounted = false;
      dispose();
    };
  }, []);

  useEffect(() => {
    if (!modal && !activeWorkout && !activeAlert) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setModal(null);
      setActiveWorkout(null);
      setActiveAlert(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [modal, activeWorkout, activeAlert]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = stateRef.current;
      const nowDate = new Date();
      const minute = `${String(nowDate.getHours()).padStart(2, "0")}:${String(nowDate.getMinutes()).padStart(2, "0")}`;
      const minuteNumber = nowDate.getHours() * 60 + nowDate.getMinutes();
      const checkGap = nowDate.getTime() - lastReminderCheckRef.current;
      const previousMinute = checkGap <= 30000 ? lastReminderMinuteRef.current : minuteNumber;
      lastReminderMinuteRef.current = minuteNumber;
      lastReminderCheckRef.current = nowDate.getTime();
      const date = localDateKey(nowDate);
      const currentDay = { ...defaultDay(), ...(current.days[date] ?? {}) };
      const due = getReminders(current).filter((reminder) => {
        const [hours, minutes] = reminder.time.split(":").map(Number);
        const reminderMinute = hours * 60 + minutes;
        const inWindow = reminderMinute === minuteNumber || (previousMinute !== minuteNumber && reminderMinute === previousMinute && minute !== "00:00");
        return inWindow && !currentDay.fired.includes(`${date}-${reminder.id}`);
      });
      if (!due.length) return;
      const fired = due.map((reminder) => `${date}-${reminder.id}`);
      setState((previous) => {
        const previousDay = { ...defaultDay(), ...(previous.days[date] ?? {}) };
        return { ...previous, days: { ...previous.days, [date]: { ...previousDay, fired: [...new Set([...previousDay.fired, ...fired])] } } };
      });
      if (current.al.mute <= Date.now()) {
        const reminder = due[0];
        setActiveAlert({ title: reminder.title, body: reminder.body, tab: reminder.tab });
        playChime();
      }
    }, 12000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!state.al.snz || isNativeApp()) return;
    const delay = Math.max(0, state.al.snz - Date.now());
    const timer = window.setTimeout(() => {
      setState((current) => ({ ...current, al: { ...current.al, snz: null } }));
      setActiveAlert({ title: "Tu pausa sigue aquí", body: "Vuelve cuando tengas un momento para ti.", tab: "hoy" });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [state.al.snz]);

  useEffect(() => {
    if (!state.fast.on) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [state.fast.on]);

  useEffect(() => {
    if (state.al.mute <= Date.now()) return;
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, [state.al.mute]);

  useEffect(() => {
    if (!pedometerOn) return;
    const interval = window.setInterval(flushSensorSteps, 4000);
    return () => window.clearInterval(interval);
  }, [pedometerOn]);

  useEffect(() => {
    if (!isNativeApp() || !pedometerOn) return;
    let active = true;
    let syncing = false;
    const refresh = async (restoreService = false) => {
      if (!active || syncing || document.visibilityState === "hidden") return;
      syncing = true;
      try {
        if (restoreService && stepPlatform() === "android") await enableNativeSteps();
        const reading = await readNativeSteps();
        if (reading && active) {
          syncAutomaticSteps(reading.date, reading.steps);
          setStepStatus("");
        } else if (active) {
          setStepStatus("Revisa el permiso de actividad física y vuelve a activar el conteo.");
        }
      } catch {
        if (active) setStepStatus("No se pudo sincronizar el sensor. Abre la app para intentar de nuevo.");
      } finally { syncing = false; }
    };
    void refresh(true);
    const interval = window.setInterval(() => void refresh(), 6000);
    const onResume = () => { if (document.visibilityState === "visible") void refresh(true); };
    document.addEventListener("visibilitychange", onResume);
    return () => { active = false; window.clearInterval(interval); document.removeEventListener("visibilitychange", onResume); };
  }, [pedometerOn]);



  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      notify("¡Mi Ritual quedó instalada en tu pantalla de inicio!");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => () => {
    if (motionHandlerRef.current) window.removeEventListener("devicemotion", motionHandlerRef.current);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  function openCalendar() {
    void exportCalendar();
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand-lockup" href="#inicio" onClick={(event) => { event.preventDefault(); navigateTo("hoy"); }}>
          <BrandMark /><span>Mi Ritual<small>CUIDADO PERSONAL</small></span>
        </a>
        <div className="sidebar-divider" />
        <p className="sidebar-label">TU ESPACIO</p>
        <nav className="sidebar-nav" aria-label="Secciones principales">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            return <button key={item.id} className={`nav-item ${tab === item.id ? "nav-item-active" : ""}`} onClick={() => navigateTo(item.id)} aria-current={tab === item.id ? "page" : undefined}>
              <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{tab === item.id && <span className="nav-indicator" />}
            </button>;
          })}
        </nav>
        <div className="sidebar-spacer" />
        {!isNativeApp() && (
          <button className="sidebar-install-btn" onClick={() => setModal("install")}>
            <Download size={15} />
            <span>Descargar / Instalar App</span>
          </button>
        )}
        <div className="sidebar-note"><div><Sparkles size={17} /></div><p>Lo pequeño, hecho con cariño, también es progreso.</p></div>
        <button className="sidebar-profile" onClick={() => setModal("profile")}>
          <span className="profile-avatar">{state.prof.n ? state.prof.n.slice(0, 1).toUpperCase() : <UserRound size={17} />}</span>
          <span><strong>{state.prof.n || "Tu perfil"}</strong><small>{state.acc.u ? `@${state.acc.u}` : "Configura tu espacio"}</small></span>
          <UserRound size={16} className="profile-chevron" />
        </button>
        <div className="sidebar-footer">Tus datos se guardan localmente</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-context">
            <div className="mobile-brand"><BrandMark /><span>Mi Ritual</span></div>
            <div className="topbar-date"><span>HOY</span><strong>{dateLabel}</strong></div>
          </div>
          <div className="topbar-actions">
            {!isNativeApp() && (
              <button
                className="top-pill-action top-pill-install"
                onClick={() => setModal("install")}
                title="Descargar o instalar Mi Ritual en tu celular o computador"
                aria-label="Descargar o instalar aplicación"
              >
                <Download size={15} />
                <span>Descargar</span>
              </button>
            )}
            <button
              className={`top-pill-action ${state.al.nativeOn ? "notifications-on" : ""}`}
              onClick={() => setModal("alerts")}
              title="Configurar horarios y alarmas diarias"
              aria-label="Configurar horarios y alarmas"
            >
              <AlarmClock size={16} />
              <span>Alarmas</span>
              {state.al.nativeOn && <i aria-hidden="true" />}
            </button>
            <button
              className={`top-pill-action ${inMeetingMute ? "action-muted" : ""}`}
              onClick={toggleMute}
              title={inMeetingMute ? "Sonidos silenciados — clic para reactivar" : "Silenciar sonidos de la app por 1 hora"}
              aria-label={inMeetingMute ? "Reactivar sonidos de la app" : "Silenciar sonidos por 1 hora"}
              aria-pressed={inMeetingMute}
            >
              {inMeetingMute ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>{inMeetingMute ? `Silencio ${muteMinutesLeft}m` : "Silenciar 1h"}</span>
            </button>
            <button
              className="icon-button top-action theme-action"
              onClick={() => setState((current) => ({ ...current, theme: current.theme === "dark" ? "light" : "dark" }))}
              title={state.theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
              aria-label="Cambiar tema"
            >
              {state.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="top-profile-button" onClick={() => setModal("profile")}><span className="profile-avatar top-avatar">{state.prof.n ? state.prof.n.slice(0, 1).toUpperCase() : <UserRound size={16} />}</span><span>{state.prof.n || "Mi perfil"}</span><LockKeyhole size={14} /></button>
          </div>
        </header>

        <div className="page-content">
          {tab === "hoy" && <DashboardView state={state} day={day} score={dayScore} welcomeQuote={welcomeQuote} onScan={openInspector} onNavigate={navigateTo} onHabit={toggleHabit} onWater={addWater} onSteps={addSteps} onWorkout={startWorkout} onCalendar={openCalendar} onAlerts={() => setModal("alerts")} />}
          {tab === "ayuno" && <FastingView
            state={state}
            day={day}
            now={now}
            platePhoto={platePhoto}
            labelPhoto={labelPhoto}
            ingredientsPhoto={ingredientsPhoto}
            selectedPlate={selectedPlate}
            plateResult={plateResult}
            visionResults={visionResults}
            aiBusy={aiBusy}
            aiError={aiError}
            onProtocol={setFastProtocol}
            onCustomHours={(hours) => setState((current) => ({ ...current, fast: { ...current.fast, cust: hours } }))}
            onStartFast={startFast}
            onEndFast={endFast}
            onToggleRemaining={() => setState((current) => ({ ...current, fast: { ...current.fast, rem: !current.fast.rem } }))}
            onPhoto={requestPhoto}
            onTogglePlate={(id) => setSelectedPlate((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
            onEvaluatePlate={evaluatePlate}
            onAddPlate={addPlateToDay}
            pantry={getPantry(state)}
            selectedRecipes={selectedRecipes}
            marketIds={state.mkt}
            marketPlan={state.marketPlan ?? []}
            marketCustom={state.marketCustom ?? []}
            marketPrices={state.marketPrices ?? {}}
            onAddToPantry={addToPantry}
            onRemoveFromPantry={removeFromPantry}
            onAddBasics={addBasicsToPantry}
            onToggleRecipe={toggleRecipe}
            onPlanMarketItems={planMarketItems}
            onApplySuggestedPlan={applySuggestedPlan}
            onAddCustomMarketItem={addCustomMarketItem}
            onUpdateMarketPrice={updateMarketPrice}
            onAnalyze={(kind) => void analyzePhoto(kind)}
            onRegisterVision={registerVision}
            onOpenProfile={() => setModal("profile")}
            onToggleMarket={toggleMarketItem}
            onRemoveFromMarket={removeFromMarket}
            onClearMarket={clearMarket}
            onSendCheckedToPantry={sendCheckedToPantry}
            onCopyWhatsApp={(text) => copyText(text)}
            onShareWhatsApp={(text) => void shareWhatsAppText(text)}
            onOpenRecipe={setRecipeKey}
            onAddRecipeToDay={addRecipeToDay}
          />}
          {tab === "oficina" && <OfficeView state={state} day={day} pedometerOn={pedometerOn} stepPlatform={stepPlatform()} stepStatus={stepStatus} onTogglePedometer={() => void togglePedometer()} onSteps={addSteps} onWorkout={startWorkout} onExerciseModel={setExerciseModel} />}
          {tab === "cuidado" && <CareView state={state} day={day} onWater={addWater} onSleep={(hours) => updateDay((current) => ({ ...current, slp: hours }))} onHabit={toggleHabit} />}
          {tab === "progreso" && <ProgressView state={state} onWeight={saveWeight} onPhoto={requestPhoto} onRemovePhotos={removePhotos} />}
        </div>

        <footer className="main-footer">
          <span>Mi Ritual</span>
          {!isNativeApp() && (
            <button type="button" className="text-button" onClick={() => setModal("install")}>
              <Download size={13} /> Descargar / Instalar App
            </button>
          )}
          <span>Hecho para acompañarte, no para exigirte.</span>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Navegación móvil">
        {NAV_ITEMS.map((item) => {
          const Icon = item.Icon;
          return <button key={item.id} className={`mobile-nav-item ${tab === item.id ? "active" : ""}`} onClick={() => navigateTo(item.id)} aria-current={tab === item.id ? "page" : undefined}>
            <Icon size={19} strokeWidth={1.8} /><span>{item.id === "ayuno" ? "Comida" : item.id === "oficina" ? "Oficina" : item.id === "cuidado" ? "Cuidado" : item.label}</span>
          </button>;
        })}
      </nav>

      <input ref={fileInputRef} type="file" accept="image/*" className="visually-hidden" onChange={(event) => void handleFileChange(event)} />
      {modal === "profile" && <ProfileDialog state={state} onSave={saveProfile} onLogin={switchAccount} onClose={() => setModal(null)} />}
      {modal === "alerts" && <AlertsDialog state={state} isNative={isNativeApp()} isAndroid={Capacitor.getPlatform() === "android"} onSave={(values) => saveAlertSettings(values)} onToggleNative={() => void toggleNativeNotifications()} onExportCalendar={openCalendar} onOpenExactSettings={() => void openExactAlarmSettings().catch(() => notify("No se pudieron abrir los ajustes de alarmas."))} onClose={() => setModal(null)} />}
      {modal === "install" && (
        <InstallDialog
          canPromptInstall={Boolean(installPrompt)}
          isStandalone={isStandalone}
          onTriggerInstall={() => void triggerPwaInstall()}
          onDownloadBackup={downloadBackup}
          onImportBackup={importBackup}
          onCopyText={copyText}
          onClose={() => setModal(null)}
        />
      )}
      {recipeKey && (() => { const recipe = PANTRY_RECIPES.find((item) => item.key === recipeKey); return recipe ? <RecipeDialog recipe={recipe} pantry={getPantry(state)} onAdd={() => addRecipeToDay(recipe.key)} onClose={() => setRecipeKey(null)} /> : null; })()}
      {activeWorkout && (
        <WorkoutDialog
          workoutId={activeWorkout.id}
          initialStep={activeWorkout.initialStep}
          profileSex={state.prof.sex}
          exerciseModel={state.exerciseModel ?? "profile"}
          onExerciseModel={setExerciseModel}
          onStepChime={playChime}
          onComplete={completeWorkout}
          onClose={closeWorkout}
        />
      )}
      {activeAlert && <ReminderBanner title={activeAlert.title} body={activeAlert.body} onAction={openReminderAction} onSnooze={snoozeReminder} onClose={() => setActiveAlert(null)} />}
      {toast && <div className="toast-message" role="status" aria-live="polite"><span><Check size={15} /></span>{toast}</div>}
    </div>
  );
}