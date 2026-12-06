const text = { type: "STRING" };
const number = { type: "NUMBER" };
const MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite"];

const responseSchema = {
  type: "OBJECT",
  properties: {
    name: text,
    verdict: { type: "STRING", enum: ["bien", "ajustar", "precaucion", "sin_datos"] },
    summary: text,
    visible: { type: "ARRAY", items: text },
    missing: text,
    caution: text,
    suggestion: text,
    calories: number,
    protein: number,
    carbs: number,
    fat: number,
    sugar: number,
    sodium: number,
    serving: text,
    confidence: { type: "STRING", enum: ["alta", "media", "baja"] },
  },
  required: ["name", "verdict", "summary", "visible", "missing", "caution", "suggestion", "calories", "sugar", "sodium", "serving", "confidence"],
};

function respond(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    },
  });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return "";
  const allowed = new Set([
    new URL(request.url).origin,
    ...(env.ALLOWED_ORIGINS || "").split(",").map((entry) => entry.trim()).filter(Boolean),
  ]);
  return allowed.has(origin) ? origin : null;
}

export function onRequestOptions({ request, env }) {
  const origin = allowedOrigin(request, env);
  if (origin === null) return respond({ error: "Origin not allowed" }, 403, "");
  return new Response(null, {
    status: 204,
    headers: {
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "3600",
      Vary: "Origin",
    },
  });
}

export function buildVisionPrompt(kind, allergies) {
  if (kind === "plate") {
    return `Eres un nutricionista informativo y cálido. Observa con detalle SOLO la imagen del plato o bebida.
1. Identifica cada alimento o bebida VISIBLE y colócalos en "visible".
2. Evalúa si el plato está equilibrado: en "verdict" usa "bien" si tiene buen balance (proteína + vegetales/fibra + porción moderada), "ajustar" si falta proteína o verdura o hay exceso de harinas/fritura/azúcar, "precaucion" si contiene claramente algo incompatible con las alergias declaradas (${allergies || "ninguna indicada"}), o "sin_datos" si la foto no es comida o está muy borrosa.
3. En "missing" di concretamente qué le hace falta sumar.
4. En "caution" di qué convendría reducir o dejar aparte (sin prohibiciones extremas ni lenguaje de culpa).
5. En "suggestion" da una idea práctica para complementar o elegir mejor la próxima vez.
6. Estima "calories" (kcal aproximadas), "protein" (g), "carbs" (g de carbohidratos) y "fat" (g de grasas) solo si la foto lo permite; si no, -1. "sugar" y "sodium" = -1. "serving" = "Plato o bebida fotografiada".
Responde en español claro, breve y realista, sin promesas médicas.`;
  }
  return `Eres un asistente informativo experto en tablas nutricionales, sellos frontales de advertencia (Colombia/LatAm) e ingredientes de alimentos y bebidas.
Extrae SOLO texto legible de las imágenes.
- En "visible" incluye únicamente ingredientes o sellos de advertencia que realmente se puedan leer.
- "calories" (kcal), "protein" (g), "carbs" (g), "fat" (g), "sugar" (g de azúcar) y "sodium" (mg) por porción: devuelve -1 si cada dato no se ve.
- "serving": porción visible o "No legible".
- Alergias declaradas por la persona: ${allergies || "ninguna indicada"}.
- Reglas de "verdict":
  * "precaucion": si algún ingrediente visible coincide con una alergia declarada (advierte claramente NO consumirlo si tiene esa alergia confirmada), o tiene múltiples sellos de exceso críticos (azúcar >= 22 g o sodio >= 800 mg por porción).
  * "sin_datos": si la foto es borrosa, no es una etiqueta o no permite leer datos clave. Nunca declares "seguro" algo ilegible.
  * "ajustar": si azúcar >= 10 g o sodio >= 400 mg por porción, o tiene edulcorantes/ultraprocesados frecuentes.
  * "bien": si los datos legibles son favorables y sin alertas de alergia; aclara que depende de la porción y el contexto.
No inventes números ni des autorización médica. Responde en español, directo, cálido y fácil de entender.`;
}

function resolveTargetUrls(model, apiKey, baseUrl) {
  const cleanBase = (baseUrl || "").trim().replace(/\/+$/, "");
  if (cleanBase) {
    if (cleanBase.includes("aiplatform.googleapis.com")) {
      const root = cleanBase.includes("/publishers/google") ? cleanBase : `${cleanBase}/v1beta1/publishers/google`;
      return [`${root}/models/${model}:generateContent`];
    }
    const root = /\/v1(beta|alpha)?$/i.test(cleanBase) ? cleanBase : `${cleanBase}/v1beta`;
    return [`${root}/models/${model}:generateContent`];
  }
  const studio = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const vertexExpress = `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${model}:generateContent`;
  // Google issues AQ.-prefixed keys for both AI Studio and Vertex AI Express Mode.
  return apiKey.startsWith("AQ.") ? [studio, vertexExpress] : [studio];
}

export async function runGeminiAnalysis({ apiKey, kind, match, extraMatch, allergies, preferredModel, baseUrl = "" }) {
  const prompt = buildVisionPrompt(kind, allergies);
  const models = preferredModel ? [preferredModel, ...MODELS.filter((m) => m !== preferredModel)] : MODELS;
  const parts = [
    { text: prompt },
    { inlineData: { mimeType: `image/${match[1]}`, data: match[2] } },
    ...(extraMatch ? [{ inlineData: { mimeType: `image/${extraMatch[1]}`, data: extraMatch[2] } }] : []),
  ];

  let lastStatus = 502;
  for (const model of models) {
    const urls = resolveTargetUrls(model, apiKey, baseUrl);
    for (const url of urls) {
      const gemini = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0.2, maxOutputTokens: 900 },
        }),
      });
      if (gemini.ok) {
        const envelope = await gemini.json();
        const resultText = envelope?.candidates?.[0]?.content?.parts?.find((part) => typeof part.text === "string")?.text;
        if (!resultText) return { status: 502, body: { error: "No analysis returned" } };
        const data = JSON.parse(resultText);
        if (!data || !["bien", "ajustar", "precaucion", "sin_datos"].includes(data.verdict)) {
          return { status: 502, body: { error: "Malformed analysis" } };
        }
        if (kind === "label" && allergies) {
          const visible = Array.isArray(data.visible) ? data.visible.join(" ").toLocaleLowerCase("es") : "";
          const matches = allergies
            .toLocaleLowerCase("es")
            .split(/[,;]+/)
            .map((item) => item.trim())
            .filter((item) => item.length > 2 && visible.includes(item));
          if (matches.length) {
            data.verdict = "precaucion";
            data.caution = `Los ingredientes visibles mencionan ${matches.join(", ")}. Si tienes una alergia confirmada, no lo consumas y verifica la etiqueta original.`;
          } else if (!visible && data.verdict === "bien") {
            data.verdict = "sin_datos";
            data.caution = "No se pudieron confirmar los ingredientes para revisar tus alergias. Verifica la etiqueta original.";
          }
        }
        return { status: 200, body: { ...data, model } };
      }
      lastStatus = gemini.status;
      // Retry next endpoint only on auth/host mismatch (401/403/404).
      if (![401, 403, 404].includes(gemini.status)) break;
    }
    if (![400, 401, 403, 404].includes(lastStatus)) break;
  }
  return { status: lastStatus === 429 ? 429 : 502, body: { error: lastStatus === 429 ? "Rate limited" : "AI request failed" } };
}

export async function onRequestPost({ request, env }) {
  const origin = allowedOrigin(request, env);
  if (origin === null) return respond({ error: "Origin not allowed" }, 403, "");
  if (!env.GEMINI_API_KEY) return respond({ error: "AI not configured" }, 503, origin);
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 5600000) return respond({ error: "Image too large" }, 413, origin);

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 5600000) return respond({ error: "Image too large" }, 413, origin);
    input = JSON.parse(raw);
  } catch {
    return respond({ error: "Invalid JSON" }, 400, origin);
  }

  if (!input || typeof input !== "object") return respond({ error: "Invalid request" }, 400, origin);
  const { kind, image, extraImage } = input;
  if (!["plate", "label"].includes(kind) || typeof image !== "string") return respond({ error: "Invalid request" }, 400, origin);
  const match = image.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || match[2].length > 2600000) return respond({ error: "Invalid image" }, 400, origin);
  let extraMatch = null;
  if (kind === "label" && typeof extraImage === "string" && extraImage.trim()) {
    extraMatch = extraImage.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!extraMatch || extraMatch[2].length > 2600000) return respond({ error: "Invalid extra image" }, 400, origin);
  }
  const allergies = typeof input.allergies === "string" ? input.allergies.slice(0, 180).replace(/[<>]/g, "") : "";

  try {
    const result = await runGeminiAnalysis({
      apiKey: env.GEMINI_API_KEY,
      kind,
      match,
      extraMatch,
      allergies,
      preferredModel: env.GEMINI_MODEL || "",
      baseUrl: env.GEMINI_BASE_URL || "",
    });
    return respond(result.body, result.status, origin);
  } catch {
    return respond({ error: "AI unavailable" }, 502, origin);
  }
}
