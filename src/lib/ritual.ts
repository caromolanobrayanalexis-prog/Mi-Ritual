export type TabId = "hoy" | "ayuno" | "oficina" | "cuidado" | "progreso";

export type Profile = {
  n: string;
  age: number;
  sex: "F" | "M";
  w: number;
  gw: number;
  h: number;
  kcal: number;
  wGoal: number;
  sGoal: number;
  allergies: string;
};

export type MealCategory = "desayuno" | "almuerzo" | "cena" | "snack" | "bebida";
export type SleepQuality = "profundo" | "normal" | "ligero" | "malo";

export type MealLog = {
  id?: string;
  n: string;
  k: number;
  p?: number;
  c?: number;
  g?: number;
  cat?: MealCategory;
  time?: string;
};

export type BodyMeasure = {
  id: string;
  d: string;
  waist?: number;
  hip?: number;
  chest?: number;
  arm?: number;
  ts?: number;
};

export type DayRecord = {
  w: number;
  s: number;
  manualSteps?: number;
  autoSteps?: number;
  m: number;
  h: number[];
  meals: MealLog[];
  slp: number;
  slpLogged?: boolean;
  slpQuality?: SleepQuality;
  bedTime?: string;
  wakeTime?: string;
  skinAm?: string[];
  skinPm?: string[];
  mood?: 1 | 2 | 3 | 4 | 5;
  fired: string[];
};

export type WeightEntry = { id?: string; d: string; w: number; ts?: number };
export type ProgressPhoto = { id?: string; d: string; w: number; img: string; note?: string; ts?: number };
export type ExerciseModelMode = "profile" | "F" | "M" | "mixed";
export type MarketTier = "economico" | "supermercado";

export type AppState = {
  ok: boolean;
  theme: "light" | "dark";
  exerciseModel?: ExerciseModelMode;
  marketTier?: MarketTier;
  permissionsAsked?: boolean;
  acc: { u: string; pin: boolean };
  prof: Profile;
  ofi: { s: string; e: string };
  al: {
    wMin: number;
    oMin: number;
    bf: string;
    lead: number;
    sf: string;
    sn: string;
    mute: number;
    snz: number | null;
    nativeOn: boolean;
    lw: number;
    lo: number;
  };
  foods: string[];
  customFoods: { id: string; n: string; a: string; q: string }[];
  mkt: string[];
  marketPlan?: { id: string; source?: string }[];
  marketCustom?: { id: string; n: string; a: string; q: string; cop: number }[];
  marketPrices?: Record<string, number>;
  fast: {
    p: string;
    cust: number;
    rem: boolean;
    on: boolean;
    t0: number;
    hist: { d: string; h: string; f: string }[];
  };
  weights: WeightEntry[];
  measures?: BodyMeasure[];
  photos: ProgressPhoto[];
  days: Record<string, DayRecord>;
};

export type AccountRecord = {
  u: string;
  n: string;
  ph?: string;
  st: AppState;
};

export type Food = { id: string; n: string; a: string; q: string };
export type Recipe = {
  c: string;
  t: string;
  k: number;
  p: string;
  r: string[];
  time: number;
  servings: number;
  ingredients: string[];
  steps: string[];
  tip: string;
};
export type Reminder = {
  id: string;
  time: string;
  title: string;
  body: string;
  tab: TabId;
};

export const STORAGE_KEY = "mr_st_v1";
export const ACCOUNTS_KEY = "mr_users_v1";

export const PROTOCOLS = [
  { id: "12:12", f: 12, e: 12 },
  { id: "14:10", f: 14, e: 10 },
  { id: "15:9", f: 15, e: 9 },
  { id: "16:8", f: 16, e: 8 },
  { id: "18:6", f: 18, e: 6 },
];

export const STAGES = [
  [0, 4, "Digestión", "Tu cuerpo procesa la última comida"],
  [4, 8, "Ritmo estable", "Hidrátate y sigue escuchando tus señales"],
  [8, 12, "Uso de glucógeno", "La energía disponible varía entre personas"],
  [12, 14, "Transición energética", "Las respuestas metabólicas son individuales"],
  [14, 16, "Adaptación", "No hay una hora exacta para cada proceso"],
  [16, 48, "Escucha tu cuerpo", "Detén el ayuno si no te sientes bien"],
] as const;

export const FOODS: Food[] = [
  { id: "huevos", n: "Huevos", a: "Proteínas", q: "1 cubeta" },
  { id: "pollo", n: "Pechuga de pollo", a: "Proteínas", q: "1 kg" },
  { id: "yogur", n: "Yogur griego", a: "Proteínas", q: "1 pote" },
  { id: "atun", n: "Atún o pescado", a: "Proteínas", q: "3 porciones" },
  { id: "aguacate", n: "Aguacate", a: "Frutas y verduras", q: "3 unidades" },
  { id: "ensalada", n: "Espinaca, tomate y pepino", a: "Frutas y verduras", q: "Mix para 5 días" },
  { id: "manzana", n: "Manzanas y frutos rojos", a: "Frutas y verduras", q: "5 porciones" },
  { id: "avena", n: "Avena en hojuelas", a: "Despensa", q: "500 g" },
  { id: "arroz", n: "Arroz, quinoa o papa", a: "Despensa", q: "1 paquete" },
  { id: "nueces", n: "Almendras y aceite de oliva", a: "Grasas saludables", q: "200 g" },
];

export const RECIPES: Recipe[] = [
  {
    c: "Primera comida", t: "Huevos con espinaca y aguacate", k: 380, p: "24 g", r: ["huevos", "aguacate"], time: 12, servings: 1,
    ingredients: ["2 huevos", "1 taza de espinaca fresca", "1/2 aguacate", "1 cucharadita de aceite de oliva", "Pimienta y sal al gusto"],
    steps: ["Lava y seca la espinaca. Corta el aguacate en láminas.", "Calienta el aceite a fuego medio y saltea la espinaca por 1 minuto.", "Bate los huevos, agrégalos a la sartén y revuelve a fuego bajo hasta que estén cocidos.", "Sirve con el aguacate al lado y termina con pimienta."],
    tip: "Si prefieres, acompaña con una rebanada de pan integral.",
  },
  {
    c: "Primera comida", t: "Yogur griego, avena y frutos rojos", k: 340, p: "21 g", r: ["yogur", "avena"], time: 5, servings: 1,
    ingredients: ["3/4 de taza de yogur griego natural", "1/3 de taza de avena en hojuelas", "1/2 taza de frutos rojos", "1 cucharada de nueces o semillas", "Canela al gusto"],
    steps: ["Pon el yogur en un bol y mezcla con la avena.", "Lava los frutos rojos y acomódalos sobre el yogur.", "Termina con nueces y canela. Si te gusta la avena más suave, déjala reposar 10 minutos."],
    tip: "Revisa que el yogur sea natural si prefieres controlar el azúcar añadido.",
  },
  {
    c: "Almuerzo", t: "Pollo a la plancha, ensalada y arroz", k: 510, p: "38 g", r: ["pollo", "ensalada"], time: 25, servings: 1,
    ingredients: ["120 g de pechuga de pollo", "1/2 taza de arroz cocido", "1 taza de espinaca o lechuga", "1 tomate pequeño", "1/2 pepino", "1 cucharadita de aceite de oliva y limón"],
    steps: ["Cocina el arroz siguiendo las indicaciones del paquete.", "Sazona el pollo al gusto y cocínalo en una sartén a fuego medio hasta que esté completamente cocido.", "Lava y corta los vegetales. Mezcla la ensalada con aceite de oliva y limón.", "Sirve el pollo con arroz y una porción generosa de ensalada."],
    tip: "Cambia el arroz por papa o quinoa según lo que tengas en casa.",
  },
  {
    c: "Cena", t: "Ensalada tibia de atún y aguacate", k: 370, p: "32 g", r: ["atun", "ensalada"], time: 12, servings: 1,
    ingredients: ["1 lata de atún en agua, escurrida", "1/2 aguacate", "2 tazas de hojas verdes", "1 tomate", "1/2 pepino", "Limón y aceite de oliva al gusto"],
    steps: ["Lava bien las hojas verdes, el tomate y el pepino.", "Escurre el atún y caliéntalo brevemente en una sartén si lo prefieres tibio.", "Arma una base de hojas y vegetales, agrega el atún y el aguacate en trozos.", "Aliña con limón y un poco de aceite de oliva. Sirve enseguida."],
    tip: "Puedes cambiar el atún por pescado cocido o garbanzos si buscas variedad.",
  },
  {
    c: "Entre horas", t: "Manzana verde y almendras", k: 185, p: "5 g", r: ["manzana", "nueces"], time: 3, servings: 1,
    ingredients: ["1 manzana mediana", "10 almendras naturales", "Canela opcional"],
    steps: ["Lava la manzana y córtala en gajos si te resulta más cómodo.", "Pon las almendras en un recipiente pequeño.", "Agrega canela a la manzana si te gusta. Disfruta la pausa sin prisa."],
    tip: "Si tienes alergia a los frutos secos, omite las almendras y elige otra opción segura para ti.",
  },
];

export const PLATE_PARTS = [
  { id: "pr", n: "Proteína magra", k: 210, p: 28 },
  { id: "vg", n: "Verduras, medio plato", k: 65, p: 3 },
  { id: "cb", n: "Harina o cereal", k: 170, p: 4 },
  { id: "gr", n: "Grasa saludable", k: 120, p: 2 },
  { id: "ex", n: "Fritura, extra o bebida dulce", k: 280, p: 2, ex: true },
];

export const HABITS = [
  "Agua al despertar",
  "Skincare de mañana + protector solar",
  "Pausa activa de la mañana",
  "Descanso visual 20-20-20",
  "Cena con tiempo antes del ayuno",
  "Skincare de noche + pausa de pantallas",
];

export const WORKOUTS = [
  {
    id: "reset",
    title: "Pausa activa de oficina",
    duration: 5,
    description: "Cinco minutos para soltar hombros, muñecas y espalda.",
    steps: [
      { key: "wrist", title: "Muñecas y manos", seconds: 60, cue: "Extiende un brazo al frente con la palma abierta y lleva los dedos hacia atrás con suavidad.", easy: "Haz círculos lentos con las muñecas.", thumbPos: "50% 24%" },
      { key: "chest", title: "Apertura de pecho", seconds: 60, cue: "Entrelaza las manos detrás de la espalda, baja los hombros y abre el pecho.", easy: "Apoya los brazos en el marco de una puerta.", thumbPos: "50% 20%" },
      { key: "neck", title: "Cuello y hombros", seconds: 60, cue: "Acerca la oreja al hombro suavemente, manteniendo ambos hombros bajos y relajados.", easy: "Haz giros pequeños mirando al frente.", thumbPos: "50% 18%" },
      { key: "calves", title: "Talones y mirada", seconds: 120, cue: "Apoya las manos en una silla, eleva ambos talones y mira un punto lejano por 20 segundos.", easy: "En tu silla, mueve los tobillos y descansa la vista.", thumbPos: "50% 26%" },
    ],
  },
  {
    id: "move",
    title: "Movimiento sin impacto",
    duration: 3,
    description: "Una secuencia corta para activar el cuerpo sin salir del espacio.",
    steps: [
      { key: "march", title: "Marcha suave", seconds: 60, cue: "Marcha en el lugar elevando una rodilla a la vez, con braceo suave y espalda alta.", easy: "Alterna el apoyo de los pies sin elevar las rodillas.", thumbPos: "50% 22%" },
      { key: "squat", title: "Sentadilla a silla", seconds: 60, cue: "Lleva la cadera atrás hasta rozar la silla, espalda recta y brazos al frente para equilibrar.", easy: "Haz una flexión pequeña de rodillas.", thumbPos: "50% 34%" },
      { key: "pushup", title: "Flexión en escritorio", seconds: 60, cue: "Apoya las manos en un escritorio firme, cuerpo en línea recta y flexiona suave los codos.", easy: "Empuja suavemente la pared.", thumbPos: "50% 34%" },
    ],
  },
] as const;

export function resolveExercisePhoto(
  stepKey: string,
  stepIndex: number,
  mode: ExerciseModelMode | undefined,
  profileSex: "F" | "M",
): { src: string; gender: "F" | "M"; label: string } {
  const effectiveMode = mode ?? "profile";
  let gender: "F" | "M";
  if (effectiveMode === "F" || effectiveMode === "M") {
    gender = effectiveMode;
  } else if (effectiveMode === "mixed") {
    gender = stepIndex % 2 === 0 ? profileSex : profileSex === "F" ? "M" : "F";
  } else {
    gender = profileSex;
  }
  return {
    src: `/images/exercises/${stepKey}-${gender === "M" ? "m" : "f"}.jpg`,
    gender,
    label: gender === "M" ? "Guía hombre" : "Guía mujer",
  };
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function defaultDay(): DayRecord {
  return { w: 0, s: 0, manualSteps: 0, autoSteps: 0, m: 0, h: [], meals: [], slp: 7.5, fired: [] };
}

export function normalizeDay(saved?: DayRecord): DayRecord {
  const manualSteps = saved?.manualSteps ?? saved?.s ?? 0;
  const autoSteps = saved?.autoSteps ?? 0;
  return { ...defaultDay(), ...saved, manualSteps, autoSteps, s: manualSteps + autoSteps };
}

export function createDefaultState(): AppState {
  return {
    ok: true,
    theme: "light",
    exerciseModel: "profile",
    marketTier: "economico",
    permissionsAsked: false,
    acc: { u: "", pin: false },
    prof: { n: "", age: 32, sex: "F", w: 74, gw: 66, h: 165, kcal: 1600, wGoal: 10, sGoal: 8000, allergies: "" },
    ofi: { s: "08:30", e: "17:30" },
    al: { wMin: 60, oMin: 90, bf: "11:30", lead: 30, sf: "19:30", sn: "15:30", mute: 0, snz: null, nativeOn: false, lw: Date.now(), lo: Date.now() },
    // La despensa empieza vacía: las ideas de comida solo nacen de lo que la persona registra.
    foods: [],
    customFoods: [],
    mkt: [],
    marketPlan: [],
    marketCustom: [],
    marketPrices: {},
    fast: { p: "16:8", cust: 15, rem: false, on: false, t0: 0, hist: [] },
    weights: [],
    measures: [],
    photos: [],
    days: {},
  };
}

export function loadState(): AppState {
  const base = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return normalizeState(saved);
  } catch {
    return base;
  }
}

export function normalizeState(saved: Partial<AppState>): AppState {
  const base = createDefaultState();
  return {
    ...base,
    ...saved,
    acc: { ...base.acc, ...saved.acc },
    prof: { ...base.prof, ...saved.prof },
    ofi: { ...base.ofi, ...saved.ofi },
    al: { ...base.al, ...saved.al },
    fast: { ...base.fast, ...saved.fast },
    foods: saved.foods ?? base.foods,
    customFoods: saved.customFoods ?? base.customFoods,
    mkt: saved.mkt ?? base.mkt,
    marketPlan: saved.marketPlan ?? base.marketPlan,
    marketCustom: saved.marketCustom ?? base.marketCustom,
    marketPrices: saved.marketPrices ?? base.marketPrices,
    weights: saved.weights ?? base.weights,
    measures: saved.measures ?? base.measures,
    photos: saved.photos ?? base.photos,
    days: saved.days ?? base.days,
  };
}

export function loadAccounts(): Record<string, AccountRecord> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}") as Record<string, AccountRecord>;
  } catch {
    return {};
  }
}

export function saveAccounts(accounts: Record<string, AccountRecord>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getCurrentDay(state: AppState): DayRecord {
  return normalizeDay(state.days[localDateKey()]);
}

export function estimateTargets(profile: Profile): Pick<Profile, "kcal" | "wGoal"> {
  const bmr = profile.sex === "M"
    ? 10 * profile.w + 6.25 * profile.h - 5 * profile.age + 5
    : 10 * profile.w + 6.25 * profile.h - 5 * profile.age - 161;
  const kcal = Math.max(1200, Math.round((bmr * 1.38 - 350) / 50) * 50);
  const wGoal = Math.max(6, Math.round((profile.w * 35) / 250));
  return { kcal, wGoal };
}

export function getSleepScoreRatio(hours: number): number {
  if (hours >= 7 && hours <= 9) return 1;
  if (hours >= 6.5 && hours < 7) return 0.85;
  if (hours > 9 && hours <= 10) return 0.85;
  if (hours >= 6 && hours < 6.5) return 0.7;
  if (hours >= 5 && hours < 6) return 0.45;
  if (hours > 10) return 0.65;
  return 0.25;
}

export function computeDayScore(state: AppState, day: DayRecord) {
  const habitsPts = Math.round((Math.min(day.h.length, HABITS.length) / HABITS.length) * 35);
  const waterPts = Math.round(Math.min(1, day.w / Math.max(1, state.prof.wGoal)) * 25);
  const movePts = Math.round(Math.min(1, (day.s + day.m * 180) / Math.max(1, state.prof.sGoal)) * 20);
  const sleepPts = day.slpLogged ? Math.round(getSleepScoreRatio(day.slp) * 20) : 0;
  return {
    total: Math.min(100, habitsPts + waterPts + movePts + sleepPts),
    habitsPts,
    waterPts,
    movePts,
    sleepPts,
  };
}

export function getSleepFeedback(hours: number) {
  if (hours < 5.5) {
    return {
      tone: "low" as const,
      badge: "Descanso muy corto",
      energy: "Energía baja (~35%)",
      impact: "Dormir tan poco suele aumentar el cansancio, la irritabilidad y los antojos de dulce durante el día.",
      tip: "Hoy sé amable contigo: considera un ayuno más corto (12:12 o 14:10), toma 1–2 vasos extra de agua y prioriza acostarte más temprano.",
      extraWater: 2,
    };
  }
  if (hours < 7) {
    return {
      tone: "mid" as const,
      badge: "Descanso ligero",
      energy: "Energía moderada (~68%)",
      impact: "Te alcanza para avanzar, aunque en la tarde podrías sentir bajón de foco o más hambre.",
      tip: "Haz una pausa activa corta después de almorzar y elige una comida con buena proteína para sostener la energía.",
      extraWater: 1,
    };
  }
  if (hours <= 9) {
    return {
      tone: "great" as const,
      badge: "Descanso óptimo",
      energy: "Energía alta (~95%)",
      impact: "Buen rango para recuperación muscular, claridad mental, piel luminosa y mejor tolerancia al ayuno.",
      tip: "Aprovecha esta base para cumplir tu meta de pasos y mantener una hora similar esta noche.",
      extraWater: 0,
    };
  }
  return {
    tone: "mid" as const,
    badge: "Descanso prolongado",
    energy: "Ritmo pausado (~80%)",
    impact: "Si venías acumulando cansancio, tu cuerpo lo necesitaba. Si te sientes pesada o pesado, muévete suave.",
    tip: "Empieza con un vaso de agua, luz natural de mañana y 5 minutos de estiramiento.",
    extraWater: 0,
  };
}

export function getWaterFeedback(glasses: number, goal: number) {
  const safeGoal = Math.max(1, goal);
  const ratio = glasses / safeGoal;
  const ml = glasses * 250;
  const goalMl = safeGoal * 250;
  const remaining = Math.max(0, safeGoal - glasses);

  if (glasses <= 0) {
    return {
      tone: "low" as const,
      badge: "Sin registros aún",
      ml,
      goalMl,
      remaining,
      impact: "Un primer vaso activa la digestión, despeja la mente y ayuda a diferenciar sed de hambre.",
      tip: `Empieza por tu primer vaso (250 ml). Meta del día: ${(goalMl / 1000).toFixed(2)} L.`,
    };
  }
  if (ratio < 0.4) {
    return {
      tone: "low" as const,
      badge: "Arrancando hidratación",
      ml,
      goalMl,
      remaining,
      impact: "Hidratación baja todavía: en oficina suele sentirse como dolor de cabeza leve o fatiga visual.",
      tip: `Te faltan ${remaining} ${remaining === 1 ? "vaso" : "vasos"} (${((remaining * 250) / 1000).toFixed(2)} L). Deja una botella visible junto al computador.`,
    };
  }
  if (ratio < 0.75) {
    return {
      tone: "mid" as const,
      badge: "Buen ritmo",
      ml,
      goalMl,
      remaining,
      impact: "Ya notas mejor foco mental, menos antojos durante el ayuno y apoyo digestivo constante.",
      tip: `Vas muy bien. Te faltan ${remaining} ${remaining === 1 ? "vaso" : "vasos"} para completar tu meta.`,
    };
  }
  if (ratio < 1) {
    return {
      tone: "mid" as const,
      badge: "¡A un paso de la meta!",
      ml,
      goalMl,
      remaining,
      impact: "Nivel sólido para tu piel, circulación y energía sostenida en la tarde.",
      tip: `Solo ${remaining} ${remaining === 1 ? "vaso" : "vasos"} más y cierras tu hidratación al 100%.`,
    };
  }
  return {
    tone: "great" as const,
    badge: "¡Meta cumplida!",
    ml,
    goalMl,
    remaining: 0,
    impact: "Hidratación completa: favorece elasticidad de la piel, concentración, digestión y recuperación.",
    tip: "Excelente constancia hoy. Sigue escuchando tu sed si hace calor o caminas bastante.",
  };
}

export function getRecentDays(state: AppState, count = 7) {
  const result: { key: string; label: string; isToday: boolean; record: DayRecord }[] = [];
  const today = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = localDateKey(date);
    const shortDay = new Intl.DateTimeFormat("es-CO", { weekday: "short" }).format(date).replace(".", "").slice(0, 3);
    result.push({
      key,
      label: offset === 0 ? "Hoy" : shortDay,
      isToday: offset === 0,
      record: normalizeDay(state.days[key]),
    });
  }
  return result;
}

export function getProtocol(fast: AppState["fast"]) {
  if (fast.p === "cust") return { id: `${fast.cust}:${24 - fast.cust}`, f: fast.cust, e: 24 - fast.cust };
  return PROTOCOLS.find((item) => item.id === fast.p) ?? PROTOCOLS[3];
}

export function minutesFromTime(value: string): number {
  const [hours = "0", minutes = "0"] = (value || "08:00").split(":");
  return Number(hours) * 60 + Number(minutes);
}

export function timeFromMinutes(value: number): string {
  const minuteOfDay = ((value % 1440) + 1440) % 1440;
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function getStage(hours: number) {
  return STAGES.find((stage) => hours >= stage[0] && hours < stage[1]) ?? STAGES[0];
}

export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function getReminders(state: AppState): Reminder[] {
  const reminders: Reminder[] = [
    {
      id: "prepare",
      time: timeFromMinutes(minutesFromTime(state.al.bf) - state.al.lead),
      title: "Prepara tu primera comida",
      body: "Una pausa para elegir algo que te siente bien.",
      tab: "ayuno",
    },
    { id: "break", time: state.al.bf, title: "Tu ventana de comida", body: "Hidrátate y come con calma.", tab: "ayuno" },
    { id: "snack", time: state.al.sn, title: "Pausa para recargar", body: "Toma un snack o estira un momento.", tab: "oficina" },
    {
      id: "dinner",
      time: timeFromMinutes(minutesFromTime(state.al.sf) - 60),
      title: "Hora de cenar",
      body: "Una cena tranquila antes de cerrar tu ventana.",
      tab: "ayuno",
    },
    { id: "fast", time: state.al.sf, title: "Cierra tu ventana", body: "Si te sienta bien, comienza el ayuno elegido.", tab: "ayuno" },
  ];

  const start = minutesFromTime(state.ofi.s) + state.al.oMin;
  const end = minutesFromTime(state.ofi.e);
  for (let minute = start, index = 0; minute < end && index < 5; minute += state.al.oMin, index += 1) {
    reminders.push({
      id: `office-${index}`,
      time: timeFromMinutes(minute),
      title: "Pausa activa",
      body: "Cinco minutos para moverte y descansar la vista.",
      tab: "oficina",
    });
  }

  return reminders.sort((left, right) => minutesFromTime(left.time) - minutesFromTime(right.time));
}

function escapeIcs(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function makeCalendarFile(state: AppState): string {
  const date = localDateKey().replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const events = getReminders(state).map((reminder) => {
    const start = `${date}T${reminder.time.replace(":", "")}00`;
    return [
      "BEGIN:VEVENT",
      `UID:${reminder.id}-${date}@miritual.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      "DURATION:PT5M",
      "RRULE:FREQ=DAILY",
      `SUMMARY:${escapeIcs(reminder.title)}`,
      "BEGIN:VALARM",
      "TRIGGER:PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcs(reminder.title)}`,
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mi Ritual//Cuidado personal//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Mi Ritual",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}