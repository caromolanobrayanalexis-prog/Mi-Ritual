import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Camera, Check, ChevronDown, CircleCheck, FileScan, Info, ScanLine, Sparkles, Utensils } from "lucide-react";
import { PLATE_PARTS } from "../lib/ritual";
import { aiEndpoint, reviewManualLabel, type ManualLabel, type VisionKind, type VisionResult } from "../lib/foodAi";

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
  aiError: string;
  onPhoto: (target: "plate" | "label" | "ingredients") => void;
  onTogglePlate: (id: string) => void;
  onEvaluatePlate: () => void;
  onAddPlate: () => void;
  onAnalyze: (kind: VisionKind) => void;
  onRegisterVision: (result: VisionResult) => void;
  onEditProfile: () => void;
};

const verdictLabels = {
  bien: "Puede encajar",
  ajustar: "Conviene ajustar",
  precaucion: "Atención antes de consumir",
  sin_datos: "Faltan datos para decidir",
};

export function FoodInspector({
  allergies, platePhoto, labelPhoto, ingredientsPhoto, selectedPlate, plateResult, visionResults, aiBusy, aiError,
  onPhoto, onTogglePlate, onEvaluatePlate, onAddPlate, onAnalyze, onRegisterVision, onEditProfile,
}: InspectorProps) {
  const [kind, setKind] = useState<VisionKind>("plate");
  const [showManual, setShowManual] = useState(false);
  const [manualLabel, setManualLabel] = useState<ManualLabel>({ product: "", calories: "", sugar: "", sodium: "", ingredients: "" });
  const [manualReview, setManualReview] = useState<VisionResult | null>(null);
  const image = kind === "plate" ? platePhoto : labelPhoto;
  const result = kind === "label" ? (manualReview ?? visionResults.label) : visionResults.plate;
  const aiConfigured = Boolean(aiEndpoint());

  useEffect(() => setManualReview(null), [labelPhoto]);

  function reviewLabel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setManualReview(reviewManualLabel(manualLabel, allergies));
  }

  return (
    <section id="food-inspector" className="inspector-panel" aria-label="Analizador de alimentos">
      <div className="inspector-topline"><div><span className="eyebrow">MIRA ANTES DE ELEGIR</span><h2>¿Qué hay en tu comida?</h2></div><span className="inspector-spark"><Sparkles size={20} /></span></div>
      <p className="inspector-intro">Una segunda mirada a tu plato o a la etiqueta de lo que vas a tomar. Sin culpas, con información.</p>
      <div className="inspector-tabs" role="tablist" aria-label="Tipo de foto">
        <button role="tab" aria-selected={kind === "plate"} className={kind === "plate" ? "active" : ""} onClick={() => { setKind("plate"); setShowManual(false); }}><Utensils size={15} />Mi plato</button>
        <button role="tab" aria-selected={kind === "label"} className={kind === "label" ? "active" : ""} onClick={() => { setKind("label"); setShowManual(false); }}><FileScan size={15} />Etiqueta nutricional</button>
      </div>

      <div className="inspector-content">
        <button className={`scan-photo ${image ? "has-photo" : ""}`} onClick={() => onPhoto(kind)}>
          {image ? <><img src={image} alt={kind === "plate" ? "Foto de tu plato" : "Foto de la tabla nutricional"} /><span className="scan-photo-change"><Camera size={15} /> Cambiar foto</span></> : <><span className="scan-photo-icon"><Camera size={22} /></span><strong>{kind === "plate" ? "Fotografía tu plato" : "Fotografía la tabla y los ingredientes"}</strong><small>{kind === "plate" ? "Procura que se vea la comida completa" : "Que la porción, azúcar, sodio e ingredientes sean legibles"}</small><span className="scan-photo-cta">Abrir cámara o galería <ArrowRight size={14} /></span></>}
        </button>

        {kind === "label" && <button className="ingredient-photo-button" onClick={() => onPhoto("ingredients")}>{ingredientsPhoto ? <img src={ingredientsPhoto} alt="Foto de los ingredientes" /> : <span className="ingredient-photo-icon"><Camera size={17} /></span>}<span><strong>{ingredientsPhoto ? "Ingredientes fotografiados" : "Añadir foto de los ingredientes"}</strong><small>Recomendado para comprobar alergias si están en otra cara del envase</small></span><ArrowRight size={15} /></button>}

        <button className="button button-primary button-full scan-analyze" disabled={!image || aiBusy || !aiConfigured} onClick={() => { setManualReview(null); onAnalyze(kind); }}><ScanLine size={16} />{aiBusy ? "Leyendo la foto..." : "Analizar foto con IA"}</button>
        <p className="scan-privacy"><Info size={14} />{aiConfigured ? "Solo enviamos esta foto al servicio de IA cuando tocas Analizar. No guardamos la imagen en el servidor." : "La IA visual necesita un servidor privado configurado. Puedes revisar manualmente sin conexión."}</p>
        {aiError && <p className="scan-error" role="alert">{aiError}</p>}

        {result && <div className={`vision-result verdict-${result.verdict}`} aria-live="polite">
          <div className="vision-result-heading"><span>{result.verdict === "bien" ? <CircleCheck size={18} /> : <AlertCircle size={18} />}</span><div><small>{manualReview && kind === "label" ? "REVISIÓN MANUAL" : "ANÁLISIS DE FOTO · CONFIANZA " + result.confidence.toUpperCase()}</small><strong>{verdictLabels[result.verdict]}</strong></div></div>
          <h3>{result.name}</h3><p className="vision-summary">{result.summary}</p>
          {result.visible.length > 0 && <div className="vision-detail"><b>{kind === "label" ? "Texto / ingredientes:" : "Lo que se distingue:"}</b><span>{result.visible.join(", ")}</span></div>}
          {kind === "label" && <div className="label-facts"><span><b>{result.calories === null ? "?" : result.calories}</b> kcal</span><span><b>{result.sugar === null ? "?" : result.sugar}</b> g azúcar</span><span><b>{result.sodium === null ? "?" : result.sodium}</b> mg sodio</span></div>}
          <div className="vision-detail"><b>{kind === "plate" ? "Podrías sumar:" : "Para elegir:"}</b><span>{result.missing}</span></div>
          <div className="vision-detail"><b>Ten en cuenta:</b><span>{result.caution}</span></div>
          <div className="vision-detail"><b>Idea útil:</b><span>{result.suggestion}</span></div>
          {result.calories !== null && <button className="text-button vision-register" onClick={() => onRegisterVision(result)}><Check size={15} /> Registrar {kind === "label" ? "esta porción" : "el plato"} (~{result.calories} kcal)</button>}
          {result.calories === null && <p className="vision-no-number">No registramos calorías si la imagen no permite estimarlas.</p>}
        </div>}

        <button className="manual-toggle" aria-expanded={showManual} onClick={() => setShowManual(!showManual)}><span>{kind === "plate" ? "Revisión rápida sin IA" : "Escribir datos de la etiqueta"}</span><ChevronDown size={16} className={showManual ? "rotated" : ""} /></button>
        {showManual && kind === "plate" && <div className="manual-panel"><p>Marca lo que se ve en tu plato para obtener una orientación aproximada.</p><div className="plate-options">{PLATE_PARTS.map((part) => { const checked = selectedPlate.includes(part.id); return <button key={part.id} className={`plate-option ${checked ? "chosen" : ""}`} onClick={() => onTogglePlate(part.id)} aria-pressed={checked}><span className="option-check">{checked && <Check size={13} />}</span><span>{part.n}</span></button>; })}</div><button className="button button-outline button-full" onClick={onEvaluatePlate}>Revisar componentes marcados</button>{plateResult && <div className="manual-result"><strong>~{plateResult.k} kcal · {plateResult.p} g proteína (aprox.)</strong><p><b>Podrías sumar:</b> {plateResult.missing}</p><p><b>Para ajustar:</b> {plateResult.adjust}</p><p><b>Idea de snack:</b> {plateResult.snack}</p><button className="text-button" onClick={onAddPlate}><Check size={14} /> Registrar estimación</button></div>}</div>}
        {showManual && kind === "label" && <form className="manual-panel label-manual-form" onSubmit={reviewLabel}><p>Si no hay IA disponible, copia los valores <b>por porción</b> tal como aparecen en el envase.</p><label>Producto<input value={manualLabel.product} onChange={(event) => setManualLabel({ ...manualLabel, product: event.target.value })} placeholder="Ej. yogur natural" maxLength={70} /></label><div className="label-manual-grid"><label>Calorías (kcal)<input type="number" min="0" value={manualLabel.calories} onChange={(event) => setManualLabel({ ...manualLabel, calories: event.target.value })} placeholder="Por porción" /></label><label>Azúcar (g)<input type="number" min="0" step="0.1" value={manualLabel.sugar} onChange={(event) => setManualLabel({ ...manualLabel, sugar: event.target.value })} placeholder="Por porción" /></label><label>Sodio (mg)<input type="number" min="0" value={manualLabel.sodium} onChange={(event) => setManualLabel({ ...manualLabel, sodium: event.target.value })} placeholder="Por porción" /></label></div><label>Ingredientes (para revisar alergias)<textarea value={manualLabel.ingredients} onChange={(event) => setManualLabel({ ...manualLabel, ingredients: event.target.value })} maxLength={500} placeholder="Copia los ingredientes legibles de la etiqueta" /></label><button className="button button-outline button-full" type="submit">Revisar los datos escritos</button></form>}
        {kind === "label" && <div className="allergy-disclaimer"><Info size={14} /><span>{allergies ? `Alergias declaradas: ${allergies}. ` : "No has indicado alergias. "} <button onClick={onEditProfile}>Editar perfil</button>. Ante alergias, diabetes u otras condiciones, confirma siempre la etiqueta original con un profesional. Ningún resultado garantiza seguridad.</span></div>}
      </div>
    </section>
  );
}