import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Info,
  Leaf,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Timer,
  Trash2,
  Users,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import {
  HABITS,
  WORKOUTS,
  formatDuration,
  getProtocol,
  getReminders,
  getSleepFeedback,
  getStage,
  minutesFromTime,
  resolveExercisePhoto,
  type AppState,
  type DayRecord,
  type ExerciseModelMode,
  type MarketTier,
  type TabId,
} from "../lib/ritual";
import {
  MOOD_OPTIONS,
  computeDayMacros,
  computeMacroTargets,
  estimateBurnedKcal,
} from "../lib/insights";
import { FoodInspector } from "./FoodInspector";
import { PantryKitchen } from "./PantryKitchen";
import type { VisionKind, VisionResult } from "../lib/foodAi";
import type { PantryIngredient, SuggestedPlanId } from "../lib/pantry";
import type { GaitState } from "../lib/stepDetector";

export { CareStudio as CareView } from "./CareStudio";
export { ProgressStudio as ProgressView } from "./ProgressStudio";

type DashboardProps = {
  state: AppState;
  day: DayRecord;
  score: number;
  streak: number;
  onNavigate: (tab: TabId) => void;
  onHabit: (index: number) => void;
  onWater: (amount: number) => void;
  onSteps: (amount: number) => void;
  onWorkout: (id: string) => void;
  onCalendar: () => void;
  onAlerts: () => void;
  onOpenFoodLog: () => void;
  onDeleteMeal: (index: number) => void;
  onMood: (mood: 1 | 2 | 3 | 4 | 5) => void;
  welcomeQuote: string;
  onScan: () => void;
};

type FastingProps = {
  state: AppState;
  day: DayRecord;
  now: number;
  platePhoto: string;
  labelPhoto: string;
  ingredientsPhoto: string;
  selectedPlate: string[];
  plateResult: { k: number; p: number; missing: string; adjust: string; snack: string } | null;
  onProtocol: (id: string) => void;
  onCustomHours: (hours: number) => void;
  onStartFast: (offsetHours?: number) => void;
  onEndFast: (feeling: string) => void;
  onToggleRemaining: () => void;
  onPhoto: (target: "plate" | "label" | "ingredients" | "progress") => void;
  onTogglePlate: (id: string) => void;
  onEvaluatePlate: () => void;
  onAddPlate: () => void;
  visionResults: { plate: VisionResult | null; label: VisionResult | null };
  aiBusy: boolean;
  aiProgress: string;
  aiError: string;
  onAnalyze: (kind: VisionKind) => void;
  onRegisterVision: (result: VisionResult) => void;
  onAiConfigSaved: (message: string) => void;
  onOpenProfile: () => void;
  pantry: PantryIngredient[];
  selectedRecipes: string[];
  marketIds: string[];
  marketPlan: { id: string; source?: string }[];
  marketCustom: { id: string; n: string; a: string; q: string; cop: number }[];
  marketPrices: Record<string, number>;
  marketTier: MarketTier;
  onMarketTier: (tier: MarketTier) => void;
  onAddToPantry: (name: string, aisle: string) => void;
  onRemoveFromPantry: (id: string) => void;
  onAddBasics: () => void;
  onToggleRecipe: (key: string) => void;
  onPlanMarketItems: (ids: string[], source: string) => void;
  onApplySuggestedPlan: (planId: SuggestedPlanId) => void;
  onAddCustomMarketItem: (name: string, aisle: string, cop: number) => void;
  onUpdateMarketPrice: (id: string, cop: number) => void;
  onToggleMarket: (id: string) => void;
  onRemoveFromMarket: (id: string) => void;
  onClearMarket: () => void;
  onSendCheckedToPantry: (ids: string[]) => void;
  onCopyWhatsApp: (text: string) => void;
  onShareWhatsApp: (text: string) => void;
  onOpenRecipe: (key: string) => void;
  onAddRecipeToDay: (key: string) => void;
};

type OfficeProps = {
  state: AppState;
  day: DayRecord;
  pedometerOn: boolean;
  gaitState: GaitState;
  gaitStreak: number;
  stepPlatform: string;
  stepStatus: string;
  onTogglePedometer: () => void;
  onOpenPermissions: () => void;
  onSteps: (amount: number) => void;
  onWorkout: (id: string, initialStep?: number) => void;
  onExerciseModel: (mode: ExerciseModelMode) => void;
};



function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function DashboardView({
  state,
  day,
  score,
  streak,
  onNavigate,
  onHabit,
  onWater,
  onSteps,
  onWorkout,
  onCalendar,
  onAlerts,
  onOpenFoodLog,
  onDeleteMeal,
  onMood,
  welcomeQuote,
  onScan,
}: DashboardProps) {
  const [diaryOpen, setDiaryOpen] = useState(false);
  const waterRatio = Math.min(1, day.w / Math.max(1, state.prof.wGoal));
  const macros = computeDayMacros(day);
  const macroTargets = computeMacroTargets(state.prof.kcal, state.prof.w);
  const burnedKcal = estimateBurnedKcal(day.s, day.m, state.prof.w);
  const calorieTotal = macros.k;
  const netAllowance = state.prof.kcal + burnedKcal;
  const remainingKcal = netAllowance - calorieTotal;
  const calorieRatio = Math.min(1, calorieTotal / Math.max(1, netAllowance));
  const stepRatio = Math.min(1, day.s / Math.max(1, state.prof.sGoal));
  const circumference = 2 * Math.PI * 45;
  const reminders = getReminders(state);
  const currentMinute = new Date().getHours() * 60 + new Date().getMinutes();
  const nextIndex = reminders.findIndex((reminder) => minutesFromTime(reminder.time) >= currentMinute);
  const upcoming = nextIndex < 0 ? reminders.slice(0, 4) : [...reminders.slice(nextIndex), ...reminders.slice(0, nextIndex)].slice(0, 4);
  const date = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <div className="view view-home">
      <div className="today-kicker-bar">
        <div className="today-kicker"><span className="today-dot" />{date}</div>
        {streak > 0 && (
          <button type="button" className="today-streak-pill" onClick={() => onNavigate("progreso")}>
            <Flame size={12} /> Racha: <b>{streak} {streak === 1 ? "día" : "días"}</b>
          </button>
        )}
      </div>
      <section className="welcome-hero">
        <div className="welcome-copy">
          <span className="hero-brand"><img src="/icon.svg" alt="" /><span>Mi Ritual<small>UN ESPACIO PARA TI</small></span></span>
          <h1>{state.prof.n ? `Hola, ${state.prof.n}.` : "Hoy es un buen comienzo."}</h1>
          <p className="hero-quote">“{welcomeQuote}”</p>
          <div className="hero-actions">
            <button className="button button-light" onClick={onScan}>
              Escanear un alimento<ArrowRight size={16} />
            </button>
            <button className="button button-ghost-light" onClick={() => onWorkout("reset")}>
              <Activity size={16} />Pausa de 5 min
            </button>
          </div>
        </div>
        <div className="hero-score" aria-label={`Consistencia del día: ${score}%`}>
          <svg viewBox="0 0 112 112" role="img" aria-hidden="true">
            <circle cx="56" cy="56" r="45" className="score-track" />
            <circle
              cx="56"
              cy="56"
              r="45"
              className="score-progress"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - score / 100)}
            />
          </svg>
          <div className="score-copy"><strong>{score}<small>%</small></strong><span>tu ritmo de hoy</span></div>
        </div>
        <span className="hero-sun-orbit" aria-hidden="true" />
      </section>

      <section className="metric-section" aria-label="Resumen de hoy">
        <div className="metric-cell">
          <div className="metric-head"><span className="metric-icon metric-water"><Droplets size={17} /></span><span>Hidratación</span></div>
          <div className="metric-value">{day.w}<small> / {state.prof.wGoal} vasos</small></div>
          <div className="thin-progress"><span style={{ width: `${waterRatio * 100}%` }} /></div>
          <button className="metric-action" onClick={() => onWater(1)}><Plus size={14} /> Añadir un vaso</button>
        </div>
        <div className="metric-cell">
          <div className="metric-head"><span className="metric-icon metric-meal"><Utensils size={17} /></span><span>Alimentación</span></div>
          <div className="metric-value">{calorieTotal}<small> / {state.prof.kcal} kcal aprox.</small></div>
          <div className="thin-progress"><span className="progress-warm" style={{ width: `${calorieRatio * 100}%` }} /></div>
          <button className="metric-action" onClick={onOpenFoodLog}><Plus size={14} /> Registrar alimento</button>
        </div>
        <div className="metric-cell">
          <div className="metric-head"><span className="metric-icon metric-steps"><Footprints size={17} /></span><span>Movimiento</span></div>
          <div className="metric-value">{day.s.toLocaleString("es-CO")}<small> / {state.prof.sGoal.toLocaleString("es-CO")} pasos</small></div>
          <div className="thin-progress"><span className="progress-olive" style={{ width: `${stepRatio * 100}%` }} /></div>
          <button className="metric-action" onClick={() => onSteps(500)}><Plus size={14} /> Sumar 500 pasos</button>
        </div>
        <div className="metric-cell">
          <div className="metric-head"><span className="metric-icon metric-sleep"><Moon size={17} /></span><span>Descanso</span></div>
          <div className="metric-value">{day.slpLogged ? day.slp.toFixed(1).replace(".0", "") : "—"}<small>{day.slpLogged ? ` h · ${getSleepFeedback(day.slp).badge}` : " sin registrar hoy"}</small></div>
          <div className="thin-progress"><span className="progress-sleep" style={{ width: `${day.slpLogged ? Math.min(100, (day.slp / 8) * 100) : 0}%` }} /></div>
          <button className="metric-action" onClick={() => onNavigate("cuidado")}><ArrowRight size={13} /> {day.slpLogged ? "Ver impacto" : "Registrar sueño"}</button>
        </div>
      </section>

      {/* Balance calórico y macros (estilo MyFitnessPal) + Diario editable */}
      <section className="mfp-balance-card" aria-label="Balance calórico y macronutrientes de hoy">
        <div className="mfp-head">
          <div>
            <span className="eyebrow">BALANCE CALÓRICO Y MACROS</span>
            <h2>
              {remainingKcal >= 0
                ? <>Te quedan <b>{remainingKcal.toLocaleString("es-CO")}</b> kcal</>
                : <>Te pasaste <b>{Math.abs(remainingKcal).toLocaleString("es-CO")}</b> kcal aprox.</>}
            </h2>
          </div>
          <div className="mfp-head-actions">
            <button type="button" className="button button-primary" onClick={onOpenFoodLog}>
              <Plus size={15} /> Sumar alimento
            </button>
            <button type="button" className="button button-outline" onClick={onScan}>
              Escanear foto
            </button>
          </div>
        </div>

        <div className="mfp-equation">
          <div className="mfp-eq-box">
            <strong>{state.prof.kcal.toLocaleString("es-CO")}</strong>
            <small>Meta base</small>
          </div>
          <span className="mfp-op">−</span>
          <div className="mfp-eq-box">
            <strong>{calorieTotal.toLocaleString("es-CO")}</strong>
            <small>Comidas ({day.meals.length})</small>
          </div>
          <span className="mfp-op">+</span>
          <div className="mfp-eq-box is-burn">
            <strong>{burnedKcal.toLocaleString("es-CO")}</strong>
            <small>Actividad</small>
          </div>
          <span className="mfp-op">=</span>
          <div className={`mfp-eq-box is-rem ${remainingKcal < 0 ? "is-over" : ""}`}>
            <strong>{remainingKcal.toLocaleString("es-CO")}</strong>
            <small>{remainingKcal >= 0 ? "Restantes" : "Extra"}</small>
          </div>
        </div>

        <div className="mfp-macros-grid">
          <div className="mfp-macro">
            <div className="mfp-macro-top">
              <span>Proteína</span>
              <b>{macros.p} g <small>/ {macroTargets.proteinG} g</small></b>
            </div>
            <div className="mfp-macro-bar"><i className="is-prot" style={{ width: `${Math.min(100, (macros.p / Math.max(1, macroTargets.proteinG)) * 100)}%` }} /></div>
          </div>
          <div className="mfp-macro">
            <div className="mfp-macro-top">
              <span>Carbohidratos</span>
              <b>{macros.c} g <small>/ {macroTargets.carbsG} g</small></b>
            </div>
            <div className="mfp-macro-bar"><i className="is-carb" style={{ width: `${Math.min(100, (macros.c / Math.max(1, macroTargets.carbsG)) * 100)}%` }} /></div>
          </div>
          <div className="mfp-macro">
            <div className="mfp-macro-top">
              <span>Grasas buenas</span>
              <b>{macros.g} g <small>/ {macroTargets.fatG} g</small></b>
            </div>
            <div className="mfp-macro-bar"><i className="is-fat" style={{ width: `${Math.min(100, (macros.g / Math.max(1, macroTargets.fatG)) * 100)}%` }} /></div>
          </div>
        </div>

        <div className="mfp-diary-footer">
          <button type="button" className="text-button" onClick={() => setDiaryOpen((v) => !v)} aria-expanded={diaryOpen}>
            {day.meals.length === 0
              ? "Aún no registras comidas hoy · abre el buscador arriba"
              : `${diaryOpen ? "Ocultar" : "Ver"} diario de hoy (${day.meals.length} ${day.meals.length === 1 ? "registro" : "registros"})`}
            {day.meals.length > 0 && <ChevronRight size={14} className={diaryOpen ? "rot-90" : ""} />}
          </button>
          <div className="mood-inline" role="group" aria-label="¿Cómo está tu energía hoy?">
            <span>Energía hoy:</span>
            {MOOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={day.mood === opt.value ? "active" : ""}
                onClick={() => onMood(opt.value)}
                title={opt.label}
                aria-pressed={day.mood === opt.value}
              >
                {opt.short}
              </button>
            ))}
          </div>
        </div>

        {diaryOpen && day.meals.length > 0 && (
          <ul className="mfp-diary-list">
            {day.meals.map((meal, idx) => (
              <li key={meal.id ?? `${meal.n}-${idx}`}>
                <div>
                  <strong>{meal.n}</strong>
                  <small>
                    {meal.cat ? `${meal.cat} · ` : ""}
                    {meal.time ? `${meal.time} · ` : ""}
                    {meal.p !== undefined ? `P ${meal.p}g · C ${meal.c ?? 0}g · G ${meal.g ?? 0}g` : "Macros estimados"}
                  </small>
                </div>
                <span className="mfp-meal-kcal">{meal.k} kcal</span>
                <button type="button" className="wh-del" onClick={() => onDeleteMeal(idx)} aria-label={`Eliminar ${meal.n}`}>
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="dashboard-columns">
        <section className="content-section habit-section">
          <SectionHeading eyebrow="Con intención" title="Lo que suma hoy">
            <span className="completion-count">{day.h.length}<span> / {HABITS.length}</span></span>
          </SectionHeading>
          <div className="habit-list">
            {HABITS.map((habit, index) => {
              const done = day.h.includes(index);
              return (
                <button className={`habit-row ${done ? "is-done" : ""}`} key={habit} onClick={() => onHabit(index)} aria-pressed={done}>
                  <span className="habit-check">{done ? <Check size={14} /> : null}</span>
                  <span className="habit-name">{habit}</span>
                  {done && <span className="habit-done-label">Listo</span>}
                </button>
              );
            })}
          </div>
          <div className="gentle-note"><Heart size={15} /> No necesitas hacerlo todo. Elige el siguiente paso posible.</div>
        </section>

        <section className="content-section schedule-section">
          <SectionHeading eyebrow="Tu día, con margen" title="Momentos de cuidado">
            <button className="text-button" onClick={onAlerts}>Editar <ChevronRight size={15} /></button>
          </SectionHeading>
          <div className="schedule-list">
            {upcoming.map((reminder, index) => (
              <button className={`schedule-row ${index === 0 ? "schedule-next" : ""}`} key={reminder.id} onClick={() => onNavigate(reminder.tab)}>
                <span className="schedule-time">{reminder.time}</span>
                <span className="schedule-marker" />
                <span className="schedule-copy"><strong>{reminder.title}</strong><small>{reminder.body}</small></span>
                {index === 0 && <span className="schedule-now">Siguiente</span>}
              </button>
            ))}
          </div>
          <div className="schedule-footer">
            <button className="text-button" onClick={onCalendar}><CalendarDays size={15} /> Añadir al calendario</button>
            <span>Recordatorios a tu ritmo</span>
          </div>
        </section>
      </div>

      <section className="soft-prompt">
        <div className="prompt-icon"><Sun size={18} /></div>
        <div><strong>Una pausa también cuenta.</strong><p>Relaja la vista, respira y vuelve cuando estés {state.prof.sex === "M" ? "listo" : "lista"}.</p></div>
        <button className="icon-link" onClick={() => onWorkout("reset")} aria-label="Iniciar pausa activa"><ArrowRight size={18} /></button>
      </section>
    </div>
  );
}

export function FastingView({
  state,
  now,
  platePhoto,
  labelPhoto,
  ingredientsPhoto,
  selectedPlate,
  plateResult,
  onProtocol,
  onCustomHours,
  onStartFast,
  onEndFast,
  onToggleRemaining,
  onPhoto,
  onTogglePlate,
  onEvaluatePlate,
  onAddPlate,
  visionResults,
  aiBusy,
  aiProgress,
  aiError,
  onAnalyze,
  onRegisterVision,
  onAiConfigSaved,
  onOpenProfile,
  pantry,
  selectedRecipes,
  marketIds,
  marketPlan,
  marketCustom,
  marketPrices,
  marketTier,
  onMarketTier,
  onAddToPantry,
  onRemoveFromPantry,
  onAddBasics,
  onToggleRecipe,
  onPlanMarketItems,
  onApplySuggestedPlan,
  onAddCustomMarketItem,
  onUpdateMarketPrice,
  onToggleMarket,
  onRemoveFromMarket,
  onClearMarket,
  onSendCheckedToPantry,
  onCopyWhatsApp,
  onShareWhatsApp,
  onOpenRecipe,
  onAddRecipeToDay,
}: FastingProps) {
  const protocol = getProtocol(state.fast);
  const elapsed = state.fast.on ? Math.max(0, now - state.fast.t0) : 0;
  const targetMs = protocol.f * 60 * 60 * 1000;
  const progress = state.fast.on ? Math.min(100, (elapsed / targetMs) * 100) : 0;
  const stage = getStage(elapsed / 3600000);
  const ringLength = 2 * Math.PI * 98;

  return (
    <div className="view">
      <PageHeading
        eyebrow="ALIMENTACIÓN CONSCIENTE"
        title="Ayuno y mercado"
        description="Regula tus horarios, cocina con lo que tienes en casa y deja que la app arme tu lista de mercado."
        action={<span className="privacy-note"><Leaf size={14} /> Tus datos viven en este dispositivo</span>}
      />

      <div className="fasting-grid">
        <section className="fasting-panel">
          <div className="panel-topline">
            <div><span className="eyebrow">RELOJ DE AYUNO</span><h2>{state.fast.on ? "Tu tiempo, sin prisa" : "Un ritmo que te funcione"}</h2></div>
            <span className={`status-tag ${state.fast.on ? "status-live" : ""}`}><span />{state.fast.on ? "En curso" : "Listo cuando tú estés"}</span>
          </div>

          <div className="protocol-row">
            {["12:12", "14:10", "15:9", "16:8", "18:6"].map((id) => (
              <button key={id} className={`protocol-option ${state.fast.p === id ? "selected" : ""}`} onClick={() => onProtocol(id)}>{id}</button>
            ))}
            <button className={`protocol-option ${state.fast.p === "cust" ? "selected" : ""}`} onClick={() => onProtocol("cust")}>Personalizado</button>
          </div>

          {state.fast.p === "cust" && (
            <div className="custom-fast-control"><label htmlFor="custom-fast">Duración de ayuno <strong>{state.fast.cust} h</strong></label><input id="custom-fast" type="range" min="12" max="20" value={state.fast.cust} onChange={(event) => onCustomHours(Number(event.target.value))} /></div>
          )}

          <div className="fast-ring-wrap">
            <div className="fast-ring">
              <svg viewBox="0 0 220 220" aria-hidden="true">
                <circle cx="110" cy="110" r="98" className="ring-track" />
                <circle cx="110" cy="110" r="98" className="ring-value" strokeDasharray={ringLength} strokeDashoffset={ringLength * (1 - progress / 100)} />
              </svg>
              <div className="fast-ring-copy">
                <span className="fast-state-label">{state.fast.on ? stage[2] : "VENTANA DE AYUNO"}</span>
                <strong>{state.fast.on ? formatDuration(state.fast.rem ? Math.max(0, targetMs - elapsed) : elapsed) : `${String(protocol.f).padStart(2, "0")}:00:00`}</strong>
                <button onClick={state.fast.on ? onToggleRemaining : undefined} disabled={!state.fast.on} className="fast-time-mode">
                  {state.fast.on ? (state.fast.rem ? "Tiempo restante" : "Tiempo transcurrido") : `Objetivo ${protocol.id}`}
                </button>
              </div>
            </div>
          </div>

          <p className="fast-caption">{state.fast.on ? stage[3] : "El descanso entre comidas no tiene que ser perfecto para ser útil."}</p>
          <div className="fast-controls">
            {!state.fast.on ? (
              <>
                <button className="button button-primary" onClick={() => onStartFast()}><Zap size={16} /> Iniciar ahora</button>
                <button className="button button-outline" onClick={() => onStartFast(1)}>Empezó hace 1 h</button>
              </>
            ) : (
              <>
                <button className="button button-primary" onClick={() => onEndFast("Cómodo")}><CheckCircle2 size={16} /> Terminar ayuno</button>
                <button className="button button-outline" onClick={() => onEndFast("Con energía")}>Terminar con energía</button>
              </>
            )}
          </div>
          <div className="medical-note"><Info size={15} /><span>Las referencias metabólicas son aproximadas y cambian entre personas. El ayuno no es adecuado para todos. Ante malestar, detente y consulta a un profesional.</span></div>
          {state.fast.hist.length > 0 && (
            <div className="fast-history"><span>Última sesión</span><strong>{state.fast.hist[state.fast.hist.length - 1].h} h</strong><small>{state.fast.hist[state.fast.hist.length - 1].f}</small></div>
          )}
        </section>

        <FoodInspector
          allergies={state.prof.allergies ?? ""}
          platePhoto={platePhoto}
          labelPhoto={labelPhoto}
          ingredientsPhoto={ingredientsPhoto}
          selectedPlate={selectedPlate}
          plateResult={plateResult}
          visionResults={visionResults}
          aiBusy={aiBusy}
          aiProgress={aiProgress}
          aiError={aiError}
          onPhoto={onPhoto}
          onTogglePlate={onTogglePlate}
          onEvaluatePlate={onEvaluatePlate}
          onAddPlate={onAddPlate}
          onAnalyze={onAnalyze}
          onRegisterVision={onRegisterVision}
          onEditProfile={onOpenProfile}
          onAiConfigSaved={onAiConfigSaved}
        />
      </div>

      <PantryKitchen
        profileName={state.prof.n}
        pantry={pantry}
        selectedRecipes={selectedRecipes}
        marketIds={marketIds}
        marketPlan={marketPlan}
        marketCustom={marketCustom}
        marketPrices={marketPrices}
        marketTier={marketTier}
        onMarketTier={onMarketTier}
        onAddToPantry={onAddToPantry}
        onRemoveFromPantry={onRemoveFromPantry}
        onAddBasics={onAddBasics}
        onToggleRecipe={onToggleRecipe}
        onPlanMarketItems={onPlanMarketItems}
        onApplySuggestedPlan={onApplySuggestedPlan}
        onAddCustomMarketItem={onAddCustomMarketItem}
        onUpdateMarketPrice={onUpdateMarketPrice}
        onToggleMarket={onToggleMarket}
        onRemoveFromMarket={onRemoveFromMarket}
        onClearMarket={onClearMarket}
        onSendCheckedToPantry={onSendCheckedToPantry}
        onCopyWhatsApp={onCopyWhatsApp}
        onShareWhatsApp={onShareWhatsApp}
        onOpenRecipe={onOpenRecipe}
        onAddRecipeToDay={onAddRecipeToDay}
      />

      <section className="nutrition-caution"><Info size={16} /><span>Los objetivos de calorías y agua son estimaciones generales. Embarazo, lactancia, diabetes, antecedentes de trastornos alimentarios o condiciones médicas requieren orientación profesional antes de cambiar horarios o alimentación.</span></section>
    </div>
  );
}

const MODEL_OPTIONS: { id: ExerciseModelMode; label: string }[] = [
  { id: "profile", label: "Mi perfil" },
  { id: "F", label: "Mujer" },
  { id: "M", label: "Hombre" },
  { id: "mixed", label: "Mixto" },
];

export function OfficeView({
  state,
  day,
  pedometerOn,
  gaitState,
  gaitStreak,
  stepPlatform,
  stepStatus,
  onTogglePedometer,
  onOpenPermissions,
  onSteps,
  onWorkout,
  onExerciseModel,
}: OfficeProps) {
  const stepPercent = Math.min(100, (day.s / Math.max(1, state.prof.sGoal)) * 100);
  const modelMode: ExerciseModelMode = state.exerciseModel ?? "profile";
  const profileSexLabel = state.prof.sex === "M" ? "Hombre" : "Mujer";
  const gaitLabel =
    stepPlatform !== "web"
      ? "Sensor físico de pasos activo"
      : gaitState === "walking"
        ? "Caminata real detectada · contando"
        : gaitState === "detecting"
          ? `Verificando ritmo (${gaitStreak}/4 pasos)…`
          : "En reposo · ignora giros y sacudidas";

  return (
    <div className="view">
      <PageHeading eyebrow="MOVIMIENTO COTIDIANO" title="Oficina y pasos" description="Pequeños cortes en el día ayudan a que el trabajo no sea una postura fija." />
      <section className="step-panel">
        <div className="step-main">
          <div className="step-eyebrow-row">
            <span className="eyebrow">PASOS DE HOY</span>
            {pedometerOn && (
              <span className={`gait-pill gait-${stepPlatform !== "web" ? "walking" : gaitState}`}>
                <i /> {gaitLabel}
              </span>
            )}
          </div>
          <div className="step-count">{day.s.toLocaleString("es-CO")}<small> pasos · {day.m} min de pausas</small></div>
          <p>Meta orientativa: {state.prof.sGoal.toLocaleString("es-CO")} pasos (~{((day.s * 0.72) / 1000).toFixed(2)} km aprox.)</p>
          <div className="step-progress"><span style={{ width: `${stepPercent}%` }} /></div>
          <div className="step-actions">
            <button className={`button ${pedometerOn ? "button-primary" : "button-outline"}`} onClick={onTogglePedometer}>
              <Activity size={16} />{pedometerOn ? "Desactivar conteo" : "Activar pasos automáticos"}
            </button>
            <button className="button button-outline" onClick={() => onSteps(500)}><Plus size={16} /> 500 pasos</button>
            <button className="button button-outline" onClick={() => onSteps(1000)}><Plus size={16} /> 1.000</button>
            <button className="text-button step-perm-link" onClick={onOpenPermissions}>Permisos</button>
          </div>
          <p className="sensor-note">
            <Info size={14} />
            <span>
              <b>Filtro anti-pasos falsos:</b> {stepPlatform === "android"
                ? "usa el chip podómetro de Android con notificación visible incluso con pantalla bloqueada."
                : stepPlatform === "ios"
                  ? "sincroniza tus pasos reales desde Core Motion al abrir o volver a la app."
                  : "exige 4 pisadas verticales seguidas con ritmo regular antes de sumar. Mover o girar el celular de un lado a otro ya no cuenta pasos."}
              {stepStatus ? ` ${stepStatus}` : ""}
            </span>
          </p>
        </div>
        <div className="step-orbit" aria-hidden="true"><Footprints size={34} strokeWidth={1.4} /><span>{Math.round(stepPercent)}%</span><small>de tu meta</small></div>
      </section>

      <div className="office-subheading">
        <div>
          <span className="eyebrow">PAUSAS GUIADAS CON FOTOS</span>
          <h2>Vuelve al cuerpo un momento.</h2>
        </div>
        <div className="office-subheading-right">
          <div className="model-switcher" role="group" aria-label="Modelo visual de los ejercicios">
            <span className="model-switcher-label"><Users size={13} /> Fotos:</span>
            {MODEL_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`model-option ${modelMode === option.id ? "active" : ""}`}
                onClick={() => onExerciseModel(option.id)}
                aria-pressed={modelMode === option.id}
              >
                {option.id === "profile" ? `Perfil (${profileSexLabel})` : option.label}
              </button>
            ))}
          </div>
          <span className="office-hours">Oficina {state.ofi.s} a {state.ofi.e}</span>
        </div>
      </div>

      <div className="workout-cards">
        {WORKOUTS.map((workout, index) => (
          <article className="workout-card" key={workout.id}>
            <div className="workout-card-head">
              <div className={`workout-number ${index ? "workout-number-warm" : ""}`}>0{index + 1}</div>
              <div className="workout-copy">
                <span>{workout.duration} MINUTOS · {workout.steps.length} MOVIMIENTOS</span>
                <h3>{workout.title}</h3>
                <p>{workout.description}</p>
              </div>
              <div className="workout-detail">
                <button className="button button-primary" onClick={() => onWorkout(workout.id, 0)}>
                  <Dumbbell size={15} /> Empezar
                </button>
              </div>
            </div>
            <div className="workout-preview-strip" aria-label={`Vista previa de ${workout.title}`}>
              {workout.steps.map((step, stepIdx) => {
                const photo = resolveExercisePhoto(step.key, stepIdx, modelMode, state.prof.sex);
                return (
                  <button
                    key={step.key}
                    type="button"
                    className="exercise-thumb-card"
                    onClick={() => onWorkout(workout.id, stepIdx)}
                  >
                    <div className="exercise-thumb-frame">
                      <img
                        src={photo.src}
                        alt={`${step.title} — ${photo.label}`}
                        style={{ objectPosition: step.thumbPos }}
                        loading="lazy"
                      />
                      <span className="exercise-thumb-badge">0{stepIdx + 1} · {step.seconds}s</span>
                    </div>
                    <div className="exercise-thumb-copy">
                      <strong>{step.title}</strong>
                      <small>{modelMode === "mixed" ? photo.label : "Ver paso a paso"}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>
      <div className="movement-note"><Heart size={16} /><span>Toca cualquier foto para abrir ese movimiento o pulsa <b>Empezar</b> para la secuencia completa. Si algo duele, detén el ejercicio.</span></div>
    </div>
  );
}

export function WorkoutDialog({
  workoutId,
  initialStep = 0,
  profileSex,
  exerciseModel,
  onExerciseModel,
  onStepChime,
  onComplete,
  onClose,
}: {
  workoutId: string;
  initialStep?: number;
  profileSex: "F" | "M";
  exerciseModel: ExerciseModelMode;
  onExerciseModel: (mode: ExerciseModelMode) => void;
  onStepChime: () => void;
  onComplete: (minutes: number) => void;
  onClose: (elapsedSeconds: number) => void;
}) {
  const workout = WORKOUTS.find((item) => item.id === workoutId) ?? WORKOUTS[0];
  const safeInitial = Math.max(0, Math.min(workout.steps.length - 1, initialStep));
  const [stepIndex, setStepIndex] = useState(safeInitial);
  const [remaining, setRemaining] = useState<number>(workout.steps[safeInitial].seconds);
  const [paused, setPaused] = useState(false);
  const [elapsedActive, setElapsedActive] = useState(0);
  const chimeRef = useRef(onStepChime);
  const completeRef = useRef(onComplete);
  const completedOnceRef = useRef(false);
  chimeRef.current = onStepChime;
  completeRef.current = onComplete;

  useEffect(() => {
    const startIdx = Math.max(0, Math.min(workout.steps.length - 1, initialStep));
    setStepIndex(startIdx);
    setRemaining(workout.steps[startIdx].seconds);
    setPaused(false);
    setElapsedActive(0);
    completedOnceRef.current = false;
  }, [workoutId, initialStep, workout.steps]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setElapsedActive((seconds) => seconds + 1);
      setRemaining((current) => {
        if (current > 1) return current - 1;
        chimeRef.current();
        if (stepIndex < workout.steps.length - 1) {
          const nextIdx = stepIndex + 1;
          setStepIndex(nextIdx);
          return workout.steps[nextIdx].seconds;
        }
        if (!completedOnceRef.current) {
          completedOnceRef.current = true;
          window.setTimeout(() => completeRef.current(workout.duration), 50);
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, stepIndex, workout]);

  function jumpToStep(index: number) {
    const clamped = Math.max(0, Math.min(workout.steps.length - 1, index));
    setStepIndex(clamped);
    setRemaining(workout.steps[clamped].seconds);
  }

  const step = workout.steps[stepIndex];
  const photo = resolveExercisePhoto(step.key, stepIndex, exerciseModel, profileSex);
  const totalSeconds = workout.steps.reduce((sum, item) => sum + item.seconds, 0);
  const completedBefore = workout.steps.slice(0, stepIndex).reduce((sum, item) => sum + item.seconds, 0);
  const progress = Math.min(100, ((completedBefore + (step.seconds - remaining)) / Math.max(1, totalSeconds)) * 100);
  const stepRatio = Math.min(100, ((step.seconds - remaining) / Math.max(1, step.seconds)) * 100);

  return (
    <div className="dialog-backdrop workout-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(elapsedActive); }}>
      <section className="workout-dialog workout-dialog-visual" role="dialog" aria-modal="true" aria-labelledby="workout-title">
        <div className="workout-dialog-top">
          <div>
            <span className="eyebrow">PAUSA GUIADA · {workout.duration} MIN</span>
            <h2 id="workout-title">{workout.title}</h2>
          </div>
          <button className="icon-button" onClick={() => onClose(elapsedActive)} aria-label="Cerrar pausa"><X size={18} /></button>
        </div>

        <div className="workout-dialog-body">
          <div className="workout-photo-stage">
            <img
              key={photo.src}
              src={photo.src}
              alt={`Cómo realizar ${step.title} (${photo.label})`}
              className="workout-demo-img"
            />
            <span className="workout-photo-tag">{photo.label}</span>
            <div className="workout-model-inline" role="group" aria-label="Cambiar foto guía">
              {([
                { id: "profile", label: "Perfil" },
                { id: "F", label: "Mujer" },
                { id: "M", label: "Hombre" },
                { id: "mixed", label: "Mixto" },
              ] as const).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={exerciseModel === option.id ? "active" : ""}
                  onClick={() => onExerciseModel(option.id)}
                  aria-pressed={exerciseModel === option.id}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="workout-info-stage">
            <div className="workout-step-meta">
              <span className="workout-step-number">MOVIMIENTO 0{stepIndex + 1} / 0{workout.steps.length}</span>
              <span className="workout-step-duration"><Timer size={13} /> {step.seconds} s</span>
            </div>
            <h3>{step.title}</h3>
            <div className="workout-countdown-row">
              <div className="workout-countdown">{String(Math.floor(remaining / 60)).padStart(2, "0")}:{String(remaining % 60).padStart(2, "0")}</div>
              <button
                type="button"
                className="icon-button workout-reset-step"
                onClick={() => setRemaining(step.seconds)}
                title="Reiniciar este ejercicio"
                aria-label="Reiniciar este ejercicio"
              >
                <RotateCcw size={15} />
              </button>
            </div>
            <div className="workout-step-bar"><span style={{ width: `${stepRatio}%` }} /></div>

            <div className="workout-cue-box">
              <strong>Cómo hacerlo</strong>
              <p>{step.cue}</p>
            </div>
            <div className="workout-easy-box">
              <strong>Alternativa más suave</strong>
              <p>{step.easy}</p>
            </div>

            <div className="workout-controls">
              <button
                type="button"
                className="button button-outline"
                disabled={stepIndex === 0}
                onClick={() => jumpToStep(stepIndex - 1)}
                aria-label="Ejercicio anterior"
              >
                <ChevronLeft size={16} /> Anterior
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={() => setPaused((value) => !value)}
              >
                {paused ? <><Play size={15} /> Reanudar</> : <><Pause size={15} /> Pausar</>}
              </button>
              {stepIndex < workout.steps.length - 1 ? (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => jumpToStep(stepIndex + 1)}
                  aria-label="Siguiente ejercicio"
                >
                  Siguiente <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => onComplete(workout.duration)}
                >
                  <Check size={15} /> Finalizar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="workout-step-rail" aria-label="Elegir ejercicio de la rutina">
          {workout.steps.map((item, idx) => {
            const thumb = resolveExercisePhoto(item.key, idx, exerciseModel, profileSex);
            const done = idx < stepIndex;
            const current = idx === stepIndex;
            return (
              <button
                key={item.key}
                type="button"
                className={`workout-rail-item ${current ? "current" : ""} ${done ? "done" : ""}`}
                onClick={() => jumpToStep(idx)}
                aria-current={current ? "step" : undefined}
              >
                <img src={thumb.src} alt="" style={{ objectPosition: item.thumbPos }} />
                <span>
                  <small>0{idx + 1} · {item.seconds}s</small>
                  <b>{item.title}</b>
                </span>
              </button>
            );
          })}
        </div>

        <div className="workout-progress"><span style={{ width: `${progress}%` }} /></div>
        <div className="workout-dialog-footer">
          <span>Hazlo a tu ritmo, sin dolor.</span>
          <button className="button button-outline" onClick={() => onClose(elapsedActive)}>Cerrar pausa</button>
        </div>
      </section>
    </div>
  );
}

export function ReminderBanner({
  title,
  body,
  onAction,
  onSnooze,
  onClose,
}: {
  title: string;
  body: string;
  onAction: () => void;
  onSnooze: () => void;
  onClose: () => void;
}) {
  return (
    <aside className="reminder-banner" role="status" aria-live="polite">
      <div className="reminder-banner-mark"><Clock3 size={17} /></div>
      <div className="reminder-banner-copy"><span>UN MOMENTO PARA TI</span><strong>{title}</strong><p>{body}</p></div>
      <div className="reminder-banner-actions"><button className="button button-primary" onClick={onAction}>Hacerlo</button><button className="button button-outline" onClick={onSnooze}>+10 min</button></div>
      <button className="icon-button reminder-close" onClick={onClose} aria-label="Cerrar recordatorio"><X size={16} /></button>
    </aside>
  );
}

export function navLabel(tab: TabId) {
  const labels: Record<TabId, string> = { hoy: "Hoy", ayuno: "Alimentación", oficina: "Oficina", cuidado: "Cuidado", progreso: "Progreso" };
  return labels[tab];
}