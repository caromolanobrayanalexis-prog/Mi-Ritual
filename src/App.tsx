import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Capacitor } from "@capacitor/core";
import {
  Activity,
  AlarmClock,
  Check,
  Heart,
  Leaf,
  LockKeyhole,
  Moon,
  Smartphone,
  Sparkles,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AlertsDialog,
  FoodLogDialog,
  InstallDialog,
  PermissionsDialog,
  ProfileDialog,
  ProgressSummaryDialog,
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
  computeDayScore,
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
  type BodyMeasure,
  type DayRecord,
  type ExerciseModelMode,
  type MarketTier,
  type MealLog,
  type SleepQuality,
  type TabId,
} from "./lib/ritual";
import {
  SKIN_AM_STEPS,
  SKIN_PM_STEPS,
  computeStreakAndHeatmap,
  estimateRecipeMacros,
  inferMealCategory,
} from "./lib/insights";
import { analyzeFoodImage, type VisionKind, type VisionResult } from "./lib/foodAi";
import {
  BASIC_IDS,
  CATALOG,
  PANTRY_RECIPES,
  SUGGESTED_MARKET_PLANS,
  formatCop,
  getItemPriceCop,
  getPantry,
  matchCatalogItem,
  type SuggestedPlanId,
} from "./lib/pantry";
import { StepDetector, type GaitState } from "./lib/stepDetector";
import { STEP_SETTING_KEY, disableNativeSteps, enableNativeSteps, readNativeSteps, stepPlatform } from "./lib/steps";
import {
  addNativeListeners,
  cancelNativeReminders,
  checkNotificationStatus,
  chooseNativePhoto,
  isNativeApp,
  openExactAlarmSettings,
  requestAndScheduleReminders,
  requestNotificationPermission,
  scheduleNativeSnooze,
  shareCalendarFile,
  sharePlainText,
  showSystemWebNotification,
  type DevicePermState,
} from "./lib/native";

type Modal = "profile" | "alerts" | "install" | "permissions" | "progress-summary" | "foodlog" | null;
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
  const [aiProgress, setAiProgress] = useState("");
  const [aiError, setAiError] = useState("");
  const [pedometerOn, setPedometerOn] = useState(() => isNativeApp() && localStorage.getItem(STEP_SETTING_KEY) === "1");
  const [gaitState, setGaitState] = useState<GaitState>("idle");
  const [gaitStreak, setGaitStreak] = useState(0);
  const [stepStatus, setStepStatus] = useState("");
  const [notifPerm, setNotifPerm] = useState<DevicePermState>("prompt");
  const [exactPerm, setExactPerm] = useState<DevicePermState>("unsupported");
  const [summaryIndices, setSummaryIndices] = useState<{ before: number; after: number }>({ before: 0, after: 0 });
  const welcomeQuote = OPENING_QUOTE;
  const [recipeKey, setRecipeKey] = useState<string | null>(null);
  const [selectedRecipes, setSelectedRecipes] = useState<string[]>([]);
  const [isStandalone, setIsStandalone] = useState(() =>
    isNativeApp() || (typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches),
  );
  const [activeWorkout, setActiveWorkout] = useState<WorkoutSession | null>(null);
  const [now, setNow] = useState(Date.now());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoTargetRef = useRef<PhotoTarget>("progress");
  const photoNoteRef = useRef<string>("");
  const stateRef = useRef(state);
  const toastTimerRef = useRef<number | undefined>(undefined);
  const syncSignatureRef = useRef("");
  const motionHandlerRef = useRef<((event: DeviceMotionEvent) => void) | null>(null);
  const stepDetectorRef = useRef<StepDetector | null>(null);
  const pendingStepsRef = useRef(0);
  const visionRequestRef = useRef(0);
  const initialMinute = new Date();
  const lastReminderMinuteRef = useRef(initialMinute.getHours() * 60 + initialMinute.getMinutes());
  const lastReminderCheckRef = useRef(Date.now());
  stateRef.current = state;

  const day = getCurrentDay(state);
  const dayScore = computeDayScore(state, day).total;
  const activeStreak = computeStreakAndHeatmap(state).streak;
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

  function currentClockLabel() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function addMealLog(meal: Omit<MealLog, "id" | "time">) {
    const entry: MealLog = {
      ...meal,
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      time: currentClockLabel(),
    };
    updateDay((current) => ({ ...current, meals: [...current.meals, entry] }));
    notify(`"${meal.n}" sumado (+${meal.k} kcal).`);
  }

  function deleteMealLog(index: number) {
    updateDay((current) => ({
      ...current,
      meals: current.meals.filter((_, i) => i !== index),
    }));
    notify("Registro eliminado de tu diario.");
  }

  function setDayMood(mood: 1 | 2 | 3 | 4 | 5) {
    updateDay((current) => ({ ...current, mood }));
    notify("Energía de hoy registrada.");
  }

  function setSleepQuality(slpQuality: SleepQuality) {
    updateDay((current) => ({ ...current, slpQuality, slpLogged: true }));
  }

  function setSleepSchedule(bedTime: string, wakeTime: string, slp: number) {
    updateDay((current) => ({ ...current, bedTime, wakeTime, slp, slpLogged: true }));
  }

  function toggleSkinStep(period: "am" | "pm", stepId: string) {
    updateDay((current) => {
      const defaults =
        period === "am"
          ? (current.h.includes(1) ? SKIN_AM_STEPS.map((s) => s.id) : [])
          : (current.h.includes(5) ? SKIN_PM_STEPS.map((s) => s.id) : []);
      const list = period === "am" ? (current.skinAm ?? defaults) : (current.skinPm ?? defaults);
      const next = list.includes(stepId) ? list.filter((id) => id !== stepId) : [...list, stepId];
      const habitIdx = period === "am" ? 1 : 5;
      const doneCore =
        period === "am"
          ? next.includes("am-clean") && next.includes("am-spf")
          : next.includes("pm-clean") && next.includes("pm-cream");
      const habits = doneCore
        ? Array.from(new Set([...current.h, habitIdx]))
        : current.h.filter((i) => i !== habitIdx);
      return period === "am"
        ? { ...current, skinAm: next, h: habits }
        : { ...current, skinPm: next, h: habits };
    });
  }

  function saveMeasure(entry: Omit<BodyMeasure, "id" | "ts">) {
    setState((current) => ({
      ...current,
      measures: [
        ...(current.measures ?? []),
        { ...entry, id: `bm-${Date.now()}`, ts: Date.now() },
      ].slice(-40),
    }));
    notify("Medidas corporales guardadas en tu progreso.");
  }

  function deleteMeasure(id: string) {
    setState((current) => ({
      ...current,
      measures: (current.measures ?? []).filter((item) => item.id !== id),
    }));
    notify("Registro de medidas eliminado.");
  }

  function addPlateToDay() {
    if (!plateResult) return;
    const remKcal = Math.max(0, plateResult.k - plateResult.p * 4);
    addMealLog({
      n: "Plato evaluado",
      k: plateResult.k,
      p: plateResult.p,
      c: Math.round((remKcal * 0.56) / 4),
      g: Math.round((remKcal * 0.44) / 9),
      cat: "almuerzo",
    });
    setPlateResult(null);
  }

  function addRecipeToDay(key: string) {
    const recipe = PANTRY_RECIPES.find((item) => item.key === key);
    if (!recipe) return;
    const macros = estimateRecipeMacros(recipe.k, recipe.p);
    addMealLog({
      n: recipe.t,
      k: recipe.k,
      p: macros.p,
      c: macros.c,
      g: macros.g,
      cat: inferMealCategory(recipe.c),
    });
  }

  async function analyzePhoto(kind: VisionKind) {
    const image = kind === "plate" ? platePhoto : labelPhoto;
    if (!image) return;
    const requestId = ++visionRequestRef.current;
    setAiBusy(true);
    setAiProgress(kind === "label" ? "Preparando lectura de etiqueta…" : "Analizando imagen…");
    setAiError("");
    try {
      const result = await analyzeFoodImage(kind, image, state.prof.allergies ?? "", {
        extraImage: ingredientsPhoto,
        selectedPlate,
        onProgress: (label) => {
          if (requestId === visionRequestRef.current) setAiProgress(label);
        },
      });
      if (requestId === visionRequestRef.current) {
        setVisionResults((current) => ({ ...current, [kind]: result }));
      }
    } catch (error) {
      if (requestId === visionRequestRef.current) {
        setAiError(error instanceof Error ? error.message : "No fue posible leer la foto.");
      }
    } finally {
      if (requestId === visionRequestRef.current) {
        setAiBusy(false);
        setAiProgress("");
      }
    }
  }

  function registerVision(result: VisionResult) {
    if (result.calories === null) return;
    addMealLog({
      n: result.name,
      k: result.calories,
      p: result.protein ?? undefined,
      c: result.carbs ?? undefined,
      g: result.fat ?? undefined,
      cat: result.kind === "label" ? "snack" : "almuerzo",
    });
    setVisionResults((current) => ({ ...current, [result.kind]: null }));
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

  function applySuggestedPlan(planId: SuggestedPlanId) {
    const plan = SUGGESTED_MARKET_PLANS.find((entry) => entry.id === planId) ?? SUGGESTED_MARKET_PLANS[0];
    const missing = plan.ids.filter((id) => !state.foods.includes(id));
    if (!missing.length) {
      notify("¡Ya tienes todos los alimentos de ese plan en tu despensa!");
      return;
    }
    const prices = state.marketPrices ?? {};
    const tier: MarketTier = state.marketTier ?? "economico";
    const total = missing.reduce((sum, id) => {
      const cat = CATALOG.find((item) => item.id === id);
      return sum + (cat ? getItemPriceCop(id, cat.cop, prices, tier) : 0);
    }, 0);
    setState((current) => {
      const map = new Map((current.marketPlan ?? []).map((entry) => [entry.id, entry]));
      missing.forEach((id) => {
        if (!map.has(id)) map.set(id, { id, source: plan.title });
      });
      return { ...current, marketPlan: Array.from(map.values()) };
    });
    notify(`${plan.title} listo: ${missing.length} productos (~${formatCop(total, true)}).`);
  }

  function setMarketTier(tier: MarketTier) {
    setState((current) => ({ ...current, marketTier: tier }));
    notify(tier === "economico" ? "Precios ajustados a Plaza / D1 / Ara." : "Precios ajustados a Supermercado.");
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

  async function refreshPermissions() {
    const status = await checkNotificationStatus();
    setNotifPerm(status.display);
    setExactPerm(status.exact);
    return status;
  }

  async function handleRequestNotifPermission() {
    const perm = await requestNotificationPermission();
    await refreshPermissions();
    if (perm === "granted") {
      if (isNativeApp()) {
        const res = await requestAndScheduleReminders(stateRef.current);
        if (res.status === "scheduled") {
          setState((current) => ({ ...current, al: { ...current.al, nativeOn: true } }));
          notify(`¡Permiso concedido! ${res.count} alarmas programadas.`);
          return;
        }
      }
      notify("¡Notificaciones activadas! Ya recibirás tus avisos.");
    } else if (perm === "denied") {
      notify("Permiso bloqueado. Actívalo en los ajustes de tu celular o navegador.");
    } else if (perm === "unsupported") {
      notify("Este navegador no soporta notificaciones del sistema; usa el calendario .ics.");
    }
  }

  async function handleEnableAllPermissions() {
    await handleRequestNotifPermission();
    if (!pedometerOn) {
      await togglePedometer();
    }
    setState((current) => ({ ...current, permissionsAsked: true }));
    setModal(null);
  }

  function dismissPermissionsModal() {
    setState((current) => ({ ...current, permissionsAsked: true }));
    setModal(null);
  }

  function triggerTestAlarm() {
    const title = "Prueba de alarma · Mi Ritual";
    const body = "Tus avisos con sonido y posponer +10 min están funcionando.";
    setActiveAlert({ title, body, tab: "hoy" });
    playChime();
    showSystemWebNotification(title, body);
    setModal(null);
  }

  function saveWeight(weight: number, date = localDateKey()) {
    if (!Number.isFinite(weight) || weight < 30 || weight > 300) {
      notify("Revisa que el peso esté entre 30 y 300 kg.");
      return;
    }
    const cleanWeight = Math.round(weight * 10) / 10;
    const prevSorted = [...state.weights].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
    const prevLast = prevSorted[prevSorted.length - 1]?.w;
    setState((current) => {
      const nextEntry = { id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, d: date, w: cleanWeight, ts: Date.now() };
      const weights = [...current.weights, nextEntry].slice(-80);
      const sorted = [...weights].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
      const newestWeight = sorted[sorted.length - 1]?.w ?? cleanWeight;
      const profile = { ...current.prof, w: newestWeight };
      const targets = estimateTargets(profile);
      return { ...current, prof: { ...profile, ...targets }, weights };
    });
    if (prevLast !== undefined && Math.abs(cleanWeight - prevLast) >= 0.05) {
      const diff = cleanWeight - prevLast;
      notify(diff < 0 ? `¡Bajaste ${Math.abs(diff).toFixed(1)} kg! Gráfica y metas actualizadas.` : `Registro guardado (+${diff.toFixed(1)} kg). Gráfica actualizada.`);
    } else {
      notify(`Peso ${cleanWeight.toFixed(1)} kg guardado en tu gráfica.`);
    }
  }

  function deleteWeight(index: number) {
    setState((current) => {
      const weights = current.weights.filter((_, i) => i !== index);
      const sorted = [...weights].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
      const latest = sorted[sorted.length - 1]?.w ?? current.prof.w;
      const profile = { ...current.prof, w: latest };
      const targets = estimateTargets(profile);
      return { ...current, prof: { ...profile, ...targets }, weights };
    });
    notify("Registro de peso eliminado.");
  }

  function deletePhoto(index: number) {
    setState((current) => ({
      ...current,
      photos: current.photos.filter((_, i) => i !== index),
    }));
    notify("Foto eliminada.");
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
      setAiProgress("");
      setPlatePhoto(image);
      setPlateResult(null);
      setVisionResults((current) => ({ ...current, plate: null }));
      setAiError("");
      return;
    }
    if (target === "label") {
      visionRequestRef.current += 1;
      setAiBusy(false);
      setAiProgress("");
      setLabelPhoto(image);
      setVisionResults((current) => ({ ...current, label: null }));
      setAiError("");
      return;
    }
    if (target === "ingredients") {
      visionRequestRef.current += 1;
      setAiBusy(false);
      setAiProgress("");
      setIngredientsPhoto(image);
      setVisionResults((current) => ({ ...current, label: null }));
      setAiError("");
      return;
    }
    const note = photoNoteRef.current;
    photoNoteRef.current = "";
    setState((current) => ({
      ...current,
      photos: [
        ...current.photos,
        {
          id: `ph-${Date.now()}`,
          d: localDateKey(),
          w: current.prof.w,
          img: image,
          note: note || undefined,
          ts: Date.now(),
        },
      ].slice(-12),
    }));
    notify("Foto agregada a tu avance (privada en este dispositivo).");
  }

  async function requestPhoto(target: PhotoTarget, note = "") {
    photoTargetRef.current = target;
    photoNoteRef.current = target === "progress" ? note : "";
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
      stepDetectorRef.current?.destroy();
      stepDetectorRef.current = null;
      setGaitState("idle");
      setGaitStreak(0);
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
        notify(stepPlatform() === "android" ? "Podómetro físico activo incluso con pantalla bloqueada." : "Core Motion sumará tus pasos reales automáticamente.");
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
          setStepStatus("Necesitas permitir el movimiento para usar el podómetro.");
          return;
        }
      } catch {
        setStepStatus("No se pudo activar el sensor de movimiento.");
        return;
      }
    }

    stepDetectorRef.current?.destroy();
    const detector = new StepDetector({
      onSteps: (count) => {
        pendingStepsRef.current += count;
      },
      onState: (nextState, streak) => {
        setGaitState(nextState);
        setGaitStreak(streak);
      },
    });
    stepDetectorRef.current = detector;

    const onMotion = (event: DeviceMotionEvent) => {
      detector.process(event);
    };
    motionHandlerRef.current = onMotion;
    window.addEventListener("devicemotion", onMotion);
    setPedometerOn(true);
    setStepStatus("");
    notify("Podómetro activo con filtro de caminata (exige 4 pasos rítmicos reales).");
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
        showSystemWebNotification(reminder.title, reminder.body);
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
    let active = true;
    void refreshPermissions().then((status) => {
      if (!active) return;
      if (!stateRef.current.permissionsAsked && (isNativeApp() || status.display === "prompt")) {
        // Mostrar solicitud de permisos amigable una vez al iniciar la app
        window.setTimeout(() => {
          if (active && !stateRef.current.permissionsAsked) {
            setModal((current) => current ?? "permissions");
          }
        }, 700);
      }
    });
    const onInstalled = () => setIsStandalone(true);
    const onFocus = () => { void refreshPermissions(); };
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => () => {
    if (motionHandlerRef.current) window.removeEventListener("devicemotion", motionHandlerRef.current);
    stepDetectorRef.current?.destroy();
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
            <Smartphone size={15} />
            <span>Poner en mi celular</span>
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
            <button
              className={`top-pill-action ${state.al.nativeOn || notifPerm === "granted" ? "notifications-on" : ""}`}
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
          {tab === "hoy" && (
            <DashboardView
              state={state}
              day={day}
              score={dayScore}
              streak={activeStreak}
              welcomeQuote={welcomeQuote}
              onScan={openInspector}
              onNavigate={navigateTo}
              onHabit={toggleHabit}
              onWater={addWater}
              onSteps={addSteps}
              onWorkout={startWorkout}
              onCalendar={openCalendar}
              onAlerts={() => setModal("alerts")}
              onOpenFoodLog={() => setModal("foodlog")}
              onDeleteMeal={deleteMealLog}
              onMood={setDayMood}
            />
          )}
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
            aiProgress={aiProgress}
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
            marketTier={state.marketTier ?? "economico"}
            onMarketTier={setMarketTier}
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
            onAiConfigSaved={(msg) => notify(msg)}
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
          {tab === "oficina" && (
            <OfficeView
              state={state}
              day={day}
              pedometerOn={pedometerOn}
              gaitState={gaitState}
              gaitStreak={gaitStreak}
              stepPlatform={stepPlatform()}
              stepStatus={stepStatus}
              onTogglePedometer={() => void togglePedometer()}
              onOpenPermissions={() => setModal("permissions")}
              onSteps={addSteps}
              onWorkout={startWorkout}
              onExerciseModel={setExerciseModel}
            />
          )}
          {tab === "cuidado" && (
            <CareView
              state={state}
              day={day}
              onWater={addWater}
              onSleep={(hours) => updateDay((current) => ({ ...current, slp: hours, slpLogged: true }))}
              onSleepQuality={setSleepQuality}
              onSleepSchedule={setSleepSchedule}
              onToggleSkinStep={toggleSkinStep}
            />
          )}
          {tab === "progreso" && (
            <ProgressView
              state={state}
              onWeight={saveWeight}
              onDeleteWeight={deleteWeight}
              onSaveMeasure={saveMeasure}
              onDeleteMeasure={deleteMeasure}
              onPhoto={requestPhoto}
              onDeletePhoto={deletePhoto}
              onRemovePhotos={removePhotos}
              onOpenSummary={(before, after) => {
                setSummaryIndices({ before, after });
                setModal("progress-summary");
              }}
              onNavigate={navigateTo}
            />
          )}
        </div>

        <footer className="main-footer">
          <span>Mi Ritual</span>
          {!isNativeApp() && (
            <button type="button" className="text-button mobile-only-guide-btn" onClick={() => setModal("install")}>
              <Smartphone size={13} /> Poner en mi celular
            </button>
          )}
          <span>Hecho para acompañarte, no para exigirte.</span>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Navegación móvil">
        {NAV_ITEMS.map((item) => {
          const Icon = item.Icon;
          const shortLabel =
            item.id === "ayuno" ? "Comida"
              : item.id === "oficina" ? "Oficina"
                : item.id === "cuidado" ? "Cuidado"
                  : item.label;
          return (
            <button key={item.id} className={`mobile-nav-item ${tab === item.id ? "active" : ""}`} onClick={() => navigateTo(item.id)} aria-current={tab === item.id ? "page" : undefined}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <input ref={fileInputRef} type="file" accept="image/*" className="visually-hidden" onChange={(event) => void handleFileChange(event)} />
      {modal === "profile" && <ProfileDialog state={state} onSave={saveProfile} onLogin={switchAccount} onClose={() => setModal(null)} />}
      {modal === "alerts" && (
        <AlertsDialog
          state={state}
          isNative={isNativeApp()}
          isAndroid={Capacitor.getPlatform() === "android"}
          notifPerm={notifPerm}
          exactPerm={exactPerm}
          onSave={(values) => saveAlertSettings(values)}
          onToggleNative={() => void toggleNativeNotifications()}
          onRequestNotifPerm={() => void handleRequestNotifPermission()}
          onTestAlert={triggerTestAlarm}
          onExportCalendar={openCalendar}
          onOpenExactSettings={() => void openExactAlarmSettings().catch(() => notify("No se pudieron abrir los ajustes de alarmas."))}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "install" && <InstallDialog isStandalone={isStandalone} onClose={() => setModal(null)} />}
      {modal === "foodlog" && <FoodLogDialog onAddMeal={addMealLog} onClose={() => setModal(null)} />}
      {modal === "permissions" && (
        <PermissionsDialog
          isNative={isNativeApp()}
          isAndroid={Capacitor.getPlatform() === "android"}
          notifPerm={notifPerm}
          exactPerm={exactPerm}
          pedometerOn={pedometerOn}
          onRequestNotif={() => void handleRequestNotifPermission()}
          onOpenExactSettings={() => void openExactAlarmSettings().catch(() => notify("No se pudieron abrir los ajustes de alarmas."))}
          onEnableSteps={() => void togglePedometer()}
          onEnableAll={() => void handleEnableAllPermissions()}
          onDismiss={dismissPermissionsModal}
        />
      )}
      {modal === "progress-summary" && (
        <ProgressSummaryDialog
          state={state}
          initialBeforeIdx={summaryIndices.before}
          initialAfterIdx={summaryIndices.after}
          onAddPhoto={() => void requestPhoto("progress")}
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