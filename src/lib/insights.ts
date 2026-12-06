import {
  computeDayScore,
  getRecentDays,
  localDateKey,
  normalizeDay,
  type AppState,
  type DayRecord,
  type MealCategory,
  type SleepQuality,
} from "./ritual";

export const SKIN_AM_STEPS = [
  { id: "am-clean", label: "Limpiador facial suave", detail: "Retira grasa nocturna sin resecar" },
  { id: "am-serum", label: "Tónico o sérum (Vitamina C / Niacinamida)", detail: "Opcional · aporta luminosidad" },
  { id: "am-moist", label: "Crema hidratante ligera", detail: "Sella la humedad de la barrera" },
  { id: "am-spf", label: "Protector solar SPF 50", detail: "El paso más importante, incluso en oficina" },
] as const;

export const SKIN_PM_STEPS = [
  { id: "pm-clean", label: "Limpieza profunda / desmaquillar", detail: "Retira protector solar y polución" },
  { id: "pm-treat", label: "Sérum o tratamiento nocturno", detail: "Opcional · según tu tipo de piel" },
  { id: "pm-cream", label: "Crema reparadora o contorno", detail: "Apoya la regeneración mientras duermes" },
  { id: "pm-screen", label: "Bajar brillo / soltar pantallas 30 min antes", detail: "Mejora la melatonina y evita ojeras" },
] as const;

export const SLEEP_QUALITIES: {
  id: SleepQuality;
  label: string;
  factor: number;
  summary: string;
}[] = [
  { id: "profundo", label: "Profundo", factor: 1.0, summary: "Sueño continuo y reparador" },
  { id: "normal", label: "Normal", factor: 0.88, summary: "Descanso estable" },
  { id: "ligero", label: "Entrecortado", factor: 0.72, summary: "Te despertaste varias veces" },
  { id: "malo", label: "Cansado/a", factor: 0.55, summary: "Poca recuperación nocturna" },
];

export const MOOD_OPTIONS: { value: 1 | 2 | 3 | 4 | 5; label: string; short: string }[] = [
  { value: 1, label: "Agotado/a", short: "Baja" },
  { value: 2, label: "Con sueño", short: "Regular" },
  { value: 3, label: "Estable", short: "Normal" },
  { value: 4, label: "Con energía", short: "Buena" },
  { value: 5, label: "Al 100%", short: "Alta" },
];

export type QuickFoodItem = {
  id: string;
  n: string;
  portion: string;
  k: number;
  p: number;
  c: number;
  g: number;
  cat: MealCategory;
};

/** Base rápida de alimentos y bebidas cotidianas (estilo MyFitnessPal, enfoque Colombia). */
export const QUICK_FOODS_CO: QuickFoodItem[] = [
  { id: "qf-huevos2", n: "Huevos revueltos o pericos", portion: "2 unidades", k: 185, p: 13, c: 2, g: 14, cat: "desayuno" },
  { id: "qf-huevococ", n: "Huevo cocido / tibio", portion: "1 unidad", k: 75, p: 6, c: 1, g: 5, cat: "desayuno" },
  { id: "qf-arepaq", n: "Arepa con queso campesino", portion: "1 mediana", k: 270, p: 11, c: 34, g: 10, cat: "desayuno" },
  { id: "qf-arepa", n: "Arepa de maíz asada (sin relleno)", portion: "1 delgada", k: 145, p: 3, c: 29, g: 2, cat: "desayuno" },
  { id: "qf-calentado", n: "Calentado con huevo (porción moderada)", portion: "1 plato mediano", k: 420, p: 18, c: 54, g: 14, cat: "desayuno" },
  { id: "qf-panint", n: "Pan integral tajado", portion: "2 tajadas", k: 160, p: 6, c: 28, g: 3, cat: "desayuno" },
  { id: "qf-avena", n: "Avena en hojuelas con leche", portion: "1 taza", k: 260, p: 12, c: 40, g: 6, cat: "desayuno" },
  { id: "qf-yogur", n: "Yogur griego natural sin azúcar", portion: "150 g (1 vaso)", k: 120, p: 14, c: 6, g: 4, cat: "desayuno" },
  { id: "qf-tinto", n: "Café negro / tinto sin azúcar", portion: "1 taza", k: 5, p: 0, c: 0, g: 0, cat: "bebida" },
  { id: "qf-cafel", n: "Café con leche (sin azúcar)", portion: "1 taza", k: 85, p: 5, c: 7, g: 4, cat: "bebida" },
  { id: "qf-te", n: "Té verde o aromática sin azúcar", portion: "1 taza", k: 2, p: 0, c: 0, g: 0, cat: "bebida" },
  { id: "qf-jugon", n: "Jugo natural en agua (sin azúcar)", portion: "1 vaso (250 ml)", k: 95, p: 1, c: 22, g: 0, cat: "bebida" },
  { id: "qf-batverde", n: "Batido verde (espinaca, piña, limón)", portion: "1 vaso grande", k: 130, p: 3, c: 29, g: 0, cat: "bebida" },
  { id: "qf-batprot", n: "Batido de proteína (whey + agua)", portion: "1 scoop", k: 125, p: 24, c: 3, g: 2, cat: "bebida" },
  { id: "qf-gaseosa", n: "Gaseosa o té frío azucarado", portion: "1 botella (350 ml)", k: 150, p: 0, c: 38, g: 0, cat: "bebida" },
  { id: "qf-pollo", n: "Pechuga de pollo a la plancha", portion: "150 g", k: 245, p: 44, c: 0, g: 6, cat: "almuerzo" },
  { id: "qf-res", n: "Carne de res asada / plancha", portion: "150 g", k: 290, p: 39, c: 0, g: 14, cat: "almuerzo" },
  { id: "qf-pescado", n: "Filete de tilapia / trucha / salmón", portion: "150 g", k: 220, p: 34, c: 0, g: 9, cat: "almuerzo" },
  { id: "qf-atun", n: "Atún en agua escurrido", portion: "1 lata", k: 130, p: 27, c: 0, g: 2, cat: "almuerzo" },
  { id: "qf-arroz", n: "Arroz blanco cocido", portion: "1 taza (150 g)", k: 195, p: 4, c: 43, g: 0, cat: "almuerzo" },
  { id: "qf-arrozm", n: "Arroz blanco cocido (½ taza)", portion: "½ taza", k: 100, p: 2, c: 22, g: 0, cat: "almuerzo" },
  { id: "qf-lentejas", n: "Lentejas o fríjoles cocidos", portion: "1 taza", k: 225, p: 15, c: 38, g: 1, cat: "almuerzo" },
  { id: "qf-papa", n: "Papa cocida / al vapor", portion: "1 mediana (150 g)", k: 130, p: 3, c: 30, g: 0, cat: "almuerzo" },
  { id: "qf-platano", n: "Tajadas de plátano maduro", portion: "3 tajadas", k: 185, p: 1, c: 34, g: 6, cat: "almuerzo" },
  { id: "qf-ensalada", n: "Ensalada fresca (tomate, pepino, hojas)", portion: "1 plato grande", k: 60, p: 2, c: 11, g: 1, cat: "almuerzo" },
  { id: "qf-corrientazo", n: "Almuerzo casero balanceado", portion: "1 plato completo", k: 580, p: 36, c: 62, g: 19, cat: "almuerzo" },
  { id: "qf-aguacate", n: "Aguacate", portion: "½ unidad", k: 120, p: 2, c: 6, g: 11, cat: "cena" },
  { id: "qf-queso", n: "Queso campesino fresco", portion: "60 g", k: 145, p: 11, c: 2, g: 11, cat: "cena" },
  { id: "qf-sopa", n: "Sopa casera de verduras con pollo", portion: "1 plato hondo", k: 240, p: 18, c: 26, g: 7, cat: "cena" },
  { id: "qf-banano", n: "Banano mediano", portion: "1 unidad", k: 105, p: 1, c: 27, g: 0, cat: "snack" },
  { id: "qf-manzana", n: "Manzana verde o roja", portion: "1 mediana", k: 85, p: 0, c: 22, g: 0, cat: "snack" },
  { id: "qf-mani", n: "Maní natural o almendras", portion: "1 puñado (25 g)", k: 155, p: 6, c: 5, g: 13, cat: "snack" },
  { id: "qf-empanada", n: "Empanada (para registro honesto)", portion: "1 unidad", k: 240, p: 7, c: 28, g: 11, cat: "snack" },
  { id: "qf-pandebono", n: "Pandebono o almojábana", portion: "1 unidad", k: 215, p: 7, c: 25, g: 10, cat: "snack" },
];

export const MEAL_CATEGORIES: { id: MealCategory; label: string }[] = [
  { id: "desayuno", label: "Desayuno" },
  { id: "almuerzo", label: "Almuerzo" },
  { id: "cena", label: "Cena" },
  { id: "snack", label: "Snack" },
  { id: "bebida", label: "Bebida" },
];

export function estimateRecipeMacros(kcal: number, proteinText: string) {
  const pMatch = proteinText.match(/(\d+(?:[.,]\d+)?)/);
  const p = pMatch ? Math.round(Number.parseFloat(pMatch[1].replace(",", "."))) : Math.round((kcal * 0.25) / 4);
  const remKcal = Math.max(0, kcal - p * 4);
  const c = Math.round((remKcal * 0.58) / 4);
  const g = Math.max(0, Math.round((remKcal * 0.42) / 9));
  return { p, c, g };
}

export function inferMealCategory(categoryLabel: string): MealCategory {
  const norm = categoryLabel.toLowerCase();
  if (/primera|desayuno/.test(norm)) return "desayuno";
  if (/almuerzo/.test(norm)) return "almuerzo";
  if (/cena/.test(norm)) return "cena";
  if (/batido|jugo|bebida|ayuno/.test(norm)) return "bebida";
  return "snack";
}

export function computeMacroTargets(kcal: number, weightKg: number) {
  const safeKcal = Math.max(1200, kcal || 1600);
  const proteinG = Math.max(70, Math.min(Math.round((safeKcal * 0.36) / 4), Math.round(Math.max(45, weightKg) * 1.55)));
  const fatG = Math.max(35, Math.round((safeKcal * 0.28) / 9));
  const carbsG = Math.max(80, Math.round((safeKcal - proteinG * 4 - fatG * 9) / 4));
  return { proteinG, carbsG, fatG };
}

export function computeDayMacros(day: DayRecord) {
  return day.meals.reduce(
    (acc, meal) => {
      const k = meal.k || 0;
      const p = meal.p ?? Math.round((k * 0.22) / 4);
      const c = meal.c ?? Math.round((k * 0.48) / 4);
      const g = meal.g ?? Math.round((k * 0.30) / 9);
      return { k: acc.k + k, p: acc.p + p, c: acc.c + c, g: acc.g + g };
    },
    { k: 0, p: 0, c: 0, g: 0 },
  );
}

/** Estimación orientativa de calorías gastadas por pasos y pausas activas (estilo MyFitnessPal). */
export function estimateBurnedKcal(steps: number, activeMinutes: number, weightKg: number): number {
  const safeWeight = Math.max(40, Math.min(180, weightKg || 70));
  const fromSteps = Math.max(0, steps) * safeWeight * 0.00052;
  const fromWorkouts = Math.max(0, activeMinutes) * (safeWeight * 0.055);
  return Math.round(fromSteps + fromWorkouts);
}

/** Calcula horas dormidas entre hora de acostarse (ej. "22:30") y despertar ("06:30"). */
export function calcSleepHours(bedTime: string, wakeTime: string): number {
  const [bh = 23, bm = 0] = bedTime.split(":").map(Number);
  const [wh = 7, wm = 0] = wakeTime.split(":").map(Number);
  let diffMin = (wh * 60 + wm) - (bh * 60 + bm);
  if (diffMin <= 0) diffMin += 1440;
  const clamped = Math.max(180, Math.min(720, diffMin));
  return Math.round((clamped / 60) * 2) / 2;
}

export function computeRecoveryScore(day: DayRecord): number {
  if (!day.slpLogged) return 0;
  const h = day.slp;
  let durScore = 100;
  if (h < 7) durScore = Math.max(25, Math.round((h / 7) * 92));
  else if (h > 9.5) durScore = Math.max(68, Math.round(100 - (h - 9.5) * 14));
  const q = SLEEP_QUALITIES.find((item) => item.id === (day.slpQuality ?? "normal")) ?? SLEEP_QUALITIES[1];
  return Math.max(15, Math.min(100, Math.round(durScore * q.factor)));
}

export function computeSkinScore(day: DayRecord, waterGoal: number): number {
  const amCount = day.skinAm?.length ?? (day.h.includes(1) ? 4 : 0);
  const pmCount = day.skinPm?.length ?? (day.h.includes(5) ? 4 : 0);
  const routinePts = ((amCount + pmCount) / 8) * 50;
  const waterPts = Math.min(1, day.w / Math.max(1, waterGoal)) * 30;
  const sleepPts = day.slpLogged ? (day.slp >= 7 && day.slp <= 9 ? 20 : day.slp >= 6 ? 13 : 6) : 0;
  return Math.min(100, Math.round(routinePts + waterPts + sleepPts));
}

export function computeHydrationProgressImpact(state: AppState) {
  const recent = getRecentDays(state, 7);
  const goal = Math.max(1, state.prof.wGoal);
  const activeDays = recent.filter((d) => d.record.w > 0);
  const avgGlasses = activeDays.length
    ? activeDays.reduce((s, d) => s + d.record.w, 0) / activeDays.length
    : 0;
  const total7Liters = recent.reduce((s, d) => s + d.record.w * 0.25, 0);
  const avgLiters = avgGlasses * 0.25;
  const goalLiters = goal * 0.25;
  const goalDays = recent.filter((d) => d.record.w >= goal).length;
  const compliancePct = Math.min(100, Math.round((avgGlasses / goal) * 100));

  let level: "none" | "low" | "mid" | "great" = "none";
  if (activeDays.length === 0) level = "none";
  else if (compliancePct >= 88) level = "great";
  else if (compliancePct >= 55) level = "mid";
  else level = "low";

  const headline =
    level === "none"
      ? "Sin registros de agua esta semana"
      : level === "great"
        ? "Tu hidratación está impulsando tu progreso"
        : level === "mid"
          ? "Vas a mitad de camino con el agua"
          : "Poca agua puede estar frenando tu avance";

  const effects =
    level === "great"
      ? [
          { area: "Peso y retención", status: "Positivo", text: "Menos hinchazón y lecturas de báscula más reales y estables." },
          { area: "Ayuno y antojos", status: "Controlado", text: "Evitas confundir sed con hambre y toleras mejor las horas de ayuno." },
          { area: "Piel y aspecto", status: "Luminosa", text: "Mejor elasticidad, menos resequedad y aspecto descansado." },
          { area: "Foco en oficina", status: "Alto", text: "Menor fatiga mental y menos dolores de cabeza en la tarde." },
        ]
      : level === "mid"
        ? [
            { area: "Peso y retención", status: "Estable", text: "Subir 2–3 vasos al día ayuda a drenar líquidos retenidos." },
            { area: "Ayuno y antojos", status: "Mejorable", text: "Un vaso antes de las 4 pm reduce las ganas de picar dulce." },
            { area: "Piel y aspecto", status: "Moderado", text: "Tu piel recibe lo básico; completar la meta marca la diferencia." },
            { area: "Foco en oficina", status: "Medio", text: "Hidratarte cada 90 min sostiene tu atención sin depender de tanto café." },
          ]
        : [
            { area: "Peso y retención", status: "Alerta", text: "Cuando tomas poca agua el cuerpo retiene líquidos y la báscula puede estancarse." },
            { area: "Ayuno y antojos", status: "Falsa hambre", text: "La deshidratación leve se siente como antojo de carbohidratos o dulce." },
            { area: "Piel y aspecto", status: "Seca / opaca", text: "Se notan más ojeras, labios secos y menos luminosidad." },
            { area: "Foco en oficina", status: "Fatiga", text: "Mayor cansancio, pesadez y dolor de cabeza frente a pantallas." },
          ];

  return {
    level,
    headline,
    trackedDays: activeDays.length,
    goalDays,
    avgGlasses,
    avgLiters,
    goalGlasses: goal,
    goalLiters,
    total7Liters,
    compliancePct,
    effects,
  };
}

export function computeSleepProgressImpact(state: AppState) {
  const recent = getRecentDays(state, 7);
  const logged = recent.filter((d) => d.record.slpLogged);
  const avgHours = logged.length
    ? logged.reduce((s, d) => s + d.record.slp, 0) / logged.length
    : 0;
  const goodNights = logged.filter((d) => d.record.slp >= 7 && d.record.slp <= 9).length;
  const shortNights = logged.filter((d) => d.record.slp < 6.5).length;
  const sleepDebt = Math.round(
    logged.reduce((s, d) => s + Math.max(0, 7.5 - d.record.slp), 0) * 10,
  ) / 10;
  const avgRecovery = logged.length
    ? Math.round(logged.reduce((s, d) => s + computeRecoveryScore(d.record), 0) / logged.length)
    : 0;

  let level: "none" | "low" | "mid" | "great" = "none";
  if (logged.length === 0) level = "none";
  else if (avgHours >= 7 && avgHours <= 9 && avgRecovery >= 75) level = "great";
  else if (avgHours >= 6 && avgHours <= 10) level = "mid";
  else level = "low";

  const headline =
    level === "none"
      ? "Registra cómo duermes para ver su impacto"
      : level === "great"
        ? "Dormir bien está acelerando tus resultados"
        : level === "mid"
          ? "Descanso irregular · tu cuerpo pide más constancia"
          : "Dormir mal puede estar frenando tu progreso";

  const effects =
    level === "great"
      ? [
          { area: "Báscula y grasa", status: "A favor", text: "Favorece la quema de grasa conservando masa muscular y menos retención." },
          { area: "Hambre y antojos", status: "Equilibrado", text: "Mejora la saciedad natural (menos picos de apetito en la noche)." },
          { area: "Piel y ojeras", status: "Regenerando", text: "Durante el sueño profundo se repara el colágeno y baja la inflamación." },
          { area: "Energía y ayuno", status: "Alta", text: "Sostienes mejor tu ventana de ayuno y te mueves más sin esfuerzo." },
        ]
      : level === "mid"
        ? [
            { area: "Báscula y grasa", status: "Variable", text: `Deuda estimada de ${sleepDebt.toFixed(1)} h esta semana; puede generar leves fluctuaciones.` },
            { area: "Hambre y antojos", status: "Sensible", text: "En las tardes tras noches cortas suele subir el deseo de harinas y café." },
            { area: "Piel y ojeras", status: "Regular", text: "Acostarte 30–45 min antes se nota rápido en tu rostro." },
            { area: "Energía y ayuno", status: "Media", text: "Mantén buena hidratación y pausas activas para evitar el bajón de las 3 pm." },
          ]
        : [
            { area: "Báscula y estrés", status: "Freno temporal", text: `Dormir poco (${avgHours > 0 ? avgHours.toFixed(1) : "<6"} h prom.) sube el estrés y retiene agua: la báscula puede subir aunque comas bien.` },
            { area: "Hambre y antojos", status: "Aumentado", text: "Altera señales de saciedad y dispara antojos de azúcar y comida rápida." },
            { area: "Piel y ojeras", status: "Cansada", text: "Piel más apagada, bolsas u ojeras y recuperación más lenta." },
            { area: "Recomendación", status: "Suaviza hoy", text: "Reduce exigencia, suma +1 o +2 vasos de agua y elige un ayuno más suave (12:12 o 14:10)." },
          ];

  return {
    level,
    headline,
    loggedDays: logged.length,
    avgHours,
    goodNights,
    shortNights,
    sleepDebt,
    avgRecovery,
    effects,
  };
}

export function computeStreakAndHeatmap(state: AppState) {
  const days14 = getRecentDays(state, 14).map((entry) => {
    const score = computeDayScore(state, entry.record).total;
    const active =
      entry.record.w > 0 ||
      entry.record.h.length > 0 ||
      entry.record.meals.length > 0 ||
      entry.record.s >= 300 ||
      Boolean(entry.record.slpLogged);
    return { ...entry, score, active };
  });

  // Compute current streak walking backward from today (or yesterday if today just started)
  let streak = 0;
  const today = new Date();
  for (let offset = 0; offset < 120; offset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const rec = normalizeDay(state.days[localDateKey(date)]);
    const isActive = rec.w > 0 || rec.h.length > 0 || rec.meals.length > 0 || rec.s >= 300 || Boolean(rec.slpLogged);
    if (isActive) {
      streak += 1;
    } else if (offset === 0) {
      continue;
    } else {
      break;
    }
  }

  const totalFastHours = state.fast.hist.reduce((sum, item) => sum + (Number.parseFloat(item.h) || 0), 0);
  const mealDays7 = getRecentDays(state, 7).filter((d) => d.record.meals.length > 0);
  const avgKcal7 = mealDays7.length
    ? Math.round(mealDays7.reduce((s, d) => s + d.record.meals.reduce((m, x) => m + x.k, 0), 0) / mealDays7.length)
    : 0;
  const totalSteps7 = getRecentDays(state, 7).reduce((s, d) => s + d.record.s, 0);

  return {
    streak,
    days14,
    totalFasts: state.fast.hist.length,
    totalFastHours: Math.round(totalFastHours * 10) / 10,
    avgKcal7,
    totalSteps7,
  };
}

export function computeBmiInfo(weightKg: number, heightCm: number) {
  const hMeters = Math.max(1.2, (heightCm || 165) / 100);
  const bmi = Math.round((weightKg / (hMeters * hMeters)) * 10) / 10;
  let label = "Rango de referencia";
  let tone: "great" | "mid" | "low" = "great";
  if (bmi < 18.5) {
    label = "Por debajo del promedio";
    tone = "mid";
  } else if (bmi < 25) {
    label = "Rango equilibrado";
    tone = "great";
  } else if (bmi < 30) {
    label = "Ligeramente elevado";
    tone = "mid";
  } else {
    label = "Elevado (orientativo)";
    tone = "low";
  }
  return { bmi, label, tone };
}

export function computeGoalProjection(state: AppState) {
  const sorted = [...state.weights].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
  const current = sorted[sorted.length - 1]?.w ?? state.prof.w;
  const goal = state.prof.gw;
  const remaining = Math.abs(current - goal);

  if (remaining <= 0.15) {
    return { status: "reached" as const, text: "¡Ya alcanzaste tu meta personal! Enfoque en mantener tus hábitos." };
  }

  // Prefer actual rate when we have at least 2 entries separated by >= 3 days
  if (sorted.length >= 2) {
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const [y1, m1, d1] = first.d.split("-").map(Number);
    const [y2, m2, d2] = last.d.split("-").map(Number);
    const spanDays = Math.max(0, (new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000);
    if (spanDays >= 3) {
      const wantsLose = current > goal;
      const weeklyRate = ((last.w - first.w) / spanDays) * 7;
      const movingTowardGoal = wantsLose ? weeklyRate < -0.05 : weeklyRate > 0.05;
      if (movingTowardGoal) {
        const clampedRate = Math.min(1.5, Math.abs(weeklyRate));
        const weeksLeft = Math.min(104, Math.ceil(remaining / clampedRate));
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + weeksLeft * 7);
        const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" }).format(targetDate);
        return {
          status: "projected" as const,
          weeklyRate: Math.round(weeklyRate * 100) / 100,
          weeksLeft,
          dateLabel: formatted,
          text: `A tu ritmo actual (~${clampedRate.toFixed(2)} kg/sem), podrías acercarte a ${goal.toFixed(1)} kg alrededor del ${formatted}.`,
        };
      }
    }
  }

  // Healthy reference projection (~0.45 kg/week)
  const estWeeks = Math.max(1, Math.min(104, Math.ceil(remaining / 0.45)));
  const refDate = new Date();
  refDate.setDate(refDate.getDate() + estWeeks * 7);
  const formatted = new Intl.DateTimeFormat("es-CO", { month: "short", year: "numeric" }).format(refDate);
  return {
    status: "estimate" as const,
    weeksLeft: estWeeks,
    dateLabel: formatted,
    text: `A un ritmo sostenible (~0.4–0.5 kg/semana), faltan aprox. ${estWeeks} ${estWeeks === 1 ? "semana" : "semanas"} (hacia ${formatted}).`,
  };
}
