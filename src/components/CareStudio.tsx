import {
  BatteryCharging,
  BedDouble,
  Check,
  Droplets,
  GlassWater,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Sunrise,
  Sunset,
} from "lucide-react";
import {
  computeDayScore,
  getRecentDays,
  getSleepFeedback,
  getWaterFeedback,
  type AppState,
  type DayRecord,
  type SleepQuality,
} from "../lib/ritual";
import {
  SKIN_AM_STEPS,
  SKIN_PM_STEPS,
  SLEEP_QUALITIES,
  calcSleepHours,
  computeRecoveryScore,
  computeSkinScore,
} from "../lib/insights";

export type CareStudioProps = {
  state: AppState;
  day: DayRecord;
  onWater: (amount: number) => void;
  onSleep: (hours: number) => void;
  onSleepQuality: (quality: SleepQuality) => void;
  onSleepSchedule: (bedTime: string, wakeTime: string, hours: number) => void;
  onToggleSkinStep: (period: "am" | "pm", stepId: string) => void;
};

export function CareStudio({
  state,
  day,
  onWater,
  onSleep,
  onSleepQuality,
  onSleepSchedule,
  onToggleSkinStep,
}: CareStudioProps) {
  const sleepFb = getSleepFeedback(day.slp);
  const sleepExtraWater = day.slpLogged ? sleepFb.extraWater : 0;
  const moveExtraWater = day.s >= 9000 || day.m >= 25 ? 2 : day.s >= 5500 || day.m >= 12 ? 1 : 0;
  const effectiveGoal = state.prof.wGoal + sleepExtraWater + moveExtraWater;
  const waterPct = Math.min(100, Math.round((day.w / Math.max(1, effectiveGoal)) * 100));
  const waterFb = getWaterFeedback(day.w, effectiveGoal);

  const score = computeDayScore(state, day);
  const recovery = computeRecoveryScore(day);
  const skinScore = computeSkinScore(day, effectiveGoal);
  const recent = getRecentDays(state, 7);

  const loggedSleepDays = recent.filter((item) => item.record.slpLogged);
  const avgSleep = loggedSleepDays.length
    ? loggedSleepDays.reduce((sum, item) => sum + item.record.slp, 0) / loggedSleepDays.length
    : null;
  const activeWaterDays = recent.filter((item) => item.record.w > 0);
  const avgWater = activeWaterDays.length
    ? activeWaterDays.reduce((sum, item) => sum + item.record.w, 0) / activeWaterDays.length
    : 0;

  // Hourly hydration pace check (between 08:00 and 21:00)
  const currentHour = new Date().getHours();
  const awakeProgress = Math.max(0.1, Math.min(1, (currentHour - 7) / 14));
  const expectedNow = Math.max(1, Math.round(effectiveGoal * awakeProgress));
  const paceDiff = day.w - expectedNow;
  const paceText =
    day.w >= effectiveGoal
      ? "Meta del día completada ✓"
      : paceDiff >= 0
        ? `Vas al día para esta hora (sugerido: ${expectedNow} vasos)`
        : `Vas ${Math.abs(paceDiff)} ${Math.abs(paceDiff) === 1 ? "vaso" : "vasos"} atrás para esta hora`;

  const bedTime = day.bedTime ?? "23:00";
  const wakeTime = day.wakeTime ?? "06:30";
  const sleepQuality: SleepQuality = day.slpQuality ?? "normal";

  const skinAm = day.skinAm ?? (day.h.includes(1) ? SKIN_AM_STEPS.map((s) => s.id) : []);
  const skinPm = day.skinPm ?? (day.h.includes(5) ? SKIN_PM_STEPS.map((s) => s.id) : []);

  function handleTimeChange(nextBed: string, nextWake: string) {
    const computed = calcSleepHours(nextBed, nextWake);
    onSleepSchedule(nextBed, nextWake, computed);
  }

  return (
    <div className="view care-studio">
      <div className="page-heading">
        <div>
          <span className="eyebrow">CUIDADO PERSONAL · PIEL, AGUA Y SUEÑO</span>
          <h1>Hidratación, descanso y piel</h1>
          <p>Tu agua y tus horas de sueño no solo se guardan: recalculan tu recuperación, tu energía y se reflejan en tu progreso semanal.</p>
        </div>
        <div className="page-heading-action">
          <div className="care-hero-pills">
            <span className="care-score-pill"><Sparkles size={13} /> Ritmo hoy: <b>{score.total}%</b></span>
            <span className="care-score-pill is-skin"><GlassWater size={13} /> Piel: <b>{skinScore}%</b></span>
          </div>
        </div>
      </div>

      {/* Summary KPI strip */}
      <section className="care-kpi-strip" aria-label="Resumen de bienestar">
        <div className="ck-card">
          <span className="ck-icon is-water"><Droplets size={17} /></span>
          <div>
            <small>AGUA HOY</small>
            <strong>{(waterFb.ml / 1000).toFixed(2)} L <span>/ {(waterFb.goalMl / 1000).toFixed(2)} L</span></strong>
          </div>
          <em className={`impact-badge tone-${waterFb.tone}`}>{waterPct}%</em>
        </div>
        <div className="ck-card">
          <span className="ck-icon is-sleep"><BatteryCharging size={17} /></span>
          <div>
            <small>RECUPERACIÓN</small>
            <strong>{day.slpLogged ? `${recovery}/100` : "Pendiente"} <span>{day.slpLogged ? `· ${day.slp} h` : ""}</span></strong>
          </div>
          <em className={`impact-badge tone-${day.slpLogged ? sleepFb.tone : "mid"}`}>
            {day.slpLogged ? SLEEP_QUALITIES.find((q) => q.id === sleepQuality)?.label : "Registrar"}
          </em>
        </div>
        <div className="ck-card">
          <span className="ck-icon is-skin"><Sparkles size={17} /></span>
          <div>
            <small>BIENESTAR DE PIEL</small>
            <strong>{skinScore}% <span>· {skinAm.length + skinPm.length}/8 pasos</span></strong>
          </div>
          <em className={`impact-badge tone-${skinScore >= 75 ? "great" : skinScore >= 40 ? "mid" : "low"}`}>
            {skinScore >= 75 ? "Radiante" : skinScore >= 40 ? "En camino" : "Inicia AM"}
          </em>
        </div>
      </section>

      <div className="care-grid">
        {/* HIDRATACIÓN */}
        <section className="water-panel care-elevated-card">
          <div className="panel-topline">
            <div>
              <span className="eyebrow">HIDRATACIÓN · +{score.waterPts}/25 PTS HOY</span>
              <h2>Tu meta de agua</h2>
            </div>
            <div className="care-icon care-icon-water"><Droplets size={20} /></div>
          </div>

          <div className="water-vessel-layout">
            <div className="water-vessel" aria-hidden="true">
              <div className="water-vessel-fill" style={{ height: `${Math.max(4, waterPct)}%` }}>
                <span className="water-wave" />
              </div>
              <div className="water-vessel-label">
                <strong>{waterPct}%</strong>
                <small>{(waterFb.ml / 1000).toFixed(2)} L</small>
              </div>
            </div>

            <div className="water-vessel-info">
              <div className="water-big-count">
                <strong>{day.w}</strong>
                <span>de {effectiveGoal} vasos</span>
              </div>
              <span className={`impact-badge tone-${waterFb.tone}`}>{waterFb.badge}</span>
              <p className="water-pace-note">{paceText}</p>

              {(sleepExtraWater > 0 || moveExtraWater > 0) && (
                <div className="water-bonus-tags">
                  {sleepExtraWater > 0 && (
                    <span><Moon size={11} /> +{sleepExtraWater} por sueño corto</span>
                  )}
                  {moveExtraWater > 0 && (
                    <span><Sparkles size={11} /> +{moveExtraWater} por actividad</span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="water-cups" aria-label="Registrar vasos de agua">
            {Array.from({ length: effectiveGoal }, (_, index) => {
              const number = index + 1;
              const isFull = number <= day.w;
              return (
                <button
                  type="button"
                  key={number}
                  className={`water-cup ${isFull ? "cup-full" : ""}`}
                  onClick={() => onWater(number === day.w ? -1 : number - day.w)}
                  aria-label={`${isFull ? "Quitar" : "Registrar"} vaso ${number}`}
                  aria-pressed={isFull}
                >
                  <Droplets size={16} />
                  <small>{number}</small>
                </button>
              );
            })}
          </div>

          <div className="water-actions water-actions-pro">
            <button type="button" className="button button-primary" onClick={() => onWater(1)}><Plus size={15} /> Vaso 250 ml</button>
            <button type="button" className="button button-outline" onClick={() => onWater(2)}><Plus size={14} /> Botella 500 ml</button>
            <button type="button" className="button button-outline" onClick={() => onWater(3)}><Plus size={14} /> Termo 750 ml</button>
            <button type="button" className="button button-outline water-minus-btn" onClick={() => onWater(-1)} disabled={day.w <= 0} aria-label="Restar un vaso"><Minus size={15} /></button>
          </div>

          <div className={`impact-box tone-${waterFb.tone}`} aria-live="polite">
            <strong>Impacto directo en tu cuerpo hoy</strong>
            <p>{waterFb.impact}</p>
            <small>{waterFb.tip}</small>
          </div>

          <div className="mini-week-chart">
            <div className="mini-week-head">
              <span>Hidratación · últimos 7 días</span>
              <small>{activeWaterDays.length ? `Prom: ${(avgWater * 0.25).toFixed(2)} L (${avgWater.toFixed(1)} vasos)` : "Meta: " + (state.prof.wGoal * 0.25).toFixed(1) + " L"}</small>
            </div>
            <div className="mini-bars">
              {recent.map((item) => {
                const pct = Math.min(100, Math.round((item.record.w / Math.max(1, state.prof.wGoal)) * 100));
                const hit = item.record.w >= state.prof.wGoal;
                return (
                  <div className={`mini-bar-col ${item.isToday ? "is-today" : ""}`} key={item.key}>
                    <span className="mini-bar-val">{item.record.w > 0 ? item.record.w : ""}</span>
                    <div className="mini-bar-track"><i className={`fill-water ${hit ? "is-goal" : ""}`} style={{ height: `${pct}%` }} /></div>
                    <small>{item.label}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SUEÑO Y RECUPERACIÓN */}
        <section className="sleep-panel care-elevated-card">
          <div className="panel-topline">
            <div>
              <span className="eyebrow">DESCANSO · +{score.sleepPts}/20 PTS HOY</span>
              <h2>¿Cómo dormiste anoche?</h2>
            </div>
            <div className="care-icon care-icon-sleep"><Moon size={20} /></div>
          </div>

          <div className="care-live-header">
            <div className="sleep-display">
              <strong>{day.slp.toFixed(1).replace(".0", "")}</strong>
              <span>horas · <b>{day.slpLogged ? `Recuperación ${recovery}/100` : sleepFb.energy}</b></span>
            </div>
            <span className={`impact-badge tone-${sleepFb.tone}`}>
              {day.slpLogged ? sleepFb.badge : "Sin guardar hoy"}
            </span>
          </div>

          {/* Bedtime -> Wake time quick calculator */}
          <div className="sleep-clock-row">
            <label>
              <span><BedDouble size={12} /> Me acosté</span>
              <input
                type="time"
                value={bedTime}
                onChange={(event) => handleTimeChange(event.target.value, wakeTime)}
              />
            </label>
            <span className="sleep-clock-arrow" aria-hidden="true">→</span>
            <label>
              <span><Sunrise size={12} /> Desperté</span>
              <input
                type="time"
                value={wakeTime}
                onChange={(event) => handleTimeChange(bedTime, event.target.value)}
              />
            </label>
          </div>

          <div className="sleep-presets" role="group" aria-label="Horas rápidas de sueño">
            {[5, 6, 6.5, 7, 7.5, 8, 9].map((hours) => (
              <button
                key={hours}
                type="button"
                className={`sleep-preset-chip ${day.slpLogged && day.slp === hours ? "active" : ""}`}
                onClick={() => onSleep(hours)}
              >
                {hours} h
              </button>
            ))}
          </div>

          <input
            className="sleep-range"
            type="range"
            min="3"
            max="12"
            step="0.5"
            value={day.slp}
            onChange={(event) => onSleep(Number(event.target.value))}
            aria-label="Horas de sueño"
          />
          <div className="range-ends"><span>3 h</span><span>Zona óptima: 7 – 9 h</span><span>12 h</span></div>

          <div className="sleep-quality-block">
            <span className="sleep-quality-label">¿Cómo fue la calidad de tu sueño?</span>
            <div className="sleep-quality-grid" role="group" aria-label="Calidad del sueño">
              {SLEEP_QUALITIES.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className={`sleep-q-btn ${day.slpLogged && sleepQuality === q.id ? "active" : ""}`}
                  onClick={() => onSleepQuality(q.id)}
                  aria-pressed={day.slpLogged && sleepQuality === q.id}
                >
                  <strong>{q.label}</strong>
                  <small>{q.summary}</small>
                </button>
              ))}
            </div>
          </div>

          <div className={`impact-box tone-${sleepFb.tone}`} aria-live="polite">
            <strong>{day.slpLogged ? `Efecto de dormir ${day.slp.toFixed(1).replace(".0", "")} h (${SLEEP_QUALITIES.find((q) => q.id === sleepQuality)?.label.toLowerCase()})` : "Elige tus horas o tu horario para ver el impacto"}</strong>
            <p>{sleepFb.impact}</p>
            <small>{sleepFb.tip}</small>
          </div>

          <div className="mini-week-chart">
            <div className="mini-week-head">
              <span>Sueño · últimos 7 días</span>
              <small>{avgSleep !== null ? `Prom: ${avgSleep.toFixed(1)} h (${loggedSleepDays.filter((d) => d.record.slp >= 7 && d.record.slp <= 9).length}/${loggedSleepDays.length} óptimas)` : "Registra hoy para iniciar"}</small>
            </div>
            <div className="mini-bars mini-bars-sleep">
              {recent.map((item) => {
                const logged = item.record.slpLogged;
                const pct = logged ? Math.min(100, Math.round((item.record.slp / 10) * 100)) : 0;
                const isShort = logged && item.record.slp < 6.5;
                return (
                  <div className={`mini-bar-col ${item.isToday ? "is-today" : ""}`} key={item.key}>
                    <span className="mini-bar-val">{logged ? `${item.record.slp}h` : ""}</span>
                    <div className="mini-bar-track">
                      <i className={`fill-sleep ${isShort ? "is-short" : ""}`} style={{ height: `${pct}%` }} />
                    </div>
                    <small>{item.label}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* RITUAL DE PIEL AM / PM */}
      <section className="skin-ritual-panel">
        <div className="skin-ritual-head">
          <div>
            <span className="eyebrow">CUIDADO FACIAL · SINCRONIZADO CON TUS HÁBITOS</span>
            <h2>Tu ritual de piel AM &amp; PM</h2>
          </div>
          <div className="skin-meter-pill">
            <span>Constancia piel hoy</span>
            <strong>{skinScore}%</strong>
          </div>
        </div>

        <div className="skin-columns">
          <div className="skin-col">
            <div className="skin-col-head is-am">
              <Sunrise size={16} />
              <div>
                <strong>Rutina de Mañana (AM)</strong>
                <small>{skinAm.length} de {SKIN_AM_STEPS.length} pasos listos</small>
              </div>
              {skinAm.includes("am-clean") && skinAm.includes("am-spf") && (
                <span className="skin-complete-tag">Completa ✓</span>
              )}
            </div>
            <div className="skin-steps">
              {SKIN_AM_STEPS.map((step) => {
                const done = skinAm.includes(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`skin-step-row ${done ? "is-done" : ""}`}
                    onClick={() => onToggleSkinStep("am", step.id)}
                    aria-pressed={done}
                  >
                    <span className="habit-check">{done && <Check size={12} />}</span>
                    <span className="skin-step-copy">
                      <b>{step.label}</b>
                      <small>{step.detail}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="skin-col">
            <div className="skin-col-head is-pm">
              <Sunset size={16} />
              <div>
                <strong>Rutina de Noche (PM)</strong>
                <small>{skinPm.length} de {SKIN_PM_STEPS.length} pasos listos</small>
              </div>
              {skinPm.includes("pm-clean") && skinPm.includes("pm-cream") && (
                <span className="skin-complete-tag">Completa ✓</span>
              )}
            </div>
            <div className="skin-steps">
              {SKIN_PM_STEPS.map((step) => {
                const done = skinPm.includes(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`skin-step-row ${done ? "is-done" : ""}`}
                    onClick={() => onToggleSkinStep("pm", step.id)}
                    aria-pressed={done}
                  >
                    <span className="habit-check">{done && <Check size={12} />}</span>
                    <span className="skin-step-copy">
                      <b>{step.label}</b>
                      <small>{step.detail}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="care-routine-note">
        <Sparkles size={18} />
        <div>
          <strong>Desglose de tu ritmo de hoy: {score.total}%</strong>
          <p>Hábitos: {score.habitsPts}/35 · Agua: {score.waterPts}/25 · Movimiento: {score.movePts}/20 · Sueño: {score.sleepPts}/20. Todo esto alimenta tus reportes de impacto en <b>Progreso</b>.</p>
        </div>
      </section>
    </div>
  );
}
