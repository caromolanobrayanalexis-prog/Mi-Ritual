import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  Camera,
  ChevronRight,
  Droplets,
  Eye,
  Flame,
  Footprints,
  ImagePlus,
  Info,
  Moon,
  Plus,
  Ruler,
  Scale,
  Target,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import {
  getRecentDays,
  localDateKey,
  type AppState,
  type BodyMeasure,
  type TabId,
} from "../lib/ritual";
import {
  MOOD_OPTIONS,
  computeBmiInfo,
  computeGoalProjection,
  computeHydrationProgressImpact,
  computeSleepProgressImpact,
  computeStreakAndHeatmap,
} from "../lib/insights";

export type ProgressStudioProps = {
  state: AppState;
  onWeight: (weight: number, date?: string) => void;
  onDeleteWeight: (index: number) => void;
  onSaveMeasure: (entry: Omit<BodyMeasure, "id" | "ts">) => void;
  onDeleteMeasure: (id: string) => void;
  onPhoto: (target: "plate" | "progress", note?: string) => void;
  onDeletePhoto: (index: number) => void;
  onRemovePhotos: () => void;
  onOpenSummary: (beforeIdx: number, afterIdx: number) => void;
  onNavigate: (tab: TabId) => void;
};

const formatShortDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" }).format(new Date(year, month - 1, day));
};

export function ProgressStudio({
  state,
  onWeight,
  onDeleteWeight,
  onSaveMeasure,
  onDeleteMeasure,
  onPhoto,
  onDeletePhoto,
  onRemovePhotos,
  onOpenSummary,
  onNavigate,
}: ProgressStudioProps) {
  const [weightInput, setWeightInput] = useState(String(state.prof.w));
  const [weightDate, setWeightDate] = useState(() => localDateKey());
  const [photoNote, setPhotoNote] = useState("");
  const [compare, setCompare] = useState(50);
  const [beforeIdx, setBeforeIdx] = useState(0);
  const [afterIdx, setAfterIdx] = useState(() => Math.max(0, state.photos.length - 1));

  // Body measurements draft
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");
  const [chest, setChest] = useState("");
  const [arm, setArm] = useState("");

  useEffect(() => {
    setWeightInput(String(state.prof.w));
  }, [state.prof.w]);

  useEffect(() => {
    setBeforeIdx((prev) => Math.max(0, Math.min(prev, Math.max(0, state.photos.length - 2))));
    setAfterIdx(Math.max(0, state.photos.length - 1));
  }, [state.photos.length]);

  const waterImpact = computeHydrationProgressImpact(state);
  const sleepImpact = computeSleepProgressImpact(state);
  const streakInfo = computeStreakAndHeatmap(state);
  const recent7 = getRecentDays(state, 7);

  // Weight analytics
  const allWeights = state.weights
    .map((entry, originalIndex) => ({ ...entry, originalIndex }))
    .sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
  const chartWeights = allWeights.slice(-10);
  const firstWeight = allWeights[0]?.w ?? state.prof.w;
  const latestWeight = allWeights[allWeights.length - 1]?.w ?? state.prof.w;
  const delta = allWeights.length > 1 ? latestWeight - firstWeight : 0;
  const goalW = state.prof.gw;
  const wantsLose = firstWeight >= goalW;
  const totalSpan = Math.abs(firstWeight - goalW);
  const achieved = wantsLose ? firstWeight - latestWeight : latestWeight - firstWeight;
  const goalPct = totalSpan > 0.05 ? Math.max(0, Math.min(100, Math.round((achieved / totalSpan) * 100))) : 100;
  const remainingKg = Math.abs(latestWeight - goalW);
  const bmi = computeBmiInfo(latestWeight, state.prof.h);
  const projection = computeGoalProjection(state);

  const chartValues = [...chartWeights.map((item) => item.w), goalW];
  const rawMin = Math.min(...chartValues);
  const rawMax = Math.max(...chartValues);
  const padY = Math.max(1.2, (rawMax - rawMin) * 0.22);
  const min = rawMin - padY;
  const max = rawMax + padY;
  const toY = (w: number) => 28 + ((max - w) / Math.max(0.5, max - min)) * 130;

  const coordinates = chartWeights.map((entry, index) => {
    const x = chartWeights.length === 1 ? 300 : 48 + (index / (chartWeights.length - 1)) * 504;
    const y = toY(entry.w);
    return { ...entry, x, y };
  });
  const path = coordinates.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const areaPath =
    coordinates.length > 1
      ? `${path} L${coordinates[coordinates.length - 1].x.toFixed(1)},164 L${coordinates[0].x.toFixed(1)},164 Z`
      : "";
  const goalY = toY(goalW);

  // Body measures analytics
  const measures = [...(state.measures ?? [])].sort((a, b) => a.d.localeCompare(b.d) || (a.ts ?? 0) - (b.ts ?? 0));
  const measureDelta = (key: "waist" | "hip" | "chest" | "arm") => {
    const rows = measures.filter((m) => typeof m[key] === "number" && (m[key] ?? 0) > 0);
    if (!rows.length) return null;
    const latest = rows[rows.length - 1][key]!;
    const diff = rows.length >= 2 ? latest - rows[0][key]! : 0;
    return { latest, diff, hasDiff: rows.length >= 2 };
  };
  const waistStat = measureDelta("waist");
  const hipStat = measureDelta("hip");
  const chestStat = measureDelta("chest");
  const armStat = measureDelta("arm");

  // Photos
  const photos = state.photos;
  const safeBefore = Math.max(0, Math.min(photos.length - 1, beforeIdx));
  const safeAfter = Math.max(0, Math.min(photos.length - 1, afterIdx));
  const beforePhoto = photos[safeBefore];
  const afterPhoto = photos[safeAfter];
  const photoDiff = beforePhoto && afterPhoto ? afterPhoto.w - beforePhoto.w : 0;

  function submitWeight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(weightInput.replace(",", "."));
    if (Number.isFinite(value) && value >= 30 && value <= 300) {
      onWeight(Math.round(value * 10) / 10, weightDate || localDateKey());
    }
  }

  function submitMeasures(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parse = (raw: string) => {
      if (!raw.trim()) return undefined;
      const v = Number(raw.replace(",", "."));
      return Number.isFinite(v) && v >= 15 && v <= 220 ? Math.round(v * 10) / 10 : undefined;
    };
    const payload = {
      d: localDateKey(),
      waist: parse(waist),
      hip: parse(hip),
      chest: parse(chest),
      arm: parse(arm),
    };
    if (!payload.waist && !payload.hip && !payload.chest && !payload.arm) return;
    onSaveMeasure(payload);
    setWaist("");
    setHip("");
    setChest("");
    setArm("");
  }

  function handleAddProgressPhoto() {
    onPhoto("progress", photoNote.trim());
    setPhotoNote("");
  }

  return (
    <div className="view progress-studio">
      <div className="page-heading">
        <div>
          <span className="eyebrow">TU EVOLUCIÓN COMPLETA</span>
          <h1>Tu progreso</h1>
          <p>Mira cómo impactan tu agua, tu sueño, tu constancia y tus hábitos en tu peso, medidas y fotos.</p>
        </div>
        <div className="page-heading-action">
          <button
            type="button"
            className="button button-primary progress-cta-hero"
            onClick={() => onOpenSummary(safeBefore, safeAfter)}
          >
            <Eye size={16} /> Ver mi progreso
          </button>
        </div>
      </div>

      <div className="progress-mobile-cta">
        <button
          type="button"
          className="button button-primary button-full progress-cta-hero"
          onClick={() => onOpenSummary(safeBefore, safeAfter)}
        >
          <Award size={16} /> Ver mi progreso y comparar fotos
        </button>
      </div>

      {/* 1. RACHA, AYUNOS Y CONSISTENCIA (ESTILO MYFITNESSPAL / ZERO) */}
      <section className="streak-banner" aria-label="Resumen de constancia y racha">
        <div className="streak-kpis">
          <div className="sk-item">
            <span className="sk-icon is-fire"><Flame size={17} /></span>
            <div>
              <strong>{streakInfo.streak} {streakInfo.streak === 1 ? "día" : "días"}</strong>
              <small>Racha activa</small>
            </div>
          </div>
          <div className="sk-item">
            <span className="sk-icon is-fast"><CalendarCheck2 size={17} /></span>
            <div>
              <strong>{streakInfo.totalFasts} <small>({streakInfo.totalFastHours} h)</small></strong>
              <small>Ayunos logrados</small>
            </div>
          </div>
          <div className="sk-item">
            <span className="sk-icon is-kcal"><Utensils size={17} /></span>
            <div>
              <strong>{streakInfo.avgKcal7 > 0 ? `${streakInfo.avgKcal7}` : "—"}</strong>
              <small>kcal prom. (7d)</small>
            </div>
          </div>
          <div className="sk-item">
            <span className="sk-icon is-step"><Footprints size={17} /></span>
            <div>
              <strong>{streakInfo.totalSteps7.toLocaleString("es-CO")}</strong>
              <small>Pasos (7 días)</small>
            </div>
          </div>
        </div>
        <div className="heatmap-block">
          <div className="heatmap-head">
            <span>Constancia · últimos 14 días</span>
            <small>Más oscuro = mejor puntaje diario</small>
          </div>
          <div className="heatmap-grid" aria-label="Mapa de consistencia de 14 días">
            {streakInfo.days14.map((entry) => {
              const tier =
                entry.score >= 75 ? 4
                  : entry.score >= 50 ? 3
                    : entry.score >= 25 ? 2
                      : entry.active ? 1 : 0;
              return (
                <div
                  key={entry.key}
                  className={`hm-cell tier-${tier} ${entry.isToday ? "is-today" : ""}`}
                  title={`${formatShortDate(entry.key)}: ${entry.score}% · ${entry.record.w} vasos · ${entry.record.slpLogged ? `${entry.record.slp}h sueño` : "sueño sin reg."}`}
                >
                  <span />
                  <small>{entry.isToday ? "H" : entry.key.slice(8)}</small>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. IMPACTO REAL DEL AGUA Y DEL SUEÑO EN TU PROGRESO */}
      <div className="impact-section-head">
        <div>
          <span className="eyebrow">POR QUÉ CAMBIA TU CUERPO · ÚLTIMOS 7 DÍAS</span>
          <h2>Impacto de tu agua y tu sueño</h2>
        </div>
        <button type="button" className="text-button" onClick={() => onNavigate("cuidado")}>
          Registrar agua / sueño <ChevronRight size={15} />
        </button>
      </div>

      <div className="impact-report-grid">
        {/* Tarjeta Impacto Agua */}
        <article className={`impact-report-card is-water level-${waterImpact.level}`}>
          <div className="irc-top">
            <div className="irc-title-row">
              <span className="irc-icon is-water"><Droplets size={19} /></span>
              <div>
                <span className="eyebrow">HIDRATACIÓN SEMANAL</span>
                <h3>{waterImpact.headline}</h3>
              </div>
            </div>
            <span className={`impact-badge tone-${waterImpact.level === "none" ? "mid" : waterImpact.level}`}>
              {waterImpact.trackedDays ? `${waterImpact.compliancePct}% meta` : "Sin datos"}
            </span>
          </div>

          <div className="irc-metrics">
            <div>
              <strong>{waterImpact.avgLiters.toFixed(2)} L</strong>
              <small>Prom. diario (meta {waterImpact.goalLiters.toFixed(1)} L)</small>
            </div>
            <div>
              <strong>{waterImpact.goalDays} / 7</strong>
              <small>Días meta cumplida</small>
            </div>
            <div>
              <strong>{waterImpact.total7Liters.toFixed(1)} L</strong>
              <small>Total últimos 7 días</small>
            </div>
          </div>

          <div className="irc-bar"><span className="bar-water" style={{ width: `${waterImpact.compliancePct}%` }} /></div>

          <div className="irc-effects">
            {waterImpact.effects.map((fx) => (
              <div className="irc-fx" key={fx.area}>
                <div className="irc-fx-head">
                  <b>{fx.area}</b>
                  <span>{fx.status}</span>
                </div>
                <p>{fx.text}</p>
              </div>
            ))}
          </div>
        </article>

        {/* Tarjeta Impacto Sueño (dormir bien vs dormir mal) */}
        <article className={`impact-report-card is-sleep level-${sleepImpact.level}`}>
          <div className="irc-top">
            <div className="irc-title-row">
              <span className="irc-icon is-sleep"><Moon size={19} /></span>
              <div>
                <span className="eyebrow">DORMIR BIEN VS. DORMIR MAL</span>
                <h3>{sleepImpact.headline}</h3>
              </div>
            </div>
            <span className={`impact-badge tone-${sleepImpact.level === "none" ? "mid" : sleepImpact.level}`}>
              {sleepImpact.loggedDays ? `Recup. ${sleepImpact.avgRecovery}/100` : "Sin datos"}
            </span>
          </div>

          <div className="irc-metrics">
            <div>
              <strong>{sleepImpact.loggedDays ? `${sleepImpact.avgHours.toFixed(1)} h` : "—"}</strong>
              <small>Promedio (ideal 7–9 h)</small>
            </div>
            <div>
              <strong>{sleepImpact.goodNights} bien · {sleepImpact.shortNights} mal</strong>
              <small>Noches registradas</small>
            </div>
            <div>
              <strong className={sleepImpact.sleepDebt >= 3 ? "is-warn-txt" : ""}>
                {sleepImpact.loggedDays ? `${sleepImpact.sleepDebt.toFixed(1)} h` : "0 h"}
              </strong>
              <small>Deuda de sueño</small>
            </div>
          </div>

          <div className="irc-bar">
            <span
              className={`bar-sleep ${sleepImpact.level === "low" ? "is-low" : ""}`}
              style={{ width: `${sleepImpact.loggedDays ? Math.min(100, Math.round((sleepImpact.avgHours / 8) * 100)) : 0}%` }}
            />
          </div>

          <div className="irc-effects">
            {sleepImpact.effects.map((fx) => (
              <div className="irc-fx" key={fx.area}>
                <div className="irc-fx-head">
                  <b>{fx.area}</b>
                  <span>{fx.status}</span>
                </div>
                <p>{fx.text}</p>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* 3. MATRIZ COMPARATIVA DE LOS ÚLTIMOS 7 DÍAS */}
      <section className="week-matrix-card" aria-label="Comparativa diaria de últimos 7 días">
        <div className="wm-head">
          <div>
            <span className="eyebrow"><BarChart3 size={11} style={{ display: "inline", verticalAlign: "-1px" }} /> VISIÓN COMBINADA</span>
            <h3>Tu semana día por día</h3>
          </div>
          <small>Relaciona agua, sueño, calorías y pasos para entender tu báscula y tu energía.</small>
        </div>
        <div className="wm-table-wrap">
          <div className="wm-grid">
            <div className="wm-col-head">Día</div>
            <div className="wm-col-head">Agua</div>
            <div className="wm-col-head">Sueño</div>
            <div className="wm-col-head">Comidas</div>
            <div className="wm-col-head">Pasos</div>
            <div className="wm-col-head">Energía</div>

            {recent7.map((item) => {
              const wPct = Math.min(100, Math.round((item.record.w / Math.max(1, state.prof.wGoal)) * 100));
              const wTone = item.record.w >= state.prof.wGoal ? "ok" : item.record.w >= state.prof.wGoal * 0.5 ? "mid" : "low";
              const slp = item.record.slpLogged ? item.record.slp : null;
              const sTone = slp === null ? "empty" : slp >= 7 && slp <= 9 ? "ok" : slp >= 6 ? "mid" : "low";
              const kcalDay = item.record.meals.reduce((s, m) => s + m.k, 0);
              const moodInfo = MOOD_OPTIONS.find((m) => m.value === item.record.mood);
              return (
                <div className={`wm-row ${item.isToday ? "is-today" : ""}`} key={item.key}>
                  <span className="wm-day"><b>{item.label}</b><small>{formatShortDate(item.key)}</small></span>
                  <span className="wm-metric">
                    <i className={`wm-dot dot-${item.record.w > 0 ? wTone : "empty"}`} />
                    <b>{item.record.w}/{state.prof.wGoal}</b>
                    <small>{item.record.w > 0 ? `${wPct}%` : "—"}</small>
                  </span>
                  <span className="wm-metric">
                    <i className={`wm-dot dot-${sTone}`} />
                    <b>{slp !== null ? `${slp.toFixed(1).replace(".0", "")} h` : "—"}</b>
                    <small>{slp !== null ? (slp >= 7 && slp <= 9 ? "Bien" : slp < 6.5 ? "Corto" : "Largo") : ""}</small>
                  </span>
                  <span className="wm-metric">
                    <b>{kcalDay > 0 ? `${kcalDay}` : "—"}</b>
                    <small>{kcalDay > 0 ? "kcal" : ""}</small>
                  </span>
                  <span className="wm-metric">
                    <b>{item.record.s > 0 ? item.record.s.toLocaleString("es-CO") : "—"}</b>
                  </span>
                  <span className="wm-metric">
                    <small className="wm-mood">{moodInfo ? moodInfo.short : "—"}</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. PESO + PROYECCIÓN + IMC  &  FOTOS ANTES VS AHORA */}
      <div className="progress-grid">
        <section className="weight-panel">
          <div className="panel-topline">
            <div><span className="eyebrow">REGISTRO DE PESO Y PROYECCIÓN</span><h2>Tu tendencia real</h2></div>
            <div className="care-icon care-icon-weight"><Scale size={20} /></div>
          </div>

          <form className="weight-form" onSubmit={submitWeight}>
            <div className="weight-form-grid">
              <div>
                <label htmlFor="weight-entry">Nuevo peso (kg)</label>
                <input
                  id="weight-entry"
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={weightInput}
                  onChange={(event) => setWeightInput(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="weight-date">Fecha</label>
                <input
                  id="weight-date"
                  type="date"
                  value={weightDate}
                  max={localDateKey()}
                  onChange={(event) => setWeightDate(event.target.value)}
                />
              </div>
              <button className="button button-primary weight-save-btn" type="submit">
                <Plus size={15} /> Guardar
              </button>
            </div>
          </form>

          <div className="weight-impact-strip weight-impact-4">
            <div className="weight-kpi">
              <span>Actual</span>
              <strong>{latestWeight.toFixed(1)} kg</strong>
            </div>
            <div className="weight-kpi">
              <span>Cambio</span>
              <strong className={delta < -0.05 ? "is-down" : delta > 0.05 ? "is-up" : ""}>
                {allWeights.length < 2 ? "Inicio" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} kg`}
              </strong>
            </div>
            <div className="weight-kpi">
              <span>Falta ({goalW} kg)</span>
              <strong>{remainingKg <= 0.1 ? "¡Lograda!" : `${remainingKg.toFixed(1)} kg`}</strong>
            </div>
            <div className="weight-kpi">
              <span>IMC aprox.</span>
              <strong>{bmi.bmi}</strong>
            </div>
          </div>

          <div className="goal-meter">
            <div className="goal-meter-head">
              <span><Target size={12} style={{ display: "inline", verticalAlign: "-1px" }} /> Avance hacia tu meta</span>
              <b>{goalPct}%</b>
            </div>
            <div className="goal-meter-track"><span style={{ width: `${goalPct}%` }} /></div>
            <small>{projection.text}</small>
            <small className="goal-meter-sub">Metas recalculadas: <b>{state.prof.kcal} kcal/día</b> · <b>{state.prof.wGoal} vasos</b> · IMC: {bmi.label}</small>
          </div>

          <div className="chart-wrap">
            {coordinates.length >= 1 ? (
              <svg className="weight-chart" viewBox="0 0 600 198" role="img" aria-label="Gráfico de evolución de peso">
                <defs>
                  <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#225c4b" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#225c4b" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <line x1="26" y1="164" x2="580" y2="164" className="chart-baseline" />
                <line x1="26" y1={goalY} x2="580" y2={goalY} className="chart-goal-line" />
                <text x="576" y={Math.max(14, goalY - 5)} textAnchor="end" className="chart-goal-label">
                  Meta {goalW.toFixed(1)} kg
                </text>
                {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}
                {coordinates.length > 1 && <path d={path} className="chart-line chart-line-live" />}
                {coordinates.map((point, idx) => (
                  <g key={point.id ?? `${point.d}-${point.w}-${idx}`}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={idx === coordinates.length - 1 ? 6.5 : 4.8}
                      className={`chart-point ${idx === coordinates.length - 1 ? "is-latest" : ""}`}
                    />
                    <text x={point.x} y={Math.max(15, point.y - 11)} textAnchor="middle" className="chart-val-label">
                      {point.w.toFixed(1)}
                    </text>
                    <text x={point.x} y="185" textAnchor="middle">
                      {formatShortDate(point.d)}
                    </text>
                  </g>
                ))}
              </svg>
            ) : (
              <div className="chart-empty">
                <Activity size={20} />
                <span>Guarda tu primer peso arriba para empezar la gráfica.</span>
              </div>
            )}
          </div>

          {allWeights.length > 0 && (
            <div className="weight-history-list">
              <span className="weight-history-title">Registros recientes ({allWeights.length})</span>
              <ul>
                {[...allWeights].reverse().slice(0, 6).map((entry, idx, arr) => {
                  const prev = arr[idx + 1];
                  const stepDiff = prev ? entry.w - prev.w : 0;
                  return (
                    <li key={entry.id ?? `${entry.d}-${entry.originalIndex}`}>
                      <span className="wh-date">{formatShortDate(entry.d)}</span>
                      <strong>{entry.w.toFixed(1)} kg</strong>
                      {prev ? (
                        <small className={stepDiff <= 0 ? "is-down" : "is-up"}>
                          {stepDiff > 0 ? "+" : ""}{stepDiff.toFixed(1)} kg
                        </small>
                      ) : (
                        <small>Base</small>
                      )}
                      <button
                        type="button"
                        className="wh-del"
                        onClick={() => onDeleteWeight(entry.originalIndex)}
                        aria-label={`Eliminar registro de ${entry.w} kg`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* AVANCE FOTOGRÁFICO PRIVADO */}
        <section className="photo-progress-panel">
          <div className="panel-topline">
            <div><span className="eyebrow">AVANCE FOTOGRÁFICO PRIVADO</span><h2>Antes y ahora</h2></div>
            <div className="care-icon care-icon-photo"><Camera size={20} /></div>
          </div>
          <p className="panel-intro">Sube tus fotos (se guardan solo en este dispositivo). Cada foto guarda tu peso actual y actualiza tu línea de evolución.</p>

          <div className="photo-upload-bar">
            <input
              type="text"
              value={photoNote}
              onChange={(e) => setPhotoNote(e.target.value)}
              placeholder="Etiqueta opcional (ej. Inicio, Semana 4…)"
              maxLength={28}
            />
            <button type="button" className="button button-primary" onClick={handleAddProgressPhoto}>
              <Camera size={15} /> Subir foto
            </button>
          </div>

          {photos.length >= 2 && beforePhoto && afterPhoto ? (
            <div className="compare-block">
              <div className="compare-delta-banner">
                <span>Comparando foto #{safeBefore + 1} vs. #{safeAfter + 1}</span>
                <b className={photoDiff <= 0 ? "is-down" : "is-up"}>
                  {Math.abs(photoDiff) < 0.05 ? "Mismo peso" : `${photoDiff > 0 ? "+" : ""}${photoDiff.toFixed(1)} kg`}
                </b>
              </div>
              <div className="comparison-stage">
                <img className="comparison-base" src={beforePhoto.img} alt={`Foto antes ${formatShortDate(beforePhoto.d)}`} />
                <img className="comparison-overlay" style={{ clipPath: `inset(0 0 0 ${compare}%)` }} src={afterPhoto.img} alt={`Foto ahora ${formatShortDate(afterPhoto.d)}`} />
                <span className="compare-split" style={{ left: `${compare}%` }} />
                <span className="compare-label compare-before">
                  ANTES · {beforePhoto.w.toFixed(1)} kg<br /><small>{formatShortDate(beforePhoto.d)}</small>
                </span>
                <span className="compare-label compare-after">
                  AHORA · {afterPhoto.w.toFixed(1)} kg<br /><small>{formatShortDate(afterPhoto.d)}</small>
                </span>
              </div>
              <label className="compare-slider-label" htmlFor="compare-slider">Desliza para comparar</label>
              <input id="compare-slider" type="range" min="5" max="95" value={compare} onChange={(event) => setCompare(Number(event.target.value))} aria-label="Deslizar para comparar las fotos" />
            </div>
          ) : photos.length === 1 && photos[0] ? (
            <div className="single-photo">
              <img src={photos[0].img} alt={`Foto inicial del ${formatShortDate(photos[0].d)}`} />
              <div className="single-photo-meta">
                <span><b>Foto #1 · Inicio</b> · {formatShortDate(photos[0].d)} · {photos[0].w.toFixed(1)} kg{photos[0].note ? ` · ${photos[0].note}` : ""}</span>
                <button type="button" className="photo-next-hint" onClick={handleAddProgressPhoto}>
                  <Plus size={14} /> Subir segunda foto para comparar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="photo-empty" onClick={handleAddProgressPhoto}>
              <span className="photo-empty-icon"><ImagePlus size={22} /></span>
              <strong>Empieza tu línea de avance</strong>
              <span>Una foto cada 15 días con luz parecida muestra cambios que la báscula no siempre refleja.</span>
              <span className="text-button">Subir primera foto <ArrowRight size={15} /></span>
            </button>
          )}

          {photos.length > 0 && (
            <div className="photo-timeline">
              <div className="photo-timeline-head">
                <span>Tu avance ({photos.length} {photos.length === 1 ? "foto" : "fotos"})</span>
                <button type="button" className="text-button photo-clear-all" onClick={onRemovePhotos}>Borrar todas</button>
              </div>
              <div className="photo-timeline-grid">
                {photos.map((photo, idx) => {
                  const diffVsFirst = idx > 0 ? photo.w - photos[0].w : 0;
                  const isBefore = idx === safeBefore && photos.length >= 2;
                  const isAfter = idx === safeAfter && photos.length >= 2;
                  return (
                    <div key={photo.id ?? `${photo.d}-${idx}`} className={`pt-card ${isBefore ? "is-before" : ""} ${isAfter ? "is-after" : ""}`}>
                      <img src={photo.img} alt={`Progreso ${idx + 1}`} />
                      <button
                        type="button"
                        className="pt-del"
                        onClick={() => onDeletePhoto(idx)}
                        aria-label={`Eliminar foto ${idx + 1}`}
                      >
                        <X size={11} />
                      </button>
                      <div className="pt-meta">
                        <strong>{photo.w.toFixed(1)} kg</strong>
                        <small>{formatShortDate(photo.d)}</small>
                        {idx === 0 ? (
                          <em className="pt-tag">Inicio</em>
                        ) : Math.abs(diffVsFirst) >= 0.05 ? (
                          <em className={`pt-tag ${diffVsFirst <= 0 ? "is-down" : "is-up"}`}>
                            {diffVsFirst > 0 ? "+" : ""}{diffVsFirst.toFixed(1)} kg
                          </em>
                        ) : null}
                      </div>
                      {photos.length >= 2 && (
                        <div className="pt-pick-row">
                          <button type="button" className={isBefore ? "active" : ""} onClick={() => setBeforeIdx(idx)}>Antes</button>
                          <button type="button" className={isAfter ? "active" : ""} onClick={() => setAfterIdx(idx)}>Ahora</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            className="button button-primary button-full ps-open-btn"
            onClick={() => onOpenSummary(safeBefore, safeAfter)}
          >
            <Award size={16} /> Ver mi progreso completo
          </button>
        </section>
      </div>

      {/* 5. MEDIDAS CORPORALES (ESTILO MYFITNESSPAL) */}
      <section className="measures-panel" aria-label="Medidas corporales">
        <div className="panel-topline">
          <div>
            <span className="eyebrow">MÁS ALLÁ DE LA BÁSCULA · CADA 15 DÍAS</span>
            <h2>Medidas corporales (cm)</h2>
          </div>
          <div className="care-icon care-icon-weight"><Ruler size={19} /></div>
        </div>
        <p className="panel-intro">A veces bajas centímetros de cintura aunque el peso no cambie (por hidratación o masa muscular). Guarda las medidas que prefieras:</p>

        <form className="measures-form" onSubmit={submitMeasures}>
          <label><span>Cintura (cm)</span><input type="number" step="0.5" min="30" max="220" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="Ej. 78" /></label>
          <label><span>Cadera (cm)</span><input type="number" step="0.5" min="40" max="220" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="Ej. 98" /></label>
          <label><span>Pecho (cm)</span><input type="number" step="0.5" min="40" max="220" value={chest} onChange={(e) => setChest(e.target.value)} placeholder="Ej. 92" /></label>
          <label><span>Brazo (cm)</span><input type="number" step="0.5" min="15" max="80" value={arm} onChange={(e) => setArm(e.target.value)} placeholder="Ej. 29" /></label>
          <button type="submit" className="button button-primary"><Plus size={15} /> Guardar</button>
        </form>

        {(waistStat || hipStat || chestStat || armStat) && (
          <div className="measures-kpi-row">
            {[
              { label: "Cintura", stat: waistStat },
              { label: "Cadera", stat: hipStat },
              { label: "Pecho", stat: chestStat },
              { label: "Brazo", stat: armStat },
            ].map((item) => item.stat && (
              <div className="mk-chip" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.stat.latest.toFixed(1)} cm</strong>
                {item.stat.hasDiff && (
                  <small className={item.stat.diff <= 0 ? "is-down" : "is-up"}>
                    {item.stat.diff > 0 ? "+" : ""}{item.stat.diff.toFixed(1)} cm
                  </small>
                )}
              </div>
            ))}
          </div>
        )}

        {measures.length > 0 && (
          <div className="measures-history">
            {[...measures].reverse().slice(0, 4).map((m) => (
              <div className="mh-row" key={m.id}>
                <span className="wh-date">{formatShortDate(m.d)}</span>
                <span className="mh-vals">
                  {m.waist ? `Cintura ${m.waist}` : ""}
                  {m.hip ? `${m.waist ? " · " : ""}Cadera ${m.hip}` : ""}
                  {m.chest ? `${m.waist || m.hip ? " · " : ""}Pecho ${m.chest}` : ""}
                  {m.arm ? `${m.waist || m.hip || m.chest ? " · " : ""}Brazo ${m.arm}` : ""} cm
                </span>
                <button type="button" className="wh-del" onClick={() => onDeleteMeasure(m.id)} aria-label="Eliminar medida">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="progress-disclaimer">
        <Info size={16} />
        <span>El IMC, la proyección y los análisis de agua y sueño son orientaciones generales de bienestar, no un diagnóstico médico. Tus datos, medidas y fotos permanecen privados en este dispositivo.</span>
      </section>
    </div>
  );
}
