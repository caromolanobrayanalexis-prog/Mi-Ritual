/**
 * Servidor independiente de IA visual para Mi Ritual (Node.js 20+, cero dependencias extra).
 *
 * Uso local o en Render / Railway / Fly.io:
 *   GEMINI_API_KEY="tu_clave" ALLOWED_ORIGINS="http://localhost:5173,https://localhost,capacitor://localhost" node server/ai-server.mjs
 *
 * Endpoints:
 *   GET  /api/health   → verifica si el servidor está en línea y tiene GEMINI_API_KEY
 *   POST /api/analyze  → analiza foto de plato o etiqueta nutricional con Gemini Vision
 */
import http from "node:http";
import { onRequestOptions, onRequestPost } from "../functions/api/analyze.js";

const PORT = Number(process.env.PORT || 8787);
const env = {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "",
  GEMINI_BASE_URL: process.env.GEMINI_BASE_URL || "",
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173,https://localhost,capacitor://localhost",
};

const MAX_BYTES = 5_700_000;

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BYTES) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || `localhost:${PORT}`}`);

  if (url.pathname === "/api/health" && req.method === "GET") {
    const origin = req.headers.origin || "*";
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
    });
    res.end(JSON.stringify({ ok: true, aiReady: Boolean(env.GEMINI_API_KEY) }));
    return;
  }

  if (url.pathname !== "/api/analyze") {
    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
  }

  if (req.method === "OPTIONS") {
    const response = onRequestOptions({ request: new Request(url, { method: "OPTIONS", headers }), env });
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.writeHead(405, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    const body = await readBody(req);
    const webRequest = new Request(url, { method: "POST", headers, body });
    const response = await onRequestPost({ request: webRequest, env });
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(await response.text());
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "BODY_TOO_LARGE";
    res.writeHead(tooLarge ? 413 : 500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: tooLarge ? "Image too large" : "Server error" }));
  }
});

server.listen(PORT, () => {
  console.log(`Mi Ritual IA server escuchando en http://localhost:${PORT}/api/analyze (clave: ${env.GEMINI_API_KEY ? "OK" : "FALTA GEMINI_API_KEY"})`);
});
