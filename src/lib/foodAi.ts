import { PLATE_PARTS } from "./ritual";

export type VisionKind = "plate" | "label";
export type VisionVerdict = "bien" | "ajustar" | "precaucion" | "sin_datos";
export type VisionEngine = "gemini-server" | "gemini-direct" | "ocr-local" | "visual-local" | "manual";

export type VisionResult = {
  kind: VisionKind;
  engine: VisionEngine;
  name: string;
  verdict: VisionVerdict;
  summary: string;
  visible: string[];
  missing: string;
  caution: string;
  suggestion: string;
  calories: number | null;
  protein: number | null;
  carbs?: number | null;
  fat?: number | null;
  sugar: number | null;
  sodium: number | null;
  serving: string;
  confidence: "alta" | "media" | "baja";
  ocrExcerpt?: string;
};

const KEY_STORAGE = "mr_gemini_key_v1";
const SERVER_STORAGE = "mr_ai_server_url_v1";
const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite"];

export function getSavedGeminiKey(): string {
  try {
    return (localStorage.getItem(KEY_STORAGE) || "").trim();
  } catch {
    return "";
  }
}

export function saveGeminiKey(key: string) {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(KEY_STORAGE, clean);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // Ignore storage quota errors in restricted modes.
  }
}

export function getSavedServerUrl(): string {
  try {
    return (localStorage.getItem(SERVER_STORAGE) || "").trim();
  } catch {
    return "";
  }
}

export function saveServerUrl(url: string) {
  try {
    const clean = url.trim();
    if (clean) localStorage.setItem(SERVER_STORAGE, clean);
    else localStorage.removeItem(SERVER_STORAGE);
  } catch {
    // Ignore storage quota errors.
  }
}

export function aiEndpoint(): string | null {
  const custom = getSavedServerUrl();
  if (custom) return custom;
  const configured = import.meta.env.VITE_AI_API_URL?.trim();
  if (configured) return configured;
  if (typeof window !== "undefined" && window.location.hostname.endsWith(".pages.dev")) return "/api/analyze";
  return null;
}

export function getActiveAiMode(): { mode: "server" | "direct" | "local"; label: string } {
  if (getSavedGeminiKey()) return { mode: "direct", label: "Gemini IA conectada" };
  if (aiEndpoint()) return { mode: "server", label: "Servidor Gemini IA activo" };
  return { mode: "local", label: "Modo local (OCR + visual)" };
}

const safeText = (value: unknown, fallback = "No se pudo determinar.") =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, 420) : fallback;
const safeNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;

function normalizeRemoteResult(kind: VisionKind, engine: VisionEngine, raw: unknown): VisionResult {
  if (!raw || typeof raw !== "object") throw new Error("La respuesta de la IA no se pudo leer.");
  const value = raw as Record<string, unknown>;
  const validVerdicts: VisionVerdict[] = ["bien", "ajustar", "precaucion", "sin_datos"];
  const verdict = validVerdicts.includes(value.verdict as VisionVerdict) ? (value.verdict as VisionVerdict) : "sin_datos";
  const confidence = ["alta", "media", "baja"].includes(value.confidence as string)
    ? (value.confidence as VisionResult["confidence"])
    : "baja";
  const visible = Array.isArray(value.visible)
    ? value.visible.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 10).map((item) => item.trim().slice(0, 90))
    : [];
  return {
    kind,
    engine,
    name: safeText(value.name, kind === "plate" ? "Plato o bebida fotografiada" : "Producto analizado"),
    verdict,
    summary: safeText(value.summary),
    visible,
    missing: safeText(value.missing, "La foto no permite confirmar qué falta."),
    caution: safeText(value.caution, "Verifica los datos antes de decidir."),
    suggestion: safeText(value.suggestion, "Escucha tus preferencias y necesidades."),
    calories: safeNumber(value.calories),
    protein: safeNumber(value.protein),
    carbs: safeNumber(value.carbs),
    fat: safeNumber(value.fat),
    sugar: safeNumber(value.sugar),
    sodium: safeNumber(value.sodium),
    serving: safeText(value.serving, kind === "plate" ? "Plato fotografiado" : "Porción no legible"),
    confidence,
  };
}

function buildDirectPrompt(kind: VisionKind, allergies: string) {
  if (kind === "plate") {
    return `Eres un nutricionista informativo y cálido. Observa con detalle SOLO la imagen del plato o bebida.
1. Identifica cada alimento o bebida VISIBLE y colócalos en "visible".
2. En "verdict": "bien" si está equilibrado, "ajustar" si falta proteína/verdura o hay exceso de harinas/fritura/azúcar, "precaucion" si coincide con alguna alergia declarada (${allergies || "ninguna indicada"}), o "sin_datos" si no es comida o está borrosa.
3. En "missing" di concretamente qué le hace falta sumar.
4. En "caution" di qué convendría reducir o dejar aparte (sin culpas ni prohibiciones extremas).
5. En "suggestion" da una recomendación práctica y saludable.
6. Estima "calories", "protein" (g), "carbs" (g) y "fat" (g) aproximados solo si es posible; si no, -1. "sugar" y "sodium" = -1. "serving" = "Porción fotografiada".
Responde en español claro, breve y realista.`;
  }
  return `Eres un asistente informativo experto en tablas nutricionales, sellos de advertencia e ingredientes.
Extrae SOLO texto legible. En "visible" incluye únicamente ingredientes o sellos frontales legibles.
"calories" (kcal), "sugar" (g), "sodium" (mg), "protein" (g) por porción (-1 si no se ve). "serving": porción visible o "No legible".
Alergias declaradas: ${allergies || "ninguna indicada"}.
Si un ingrediente coincide con una alergia declarada → verdict = "precaucion" y advierte NO consumirlo si tiene esa alergia confirmada.
Si la foto es borrosa o faltan datos → "sin_datos". Si azúcar >= 10 g o sodio >= 400 mg por porción → "ajustar" (o "precaucion" si azúcar >= 22 g o sodio >= 800 mg). Si es favorable → "bien".
Responde en español, breve y honesto.`;
}

async function analyzeWithDirectGemini(
  apiKey: string,
  kind: VisionKind,
  image: string,
  allergies: string,
  extraImage = "",
): Promise<VisionResult> {
  const match = image.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("Formato de imagen no compatible.");
  const extraMatch = extraImage.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);

  const responseSchema = {
    type: "OBJECT",
    properties: {
      name: { type: "STRING" },
      verdict: { type: "STRING", enum: ["bien", "ajustar", "precaucion", "sin_datos"] },
      summary: { type: "STRING" },
      visible: { type: "ARRAY", items: { type: "STRING" } },
      missing: { type: "STRING" },
      caution: { type: "STRING" },
      suggestion: { type: "STRING" },
      calories: { type: "NUMBER" },
      protein: { type: "NUMBER" },
      carbs: { type: "NUMBER" },
      fat: { type: "NUMBER" },
      sugar: { type: "NUMBER" },
      sodium: { type: "NUMBER" },
      serving: { type: "STRING" },
      confidence: { type: "STRING", enum: ["alta", "media", "baja"] },
    },
    required: ["name", "verdict", "summary", "visible", "missing", "caution", "suggestion", "calories", "sugar", "sodium", "serving", "confidence"],
  };

  const parts = [
    { text: buildDirectPrompt(kind, allergies) },
    { inlineData: { mimeType: `image/${match[1]}`, data: match[2] } },
    ...(extraMatch ? [{ inlineData: { mimeType: `image/${extraMatch[1]}`, data: extraMatch[2] } }] : []),
  ];

  let lastError = "No se pudo conectar con Google Gemini.";
  for (const model of GEMINI_MODELS) {
    const urls = apiKey.startsWith("AQ.")
      ? [
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${model}:generateContent`,
        ]
      : [`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`];

    for (const url of urls) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 35000);
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0.2, maxOutputTokens: 900 },
          }),
          signal: controller.signal,
        });
        if (response.ok) {
          const envelope = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
          const resultText = envelope?.candidates?.[0]?.content?.parts?.find((p) => typeof p.text === "string")?.text;
          if (!resultText) throw new Error("Gemini no devolvió texto.");
          const parsed = normalizeRemoteResult(kind, "gemini-direct", JSON.parse(resultText));
          if (kind === "label" && allergies.trim()) {
            const visibleText = parsed.visible.join(" ").toLocaleLowerCase("es");
            const hits = findAllergyMatches(visibleText, allergies);
            if (hits.length) {
              parsed.verdict = "precaucion";
              parsed.caution = `Se detectó ${hits.join(", ")} en los ingredientes. Si tienes alergia confirmada, no lo consumas y revisa el envase original.`;
            }
          }
          return parsed;
        }
        if (response.status === 429) throw new Error("Alcanzaste el límite gratuito por minuto de Gemini. Espera 30 s e intenta de nuevo.");
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          lastError = "Tu clave de Gemini no fue aceptada o falta restringirla a Gemini API en Google AI Studio / Vertex AI.";
          continue;
        }
        lastError = `Gemini respondió con estado ${response.status}.`;
        if (response.status !== 404) break;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          throw new Error("Gemini tardó demasiado en responder. Inténtalo de nuevo.");
        }
        if (error instanceof Error && /límite gratuito/i.test(error.message)) throw error;
        lastError = error instanceof Error ? error.message : lastError;
      } finally {
        window.clearTimeout(timer);
      }
    }
  }
  throw new Error(lastError);
}

function findAllergyMatches(text: string, allergies: string): string[] {
  const normalizedText = text.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return allergies
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 2 && normalizedText.includes(item));
}

function extractFirstNumber(text: string, patterns: RegExp[]): number | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const value = Number.parseFloat(match[1].replace(",", "."));
      if (Number.isFinite(value) && value >= 0 && value < 10000) return Math.round(value * 10) / 10;
    }
  }
  return null;
}

/** Lectura OCR real en el navegador (Tesseract.js) para etiquetas nutricionales e ingredientes. */
async function analyzeLabelWithLocalOcr(
  image: string,
  extraImage: string,
  allergies: string,
  onProgress?: (label: string) => void,
): Promise<VisionResult> {
  onProgress?.("Cargando lector OCR de etiquetas…");
  const Tesseract = await import("tesseract.js");
  onProgress?.("Leyendo tabla nutricional…");
  const mainRes = await Tesseract.recognize(image, "spa+eng", {
    logger: (msg: { status?: string; progress?: number }) => {
      if (msg.status === "recognizing text" && typeof msg.progress === "number") {
        onProgress?.(`Leyendo texto de la etiqueta (${Math.round(msg.progress * 100)}%)…`);
      }
    },
  });
  let combinedText = mainRes.data.text || "";

  if (extraImage) {
    onProgress?.("Leyendo foto de ingredientes…");
    const extraRes = await Tesseract.recognize(extraImage, "spa+eng");
    combinedText = `${combinedText}\n${extraRes.data.text || ""}`;
  }

  const clean = combinedText.replace(/\s+/g, " ").trim();
  const normalized = clean.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  let calories = extractFirstNumber(normalized, [
    /(?:calorias|calories|valor energetico|energia)[^0-9]{0,20}(\d{1,4}(?:[.,]\d)?)\s*(?:kcal)?/,
    /(\d{1,4})\s*kcal/,
  ]);
  if (calories === null) {
    const kj = extractFirstNumber(normalized, [/(\d{2,4})\s*kj/]);
    if (kj !== null) calories = Math.round(kj / 4.184);
  }
  const sugar = extractFirstNumber(normalized, [
    /azucares?\s*(?:totales?|anadidos?)?[^0-9]{0,16}(\d{1,3}(?:[.,]\d)?)\s*g/,
    /total\s*sugars?[^0-9]{0,16}(\d{1,3}(?:[.,]\d)?)\s*g/,
    /sugars?[^0-9]{0,12}(\d{1,3}(?:[.,]\d)?)\s*g/,
  ]);
  const sodium = extractFirstNumber(normalized, [
    /(?:sodio|sodium)[^0-9]{0,16}(\d{1,4}(?:[.,]\d)?)\s*m?g/,
  ]);
  const protein = extractFirstNumber(normalized, [
    /(?:proteinas?|protein)[^0-9]{0,16}(\d{1,3}(?:[.,]\d)?)\s*g/,
  ]);
  const satFat = extractFirstNumber(normalized, [
    /grasas?\s*saturadas?[^0-9]{0,16}(\d{1,3}(?:[.,]\d)?)\s*g/,
    /saturated\s*fat[^0-9]{0,16}(\d{1,3}(?:[.,]\d)?)\s*g/,
  ]);

  const seals: string[] = [];
  if (/exceso\s*(en)?\s*azucar/.test(normalized)) seals.push("Sello: exceso en azúcares");
  if (/exceso\s*(en)?\s*sodio/.test(normalized)) seals.push("Sello: exceso en sodio");
  if (/exceso\s*(en)?\s*grasas?\s*saturadas?/.test(normalized)) seals.push("Sello: exceso en grasas saturadas");
  if (/contiene\s*edulcorantes?|sucralosa|aspartame|acesulfame/.test(normalized)) seals.push("Contiene edulcorantes");

  const ingMatch = clean.match(/(?:ingredientes?|ingredients?)\s*[:.]?\s*([^]{10,280})/i);
  const ingredientsSnippet = ingMatch ? ingMatch[1].trim().slice(0, 220) : "";
  const allergyHits = allergies.trim() ? findAllergyMatches(clean, allergies) : [];
  const hasAnyMetric = calories !== null || sugar !== null || sodium !== null || protein !== null || seals.length > 0;
  const missingAllergenText = Boolean(allergies.trim()) && !ingredientsSnippet;

  const visible: string[] = [
    ...seals,
    ...(protein !== null ? [`Proteína: ${protein} g`] : []),
    ...(satFat !== null ? [`Grasa saturada: ${satFat} g`] : []),
    ...(ingredientsSnippet ? [`Ingredientes: ${ingredientsSnippet}`] : []),
  ];

  let verdict: VisionVerdict = "sin_datos";
  let summary = "";
  let caution = "Lectura hecha por OCR local en tu dispositivo. Confirma siempre los números en el envase físico.";
  let suggestion = "Si la letra está muy pequeña o curva, acerca más la cámara con buena luz o conecta Gemini IA gratis.";

  if (allergyHits.length > 0) {
    verdict = "precaucion";
    summary = `¡Ojo! El texto leído menciona ${allergyHits.join(", ")}, que está en tus alergias declaradas.`;
    caution = `No lo consumas si tienes alergia confirmada a ${allergyHits.join(", ")}. Verifica la lista real de ingredientes.`;
    suggestion = "Busca una alternativa libre de ese ingrediente.";
  } else if (!hasAnyMetric) {
    verdict = "sin_datos";
    summary = "No se lograron leer números claros de la tabla nutricional en esta foto.";
    suggestion = "Toma la foto de frente, bien enfocada y sin reflejos, o usa “Escribir datos de la etiqueta” abajo.";
  } else if (missingAllergenText) {
    verdict = "sin_datos";
    summary = "Leímos parte de la tabla nutricional, pero no la lista de ingredientes para descartar tus alergias.";
    caution = `Tienes alergias registradas (${allergies}). Toma también la foto de los ingredientes antes de consumirlo.`;
    suggestion = "Toca “Añadir foto de los ingredientes” justo arriba y vuelve a analizar.";
  } else if ((sugar !== null && sugar >= 20) || (sodium !== null && sodium >= 750) || seals.length >= 2) {
    verdict = "precaucion";
    summary = "Alto en azúcar, sodio o sellos de advertencia. Mejor reservarlo como consumo ocasional o reducir la porción.";
    caution = [
      sugar !== null && sugar >= 20 ? `Azúcar alta (${sugar} g por porción).` : "",
      sodium !== null && sodium >= 750 ? `Sodio alto (${sodium} mg por porción).` : "",
      seals.length ? seals.join(" · ") : "",
    ].filter(Boolean).join(" ");
    suggestion = "Si lo tomas o comes, acompáñalo con agua y prioriza alimentos frescos en el resto del día.";
  } else if ((sugar !== null && sugar >= 10) || (sodium !== null && sodium >= 400) || (satFat !== null && satFat >= 5) || seals.length === 1) {
    verdict = "ajustar";
    summary = "Se puede consumir de vez en cuando, pero cuidando el tamaño de la porción.";
    caution = [
      sugar !== null && sugar >= 10 ? `Azúcar moderada-alta (${sugar} g).` : "",
      sodium !== null && sodium >= 400 ? `Sodio moderado-alto (${sodium} mg).` : "",
      satFat !== null && satFat >= 5 ? `Grasa saturada (${satFat} g).` : "",
    ].filter(Boolean).join(" ") || "Revisa cuántos paquetes o vasos tiene realmente el envase.";
    suggestion = "Fíjate si el paquete trae más de 1 porción (muchas bebidas o snacks traen 2 o 3).";
  } else {
    verdict = "bien";
    summary = "Con los valores leídos por porción, es una opción razonable para incluir dentro de tu alimentación.";
    suggestion = protein !== null && protein >= 8
      ? "Buen aporte de proteína por porción para mantenerte saciada o saciado."
      : "Si es un snack, puedes acompañarlo con fruta, yogur o proteína para llenar más.";
  }

  const servingMatch = clean.match(/(?:porci[oó]n|serving\s*size)\s*[:.]?\s*([^\n]{3,36})/i);
  const confidence: VisionResult["confidence"] =
    mainRes.data.confidence >= 68 && [calories, sugar, sodium].filter((v) => v !== null).length >= 2
      ? "media"
      : "baja";

  return {
    kind: "label",
    engine: "ocr-local",
    name: hasAnyMetric ? "Etiqueta leída por OCR" : "Etiqueta poco legible",
    verdict,
    summary,
    visible,
    missing: calories === null ? "No se detectaron calorías con claridad; puedes ajustar abajo si lo deseas." : "Verifica el número de porciones por envase.",
    caution,
    suggestion,
    calories: calories !== null ? Math.round(calories) : null,
    protein: protein !== null ? Math.round(protein) : null,
    sugar: sugar !== null ? Math.round(sugar) : null,
    sodium: sodium !== null ? Math.round(sodium) : null,
    serving: servingMatch ? servingMatch[1].trim() : "Por porción de la etiqueta",
    confidence,
    ocrExcerpt: clean.slice(0, 200),
  };
}

/** Inspección visual local honesta de color/zonas + componentes marcados del plato (sin servidor). */
function analyzePlateLocally(image: string, selectedPlate: string[]): Promise<VisionResult> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const size = 96;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      let greenPct = 0;
      let produceWarmPct = 0;
      let goldenBrownPct = 0;
      let lightNeutralPct = 0;
      let avgBrightness = 140;

      if (ctx) {
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let sampled = 0;
        let brightSum = 0;
        // Analizar zona central (donde suele estar el plato)
        for (let y = 12; y < size - 12; y += 1) {
          for (let x = 12; x < size - 12; x += 1) {
            const idx = (y * size + x) * 4;
            const r = data[idx] / 255;
            const g = data[idx + 1] / 255;
            const b = data[idx + 2] / 255;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const d = max - min;
            const s = max === 0 ? 0 : d / max;
            const v = max;
            let h = 0;
            if (d > 0) {
              if (max === r) h = 60 * (((g - b) / d) % 6);
              else if (max === g) h = 60 * ((b - r) / d + 2);
              else h = 60 * ((r - g) / d + 4);
              if (h < 0) h += 360;
            }
            brightSum += v * 255;
            sampled += 1;

            if (s > 0.22 && v > 0.16 && h >= 68 && h <= 165) greenPct += 1;
            else if (s > 0.34 && v > 0.25 && ((h >= 0 && h <= 24) || h >= 338)) produceWarmPct += 1;
            else if (s > 0.28 && v > 0.2 && v < 0.85 && h > 24 && h < 58) goldenBrownPct += 1;
            else if (s < 0.16 && v > 0.72) lightNeutralPct += 1;
          }
        }
        if (sampled > 0) {
          greenPct = Math.round((greenPct / sampled) * 100);
          produceWarmPct = Math.round((produceWarmPct / sampled) * 100);
          goldenBrownPct = Math.round((goldenBrownPct / sampled) * 100);
          lightNeutralPct = Math.round((lightNeutralPct / sampled) * 100);
          avgBrightness = Math.round(brightSum / sampled);
        }
      }

      const detectedGreen = greenPct >= 9;
      const detectedFresh = produceWarmPct >= 6;
      const heavyGolden = goldenBrownPct >= 34;
      const tooDark = avgBrightness < 45;

      const selectedParts = PLATE_PARTS.filter((part) => selectedPlate.includes(part.id));
      const hasProtein = selectedPlate.includes("pr");
      const hasVeg = selectedPlate.includes("vg") || detectedGreen;
      const hasExtra = selectedPlate.includes("ex");
      const estCalories = selectedParts.length
        ? selectedParts.reduce((sum, part) => sum + part.k, 0)
        : 420;
      const estProtein = selectedParts.length
        ? selectedParts.reduce((sum, part) => sum + part.p, 0)
        : 20;

      const visible: string[] = [];
      if (detectedGreen) visible.push(`Tonos verdes frescos (~${greenPct}% del centro)`);
      if (detectedFresh) visible.push(`Tonos rojos/naranja tipo tomate, fruta o zanahoria (~${produceWarmPct}%)`);
      if (goldenBrownPct >= 14) visible.push(`Tonos dorados/cocidos (~${goldenBrownPct}%)`);
      if (selectedParts.length) visible.push(...selectedParts.map((p) => p.n));

      if (tooDark) {
        resolve({
          kind: "plate",
          engine: "visual-local",
          name: "Foto muy oscura",
          verdict: "sin_datos",
          summary: "La imagen tiene poca luz para evaluar bien el plato.",
          visible: [],
          missing: "Toma la foto cerca de una ventana o con buena luz para distinguir mejor cada alimento.",
          caution: "Con poca luz no es posible estimar porciones ni ingredientes.",
          suggestion: "Si quieres reconocimiento exacto de cada alimento (ej. pollo, arroz, frijoles), conecta Gemini IA gratis arriba.",
          calories: null,
          protein: null,
          sugar: null,
          sodium: null,
          serving: "Plato fotografiado",
          confidence: "baja",
        });
        return;
      }

      let verdict: VisionVerdict = "bien";
      if (hasExtra || (!hasVeg && heavyGolden) || (!hasProtein && !hasVeg)) verdict = "ajustar";
      else if (!hasProtein || !hasVeg) verdict = "ajustar";

      resolve({
        kind: "plate",
        engine: "visual-local",
        name: "Revisión visual rápida del plato",
        verdict,
        summary:
          verdict === "bien"
            ? "Se aprecia un buen contraste visual y equilibrio con los grupos marcados en tu plato."
            : !hasVeg
              ? "Se ven pocos tonos verdes o vegetales frescos en la foto. Sumar ensalada o verdura mejora la saciedad."
              : hasExtra
                ? "Marcaste fritura, extra o bebida dulce: puedes moderar esa parte para un mejor balance."
                : "Falta reforzar la porción de proteína magra para sostener tu energía y evitar antojos.",
        visible: visible.length ? visible : ["Composición neutra — marca abajo qué incluye tu plato"],
        missing: !hasVeg
          ? "Suma ½ plato de ensalada fresca (espinaca, pepino, tomate o brócoli)."
          : !hasProtein
            ? "Agrega una proteína magra (huevo, pollo, atún, pescado, queso o lentejas)."
            : "¡Buen balance! Acompaña con agua o té sin azúcar.",
        caution: hasExtra
          ? "Deja la mitad de la harina extra, evita bebida azucarada o elige agua con limón."
          : heavyGolden
            ? "Abundan tonos dorados/tostados: si hay frituras o doble harina, modera la porción."
            : lightNeutralPct > 45
              ? "Revisa que la harina blanca (arroz/pasta/pan) no ocupe más de ¼ del plato."
              : "Para identificar cada ingrediente exacto automáticamente, activa Gemini IA (gratis).",
        suggestion: estProtein < 22
          ? "En tu próxima pausa, prioriza un snack con proteína (yogur griego o huevo)."
          : "Buena base para tu jornada. Come despacio y escucha tu saciedad.",
        calories: estCalories,
        protein: estProtein,
        sugar: null,
        sodium: null,
        serving: "Estimación orientativa (revisa los componentes marcados)",
        confidence: "baja",
      });
    };
    img.onerror = () => {
      resolve({
        kind: "plate",
        engine: "visual-local",
        name: "No se pudo leer la imagen",
        verdict: "sin_datos",
        summary: "Intenta subir otra foto en formato JPG o PNG.",
        visible: [],
        missing: "Sube una foto nítida desde arriba.",
        caution: "Sin datos suficientes.",
        suggestion: "También puedes usar la revisión rápida por componentes.",
        calories: null,
        protein: null,
        sugar: null,
        sodium: null,
        serving: "Sin lectura",
        confidence: "baja",
      });
    };
    img.src = image;
  });
}

export async function analyzeFoodImage(
  kind: VisionKind,
  image: string,
  allergies: string,
  options: { extraImage?: string; selectedPlate?: string[]; onProgress?: (label: string) => void } = {},
): Promise<VisionResult> {
  const { extraImage = "", selectedPlate = [], onProgress } = options;

  // 1. Si el usuario guardó su propia clave gratuita de Google Gemini, usarla directo.
  const directKey = getSavedGeminiKey();
  if (directKey) {
    onProgress?.("Analizando tu foto con Gemini IA…");
    return analyzeWithDirectGemini(directKey, kind, image, allergies, extraImage);
  }

  // 2. Si existe un servidor IA configurado (Cloudflare Pages, VITE_AI_API_URL o URL propia), usarlo.
  const url = aiEndpoint();
  if (url) {
    onProgress?.("Enviando foto al servidor Gemini IA…");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 35000);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, image, extraImage: kind === "label" ? extraImage : "", allergies: allergies.slice(0, 180) }),
        signal: controller.signal,
      });
      if (response.ok) {
        return normalizeRemoteResult(kind, "gemini-server", await response.json());
      }
      if (response.status === 429) {
        throw new Error("La IA está ocupada. Espera unos segundos e inténtalo de nuevo.");
      }
      // Si el servidor aún no tiene GEMINI_API_KEY (503/404), caer limpiamente al motor local.
      if (![404, 503].includes(response.status)) {
        throw new Error("El servidor IA no pudo analizar la foto. Probando mejor luz o revisa tu clave.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error("El servidor tardó demasiado. Inténtalo de nuevo.");
      }
      if (error instanceof Error && /ocupada|no pudo analizar/i.test(error.message)) throw error;
      // Red/404/503: degradar al motor local sin bloquear al usuario.
    } finally {
      window.clearTimeout(timeout);
    }
  }

  // 3. Motor local inmediato (sin servidor ni clave): OCR real para etiquetas, inspección visual para platos.
  if (kind === "label") {
    return analyzeLabelWithLocalOcr(image, extraImage, allergies, onProgress);
  }
  onProgress?.("Evaluando colores, luz y balance del plato…");
  return analyzePlateLocally(image, selectedPlate);
}

export type ManualLabel = { product: string; calories: string; sugar: string; sodium: string; ingredients: string };

export function reviewManualLabel(fields: ManualLabel, allergies: string): VisionResult {
  const calories = Number(fields.calories);
  const sugar = Number(fields.sugar);
  const sodium = Number(fields.sodium);
  const matching = allergies.trim() ? findAllergyMatches(fields.ingredients, allergies) : [];
  const hasEnoughInfo = fields.calories !== "" || fields.sugar !== "" || fields.sodium !== "" || fields.ingredients.trim().length > 0;
  const missingAllergenInfo = Boolean(allergies.trim()) && fields.ingredients.trim().length === 0;
  const highSugar = fields.sugar !== "" && sugar >= 12;
  const highSodium = fields.sodium !== "" && sodium >= 500;
  const verdict: VisionVerdict = matching.length
    ? "precaucion"
    : !hasEnoughInfo || missingAllergenInfo
      ? "sin_datos"
      : highSugar || highSodium
        ? "ajustar"
        : "bien";

  return {
    kind: "label",
    engine: "manual",
    name: fields.product.trim() || "Producto revisado",
    verdict,
    summary: matching.length
      ? `Los ingredientes incluyen ${matching.join(", ")}, señalado en tus alergias.`
      : missingAllergenInfo
        ? "No se pueden descartar tus alergias sin la lista de ingredientes."
        : !hasEnoughInfo
          ? "Faltan datos de la etiqueta para orientar la decisión."
          : highSugar || highSodium
            ? "Tiene azúcar o sodio elevados por porción; conviene moderar o buscar alternativa."
            : "Con los datos escritos, puede encajar bien según la porción y tu contexto.",
    visible: fields.ingredients.trim() ? [fields.ingredients.trim().slice(0, 180)] : [],
    missing: missingAllergenInfo
      ? "Copia la lista de ingredientes antes de considerar consumirlo."
      : !hasEnoughInfo
        ? "Añade calorías, azúcar, sodio o ingredientes por porción."
        : "Comprueba cuántas porciones trae el paquete completo.",
    caution: matching.length
      ? "No lo consumas si tienes alergia confirmada a ese ingrediente; revisa el envase original."
      : "Revisión manual basada únicamente en los números ingresados.",
    suggestion: highSugar
      ? "Considera una versión sin azúcar añadida o agua/fruta natural."
      : highSodium
        ? "Equilibra con agua y comidas frescas bajas en sal el resto del día."
        : "Observa el tamaño real de la porción y cómo te sienta.",
    calories: fields.calories !== "" && Number.isFinite(calories) && calories >= 0 ? Math.round(calories) : null,
    protein: null,
    sugar: fields.sugar !== "" && Number.isFinite(sugar) && sugar >= 0 ? Math.round(sugar) : null,
    sodium: fields.sodium !== "" && Number.isFinite(sodium) && sodium >= 0 ? Math.round(sodium) : null,
    serving: "Por porción indicada en la etiqueta",
    confidence: "media",
  };
}
