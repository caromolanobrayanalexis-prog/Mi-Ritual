export type VisionKind = "plate" | "label";
export type VisionVerdict = "bien" | "ajustar" | "precaucion" | "sin_datos";

export type VisionResult = {
  kind: VisionKind;
  name: string;
  verdict: VisionVerdict;
  summary: string;
  visible: string[];
  missing: string;
  caution: string;
  suggestion: string;
  calories: number | null;
  sugar: number | null;
  sodium: number | null;
  serving: string;
  confidence: "alta" | "media" | "baja";
};

export function aiEndpoint(): string | null {
  const configured = import.meta.env.VITE_AI_API_URL?.trim();
  if (configured) return configured;
  if (typeof window !== "undefined" && window.location.hostname.endsWith(".pages.dev")) return "/api/analyze";
  return null;
}

const safeText = (value: unknown, fallback = "No se pudo determinar.") => typeof value === "string" && value.trim() ? value.trim().slice(0, 400) : fallback;
const safeNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;

export async function analyzeFoodImage(kind: VisionKind, image: string, allergies: string, extraImage = ""): Promise<VisionResult> {
  const url = aiEndpoint();
  if (!url) throw new Error("La IA visual necesita un servidor conectado. Puedes usar la revisión manual mientras tanto.");
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 35000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, image, extraImage: kind === "label" ? extraImage : "", allergies: allergies.slice(0, 180) }),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 503 || response.status === 404) throw new Error("El servidor de IA aún no está configurado. Sigue con la revisión manual.");
      if (response.status === 429) throw new Error("La IA está ocupada. Inténtalo de nuevo más tarde.");
      throw new Error("No se pudo analizar la foto. Prueba con mejor luz y el texto enfocado.");
    }
    const data: unknown = await response.json();
    if (!data || typeof data !== "object") throw new Error("La respuesta de la IA no se pudo leer.");
    const value = data as Record<string, unknown>;
    const validVerdicts: VisionVerdict[] = ["bien", "ajustar", "precaucion", "sin_datos"];
    const verdict = validVerdicts.includes(value.verdict as VisionVerdict) ? (value.verdict as VisionVerdict) : "sin_datos";
    const confidence = ["alta", "media", "baja"].includes(value.confidence as string) ? value.confidence as VisionResult["confidence"] : "baja";
    const visible = Array.isArray(value.visible) ? value.visible.filter((item): item is string => typeof item === "string").slice(0, 8).map((item) => item.slice(0, 90)) : [];
    return {
      kind,
      name: safeText(value.name, kind === "plate" ? "Plato fotografiado" : "Producto sin identificar"),
      verdict,
      summary: safeText(value.summary),
      visible,
      missing: safeText(value.missing, "La foto no permite confirmar qué falta."),
      caution: safeText(value.caution, "Verifica los datos antes de decidir."),
      suggestion: safeText(value.suggestion, "Escucha tus preferencias y necesidades."),
      calories: safeNumber(value.calories),
      sugar: safeNumber(value.sugar),
      sodium: safeNumber(value.sodium),
      serving: safeText(value.serving, "Porción no legible"),
      confidence,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw new Error("La IA tardó demasiado en responder. Inténtalo de nuevo.");
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export type ManualLabel = { product: string; calories: string; sugar: string; sodium: string; ingredients: string };

export function reviewManualLabel(fields: ManualLabel, allergies: string): VisionResult {
  const calories = Number(fields.calories);
  const sugar = Number(fields.sugar);
  const sodium = Number(fields.sodium);
  const cleanAllergies = allergies.toLocaleLowerCase("es").split(/[,;]+/).map((item) => item.trim()).filter((item) => item.length > 2);
  const ingredients = fields.ingredients.toLocaleLowerCase("es");
  const matching = cleanAllergies.filter((item) => ingredients.includes(item));
  const hasEnoughInfo = fields.calories !== "" || fields.sugar !== "" || fields.sodium !== "" || ingredients.length > 0;
  const missingAllergenInfo = cleanAllergies.length > 0 && ingredients.length === 0;
  const highSugar = fields.sugar !== "" && sugar >= 15;
  const highSodium = fields.sodium !== "" && sodium >= 600;
  const verdict: VisionVerdict = matching.length ? "precaucion" : !hasEnoughInfo || missingAllergenInfo ? "sin_datos" : highSugar || highSodium ? "ajustar" : "bien";
  return {
    kind: "label",
    name: fields.product.trim() || "Producto revisado",
    verdict,
    summary: matching.length ? `Los ingredientes que escribiste incluyen ${matching.join(", ")}, señalado como alergia.` : missingAllergenInfo ? "No se pueden descartar tus alergias sin la lista de ingredientes." : !hasEnoughInfo ? "Faltan datos de la etiqueta para orientar la decisión." : highSugar || highSodium ? "La porción declarada merece una segunda mirada antes de elegirla." : "Con los datos escritos, puede encajar según la porción y tu contexto.",
    visible: fields.ingredients ? [fields.ingredients.slice(0, 180)] : [],
    missing: missingAllergenInfo ? "Copia la lista de ingredientes antes de considerar consumirlo." : !hasEnoughInfo ? "Añade calorías, azúcar, sodio o ingredientes por porción." : "No es necesario completar todos los campos, pero una etiqueta completa ayuda más.",
    caution: matching.length ? "No lo consumas si tienes una alergia confirmada a ese ingrediente; revisa la etiqueta original." : "No se verificó la foto. Compara estos datos con la etiqueta real.",
    suggestion: highSugar ? "Considera la cantidad de azúcar por porción y busca alternativas si lo deseas." : highSodium ? "Revisa el sodio por porción y el resto de tus comidas del día." : "Observa el tamaño de la porción y cómo te sienta este producto.",
    calories: fields.calories !== "" && Number.isFinite(calories) && calories >= 0 ? calories : null,
    sugar: fields.sugar !== "" && Number.isFinite(sugar) && sugar >= 0 ? sugar : null,
    sodium: fields.sodium !== "" && Number.isFinite(sodium) && sodium >= 0 ? sodium : null,
    serving: "Por porción indicada en la etiqueta",
    confidence: "baja",
  };
}