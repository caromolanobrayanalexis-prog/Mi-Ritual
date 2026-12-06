import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CircleCheck,
  ExternalLink,
  FileScan,
  Info,
  KeyRound,
  ScanLine,
  Server,
  Sparkles,
  Utensils,
} from "lucide-react";
import { PLATE_PARTS } from "../lib/ritual";
import {
  getActiveAiMode,
  getSavedGeminiKey,
  getSavedServerUrl,
  reviewManualLabel,
  saveGeminiKey,
  saveServerUrl,
  type ManualLabel,
  type VisionKind,
  type VisionResult,
} from "../lib/foodAi";

type PlateEstimate = { k: number; p: number; missing: string; adjust: string; snack: string };

type InspectorProps = {
  allergies: string;
  platePhoto: string;
  labelPhoto: string;
  ingredientsPhoto: string;
  selectedPlate: string[];
  plateResult: PlateEstimate | null;
  visionResults: { plate: VisionResult | null; label: VisionResult | null };
  aiBusy: boolean;
  aiProgress: string;
  aiError: string;
  onPhoto: (target: "plate" | "label" | "ingredients") => void;
  onTogglePlate: (id: string) => void;
  onEvaluatePlate: () => void;
  onAddPlate: () => void;
  onAnalyze: (kind: VisionKind) => void;
  onRegisterVision: (result: VisionResult) => void;
  onEditProfile: () => void;
  onAiConfigSaved: (message: string) => void;
};

const verdictLabels = {
  bien: "Buena opción · puede encajar",
  ajustar: "Se puede, pero con ajuste",
  precaucion: "Precaución · revisa antes",
  sin_datos: "Faltan datos para decidir",
};

const engineLabels: Record<VisionResult["engine"], string> = {
  "gemini-server": "GEMINI IA (SERVIDOR)",
  "gemini-direct": "GEMINI IA (DIRECTO)",
  "ocr-local": "LECTURA OCR LOCAL",
  "visual-local": "ANÁLISIS VISUAL LOCAL",
  manual: "REVISIÓN MANUAL",
};

export function FoodInspector({
  allergies,
  platePhoto,
  labelPhoto,
  ingredientsPhoto,
  selectedPlate,
  plateResult,
  visionResults,
  aiBusy,
  aiProgress,
  aiError,
  onPhoto,
  onTogglePlate,
  onEvaluatePlate,
  onAddPlate,
  onAnalyze,
  onRegisterVision,
  onEditProfile,
  onAiConfigSaved,
}: InspectorProps) {
  const [kind, setKind] = useState<VisionKind>("plate");
  const [showManual, setShowManual] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [manualLabel, setManualLabel] = useState<ManualLabel>({ product: "", calories: "", sugar: "", sodium: "", ingredients: "" });
  const [manualReview, setManualReview] = useState<VisionResult | null>(null);
  const [keyDraft, setKeyDraft] = useState(() => getSavedGeminiKey());
  const [serverDraft, setServerDraft] = useState(() => getSavedServerUrl());
  const [aiMode, setAiMode] = useState(() => getActiveAiMode());
  const [showOcrRaw, setShowOcrRaw] = useState(false);

  const image = kind === "plate" ? platePhoto : labelPhoto;
  const result = kind === "label" ? (manualReview ?? visionResults.label) : visionResults.plate;
  const hasGemini = aiMode.mode !== "local";

  useEffect(() => {
    setManualReview(null);
    setShowOcrRaw(false);
  }, [labelPhoto]);

  function reviewLabel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setManualReview(reviewManualLabel(manualLabel, allergies));
  }

  function handleSaveAiConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveGeminiKey(keyDraft);
    saveServerUrl(serverDraft);
    const nextMode = getActiveAiMode();
    setAiMode(nextMode);
    setShowConfig(false);
    if (nextMode.mode === "direct") onAiConfigSaved("¡Gemini IA conectada! Ya puedes analizar cualquier foto.");
    else if (nextMode.mode === "server") onAiConfigSaved("Servidor IA guardado y conectado.");
    else onAiConfigSaved("Volviste al modo local (OCR + revisión visual).");
  }

  function clearAiConfig() {
    setKeyDraft("");
    setServerDraft("");
    saveGeminiKey("");
    saveServerUrl("");
    setAiMode(getActiveAiMode());
    onAiConfigSaved("Clave y servidor eliminados de este dispositivo.");
  }

  const analyzeLabel = aiBusy
    ? (aiProgress || "Analizando foto…")
    : hasGemini
      ? `Analizar ${kind === "plate" ? "plato / bebida" : "etiqueta"} con Gemini IA`
      : kind === "label"
        ? "Leer etiqueta automáticamente (OCR)"
        : "Analizar balance de la foto";

  return (
    <section id="food-inspector" className="inspector-panel" aria-label="Analizador de alimentos y bebidas">
      <div className="inspector-topline">
        <div>
          <span className="eyebrow">ESCÁNER DE COMIDAS Y BEBIDAS</span>
          <h2>¿Qué hay en tu comida?</h2>
        </div>
        <button
          type="button"
          className={`ai-mode-pill ${hasGemini ? "is-connected" : ""}`}
          onClick={() => setShowConfig((v) => !v)}
          aria-expanded={showConfig}
        >
          <Sparkles size={13} />
          <span>{hasGemini ? "Gemini IA activa" : "Activar Gemini IA"}</span>
        </button>
      </div>

      <p className="inspector-intro">
        Toma foto a tu plato, bebida o tabla nutricional. {hasGemini
          ? "Gemini IA identificará lo que ves, si está bien, qué falta y qué moderar."
          : "Funciona ya mismo con OCR local para etiquetas y balance visual para platos. Para IA completa, conecta tu clave gratuita de Gemini."}
      </p>

      {showConfig && (
        <form className="ai-config-drawer" onSubmit={handleSaveAiConfig}>
          <div className="ai-config-head">
            <strong><KeyRound size={14} /> Conectar IA visual real (Google Gemini)</strong>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
              Obtener clave gratis <ExternalLink size={12} />
            </a>
          </div>
          <p className="ai-config-hint">
            <b>1.</b> Entra a Google AI Studio y crea una API key gratuita (sin tarjeta). <b>2.</b> Pégala abajo — se guarda <b>solo en tu dispositivo</b>. Opcionalmente puedes indicar la URL de tu servidor (<code>server/ai-server.mjs</code> o Cloudflare Pages).
          </p>
          <label>
            <span>Clave API de Google Gemini (sin servidor)</span>
            <input
              type="password"
              value={keyDraft}
              onChange={(event) => setKeyDraft(event.target.value)}
              placeholder="AQ.Ab... (se guarda solo en tu equipo)"
              autoComplete="off"
            />
          </label>
          <label>
            <span><Server size={12} /> O URL de tu servidor IA (opcional)</span>
            <input
              type="url"
              value={serverDraft}
              onChange={(event) => setServerDraft(event.target.value)}
              placeholder="https://tu-servidor.com/api/analyze"
              autoComplete="off"
            />
          </label>
          <div className="ai-config-actions">
            <button type="submit" className="button button-primary">Guardar conexión</button>
            {(keyDraft || serverDraft) && (
              <button type="button" className="button button-outline" onClick={clearAiConfig}>Quitar</button>
            )}
            <button type="button" className="text-button" onClick={() => setShowConfig(false)}>Cerrar</button>
          </div>
        </form>
      )}

      <div className="inspector-tabs" role="tablist" aria-label="Tipo de foto">
        <button role="tab" aria-selected={kind === "plate"} className={kind === "plate" ? "active" : ""} onClick={() => { setKind("plate"); setShowManual(false); }}>
          <Utensils size={15} /> Plato o bebida
        </button>
        <button role="tab" aria-selected={kind === "label"} className={kind === "label" ? "active" : ""} onClick={() => { setKind("label"); setShowManual(false); }}>
          <FileScan size={15} /> Tabla nutricional
        </button>
      </div>

      <div className="inspector-content">
        <button type="button" className={`scan-photo ${image ? "has-photo" : ""}`} onClick={() => onPhoto(kind)}>
          {image ? (
            <>
              <img src={image} alt={kind === "plate" ? "Foto de tu plato o bebida" : "Foto de la tabla nutricional"} />
              <span className="scan-photo-change"><Camera size={15} /> Cambiar foto</span>
            </>
          ) : (
            <>
              <span className="scan-photo-icon"><Camera size={22} /></span>
              <strong>{kind === "plate" ? "Fotografía tu plato o bebida" : "Fotografía la tabla nutricional"}</strong>
              <small>{kind === "plate" ? "Almuerzo, desayuno, batido o snack completo y con buena luz" : "Que calorías, azúcar, sodio y sellos se vean nítidos"}</small>
              <span className="scan-photo-cta">Abrir cámara o galería <ArrowRight size={14} /></span>
            </>
          )}
        </button>

        {kind === "label" && (
          <button type="button" className="ingredient-photo-button" onClick={() => onPhoto("ingredients")}>
            {ingredientsPhoto ? <img src={ingredientsPhoto} alt="Foto de los ingredientes" /> : <span className="ingredient-photo-icon"><Camera size={17} /></span>}
            <span>
              <strong>{ingredientsPhoto ? "Ingredientes fotografiados ✓" : "Añadir foto de ingredientes (opcional)"}</strong>
              <small>Útil para detectar alergias si están en otra cara del envase</small>
            </span>
            <ArrowRight size={15} />
          </button>
        )}

        {kind === "plate" && !hasGemini && (
          <div className="inline-plate-tags">
            <span className="inline-plate-label">Confirma lo que ves (mejora el cálculo local):</span>
            <div className="plate-options">
              {PLATE_PARTS.map((part) => {
                const checked = selectedPlate.includes(part.id);
                return (
                  <button type="button" key={part.id} className={`plate-option ${checked ? "chosen" : ""}`} onClick={() => onTogglePlate(part.id)} aria-pressed={checked}>
                    <span className="option-check">{checked && <Check size={13} />}</span>
                    <span>{part.n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          className="button button-primary button-full scan-analyze"
          disabled={!image || aiBusy}
          onClick={() => {
            setManualReview(null);
            onAnalyze(kind);
          }}
        >
          <ScanLine size={16} />
          {analyzeLabel}
        </button>

        <p className="scan-privacy">
          <Info size={14} />
          {hasGemini
            ? "Tu foto se envía solo cuando tocas Analizar y no se almacena en ningún servidor."
            : kind === "label"
              ? "El lector OCR lee el texto directamente en tu dispositivo. Para etiquetas curvas o borrosas, puedes activar Gemini IA gratis arriba."
              : "Evalúa luz, tonos frescos/verdes y grupos marcados sin salir de tu equipo. Activa Gemini IA arriba para que reconozca cada comida automáticamente."}
        </p>

        {aiError && <p className="scan-error" role="alert">{aiError}</p>}

        {result && (
          <div className={`vision-result verdict-${result.verdict}`} aria-live="polite">
            <div className="vision-result-heading">
              <span>{result.verdict === "bien" ? <CircleCheck size={18} /> : <AlertCircle size={18} />}</span>
              <div>
                <small>{engineLabels[result.engine]} · CONFIANZA {result.confidence.toUpperCase()}</small>
                <strong>{verdictLabels[result.verdict]}</strong>
              </div>
            </div>
            <h3>{result.name}</h3>
            <p className="vision-summary">{result.summary}</p>

            {(result.calories !== null || result.protein !== null || result.sugar !== null || result.sodium !== null) && (
              <div className={`label-facts ${kind === "plate" ? "plate-facts-macros" : ""}`}>
                <span><b>{result.calories === null ? "—" : `~${result.calories}`}</b> kcal</span>
                {kind === "plate" ? (
                  <>
                    <span><b>{result.protein === null ? "—" : `${result.protein} g`}</b> prot</span>
                    <span><b>{result.carbs == null ? "—" : `${result.carbs} g`}</b> carbos</span>
                    <span><b>{result.fat == null ? "—" : `${result.fat} g`}</b> grasa</span>
                  </>
                ) : (
                  <>
                    <span><b>{result.sugar === null ? "—" : `${result.sugar} g`}</b> azúcar</span>
                    <span><b>{result.sodium === null ? "—" : `${result.sodium} mg`}</b> sodio</span>
                  </>
                )}
              </div>
            )}

            {result.visible.length > 0 && (
              <div className="vision-detail">
                <b>{kind === "label" ? "Detectado:" : "Lo visible:"}</b>
                <span>{result.visible.join(" · ")}</span>
              </div>
            )}
            <div className="vision-detail"><b>{kind === "plate" ? "Qué falta:" : "Porción:"}</b><span>{result.missing}</span></div>
            <div className="vision-detail"><b>Qué cuidar:</b><span>{result.caution}</span></div>
            <div className="vision-detail"><b>Sugerencia:</b><span>{result.suggestion}</span></div>

            {result.ocrExcerpt && (
              <div className="ocr-excerpt-wrap">
                <button type="button" className="text-button" onClick={() => setShowOcrRaw((v) => !v)}>
                  {showOcrRaw ? "Ocultar texto leído" : "Ver texto crudo leído por OCR"}
                </button>
                {showOcrRaw && <p className="ocr-excerpt">{result.ocrExcerpt}</p>}
              </div>
            )}

            <div className="vision-result-footer">
              {result.calories !== null ? (
                <button type="button" className="text-button vision-register" onClick={() => onRegisterVision(result)}>
                  <Check size={15} /> Registrar {kind === "label" ? "esta porción" : "en mis comidas"} (~{result.calories} kcal)
                </button>
              ) : (
                <p className="vision-no-number">No registramos calorías cuando no son legibles.</p>
              )}
              {!hasGemini && (
                <button type="button" className="text-button vision-upgrade-btn" onClick={() => setShowConfig(true)}>
                  <Sparkles size={13} /> Mejorar con Gemini IA
                </button>
              )}
            </div>
          </div>
        )}

        <button type="button" className="manual-toggle" aria-expanded={showManual} onClick={() => setShowManual(!showManual)}>
          <span>{kind === "plate" ? "Calcular sin foto (por componentes)" : "Escribir datos de la etiqueta a mano"}</span>
          <ChevronDown size={16} className={showManual ? "rotated" : ""} />
        </button>

        {showManual && kind === "plate" && (
          <div className="manual-panel">
            <p>Útil cuando ya comiste o no tomaste foto.</p>
            <div className="plate-options">
              {PLATE_PARTS.map((part) => {
                const checked = selectedPlate.includes(part.id);
                return (
                  <button type="button" key={part.id} className={`plate-option ${checked ? "chosen" : ""}`} onClick={() => onTogglePlate(part.id)} aria-pressed={checked}>
                    <span className="option-check">{checked && <Check size={13} />}</span>
                    <span>{part.n}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" className="button button-outline button-full" onClick={onEvaluatePlate}>Calcular estimación rápida</button>
            {plateResult && (
              <div className="manual-result">
                <strong>~{plateResult.k} kcal · {plateResult.p} g proteína (aprox.)</strong>
                <p><b>Qué falta:</b> {plateResult.missing}</p>
                <p><b>Para ajustar:</b> {plateResult.adjust}</p>
                <p><b>Snack sugerido:</b> {plateResult.snack}</p>
                <button type="button" className="text-button" onClick={onAddPlate}><Check size={14} /> Registrar en el día</button>
              </div>
            )}
          </div>
        )}

        {showManual && kind === "label" && (
          <form className="manual-panel label-manual-form" onSubmit={reviewLabel}>
            <p>Copia los valores <b>por porción</b> tal como aparecen en el envase.</p>
            <label>Producto<input value={manualLabel.product} onChange={(event) => setManualLabel({ ...manualLabel, product: event.target.value })} placeholder="Ej. yogur, jugo, galletas" maxLength={70} /></label>
            <div className="label-manual-grid">
              <label>Calorías (kcal)<input type="number" min="0" value={manualLabel.calories} onChange={(event) => setManualLabel({ ...manualLabel, calories: event.target.value })} placeholder="Ej. 120" /></label>
              <label>Azúcar (g)<input type="number" min="0" step="0.1" value={manualLabel.sugar} onChange={(event) => setManualLabel({ ...manualLabel, sugar: event.target.value })} placeholder="Ej. 8" /></label>
              <label>Sodio (mg)<input type="number" min="0" value={manualLabel.sodium} onChange={(event) => setManualLabel({ ...manualLabel, sodium: event.target.value })} placeholder="Ej. 180" /></label>
            </div>
            <label>Ingredientes (para revisar alergias)<textarea value={manualLabel.ingredients} onChange={(event) => setManualLabel({ ...manualLabel, ingredients: event.target.value })} maxLength={500} placeholder="Copia los ingredientes legibles del paquete" /></label>
            <button className="button button-outline button-full" type="submit">Revisar si me conviene</button>
          </form>
        )}

        {kind === "label" && (
          <div className="allergy-disclaimer">
            <Info size={14} />
            <span>
              {allergies ? `Alergias declaradas: ${allergies}. ` : "No has indicado alergias. "}
              <button type="button" onClick={onEditProfile}>Editar perfil</button>. Ante alergias, diabetes u otras condiciones, confirma siempre el envase original con un profesional.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
