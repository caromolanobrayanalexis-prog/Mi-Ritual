const text = { type: "STRING" };
const number = { type: "NUMBER" };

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
  const allowed = new Set([new URL(request.url).origin, ...(env.ALLOWED_ORIGINS || "").split(",").map((entry) => entry.trim()).filter(Boolean)]);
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

  const prompt = kind === "plate"
    ? "Eres un asistente informativo de alimentación. Observa SOLO la imagen del plato. Identifica alimentos VISIBLES, componentes que podrían faltar (p. ej. vegetales o proteína) y un ajuste razonable. No presupongas cantidad exacta, ingredientes ocultos ni enfermedades. calories es APROXIMADO solo si la foto lo permite; si no, -1. sugar y sodium = -1. serving = 'Plato fotografiado'. Si la foto no es de comida o es ambigua, verdict = sin_datos y confidence = baja. Nunca digas que una comida está prohibida. Responde en español, breve, cálido y sin promesas médicas."
    : `Eres un asistente informativo que lee etiquetas de alimentos y bebidas. Extrae SOLO texto legible de tabla e ingredientes; en visible incluye únicamente ingredientes que realmente se puedan leer, no el nombre del producto. calories por porción, sugar en g por porción y sodium en mg por porción: -1 si cada dato no se ve. serving debe ser la porción visible o 'No legible'. Alergias declaradas: ${allergies || "ninguna indicada"}. Si un ingrediente visible coincide con una alergia declarada, verdict = precaucion y advierte que NO lo consuma si tiene esa alergia confirmada. Si la etiqueta es borrosa o los ingredientes no son visibles, verdict = sin_datos; nunca digas 'seguro'. Con datos suficientes y sin alergias, si azúcar >= 15 g o sodio >= 600 mg por porción, verdict = ajustar; si no, verdict = bien, siempre con 'depende de tu porción y contexto'. No inventes datos ni des autorización médica. Responde en español y breve.`;

  try {
    const gemini = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType: `image/${match[1]}`, data: match[2] } },
            ...(extraMatch ? [{ inlineData: { mimeType: `image/${extraMatch[1]}`, data: extraMatch[2] } }] : []),
          ],
        }],
        generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0.2, maxOutputTokens: 850 },
      }),
    });
    if (!gemini.ok) return respond({ error: gemini.status === 429 ? "Rate limited" : "AI request failed" }, gemini.status === 429 ? 429 : 502, origin);
    const envelope = await gemini.json();
    const resultText = envelope?.candidates?.[0]?.content?.parts?.find((part) => typeof part.text === "string")?.text;
    if (!resultText) return respond({ error: "No analysis returned" }, 502, origin);
    const data = JSON.parse(resultText);
    if (!data || !["bien", "ajustar", "precaucion", "sin_datos"].includes(data.verdict)) return respond({ error: "Malformed analysis" }, 502, origin);
    if (kind === "label" && allergies) {
      const visible = Array.isArray(data.visible) ? data.visible.join(" ").toLocaleLowerCase("es") : "";
      const matches = allergies.toLocaleLowerCase("es").split(/[,;]+/).map((item) => item.trim()).filter((item) => item.length > 2 && visible.includes(item));
      if (matches.length) {
        data.verdict = "precaucion";
        data.caution = `Los ingredientes visibles mencionan ${matches.join(", ")}. Si tienes una alergia confirmada, no lo consumas y verifica la etiqueta original.`;
      } else if (!visible && data.verdict === "bien") {
        data.verdict = "sin_datos";
        data.caution = "No se pudieron confirmar los ingredientes para revisar tus alergias. Verifica la etiqueta original.";
      }
    }
    return respond(data, 200, origin);
  } catch {
    return respond({ error: "AI unavailable" }, 502, origin);
  }
}