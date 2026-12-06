import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequestOptions } from "../functions/api/analyze.js";

const endpoint = "https://miritual.pages.dev/api/analyze";
const request = (payload, origin = "https://miritual.pages.dev") => new Request(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: origin },
  body: JSON.stringify(payload),
});

test("no exposed provider key when AI is unconfigured", async () => {
  const response = await onRequestPost({ request: request({ kind: "plate", image: "data:image/jpeg;base64,Zm9v" }), env: {} });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "AI not configured" });
});

test("rejects invalid and cross-origin image requests", async () => {
  const env = { GEMINI_API_KEY: "test-key" };
  const invalid = await onRequestPost({ request: request({ kind: "label", image: "https://example.com/image.jpg" }), env });
  assert.equal(invalid.status, 400);
  const forbidden = await onRequestPost({ request: request({ kind: "plate", image: "data:image/jpeg;base64,Zm9v" }, "https://other.example"), env });
  assert.equal(forbidden.status, 403);
  const invalidJson = await onRequestPost({ request: request(null), env });
  assert.equal(invalidJson.status, 400);
});

test("forwards only the selected image and returns structured advice", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.match(url, /gemini-3\.5-flash-lite:generateContent$/);
      assert.equal(options.headers["x-goog-api-key"], "private-test-key");
      const upstream = JSON.parse(options.body);
      assert.equal(upstream.contents[0].parts[1].inlineData.data, "Zm9v");
      assert.equal(upstream.generationConfig.responseMimeType, "application/json");
      assert.ok(upstream.generationConfig.responseSchema.required.includes("verdict"));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ name: "Plato con verduras", verdict: "bien", summary: "Se ven vegetales.", visible: ["verduras"] }) }] } }] }), { status: 200 });
    };
    const response = await onRequestPost({ request: request({ kind: "plate", image: "data:image/jpeg;base64,Zm9v" }), env: { GEMINI_API_KEY: "private-test-key" } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://miritual.pages.dev");
    assert.equal((await response.json()).verdict, "bien");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("allows the configured Capacitor origin for native requests", () => {
  const preflight = onRequestOptions({ request: new Request(endpoint, { method: "OPTIONS", headers: { Origin: "capacitor://localhost" } }), env: { ALLOWED_ORIGINS: "capacitor://localhost,https://localhost" } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "capacitor://localhost");
});

test("forwards optional ingredients photo and enforces allergy precaution", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (_url, options) => {
      const upstream = JSON.parse(options.body);
      assert.equal(upstream.contents[0].parts.length, 3);
      assert.equal(upstream.contents[0].parts[2].inlineData.data, "YmFy");
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ name: "Galletas", verdict: "bien", summary: "Lectura ok", visible: ["harina", "leche entera"] }) }] } }] }), { status: 200 });
    };
    const response = await onRequestPost({
      request: request({ kind: "label", image: "data:image/jpeg;base64,Zm9v", extraImage: "data:image/png;base64,YmFy", allergies: "leche" }),
      env: { GEMINI_API_KEY: "private-test-key" },
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.verdict, "precaucion");
    assert.match(body.caution, /leche/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("falls back to gemini-2.5-flash-lite if primary model returns 404", async () => {
  const originalFetch = globalThis.fetch;
  const called = [];
  try {
    globalThis.fetch = async (url) => {
      called.push(url);
      if (url.includes("gemini-3.5-flash-lite")) {
        return new Response("not found", { status: 404 });
      }
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ name: "Ensalada", verdict: "bien", summary: "Fresca", visible: ["lechuga"] }) }] } }] }),
        { status: 200 },
      );
    };
    const response = await onRequestPost({
      request: request({ kind: "plate", image: "data:image/jpeg;base64,Zm9v" }),
      env: { GEMINI_API_KEY: "private-test-key" },
    });
    assert.equal(response.status, 200);
    assert.equal(called.length, 2);
    assert.match(called[1], /gemini-2\.5-flash-lite/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("supports AQ. Vertex AI Express fallback when AI Studio returns 403", async () => {
  const originalFetch = globalThis.fetch;
  const called = [];
  try {
    globalThis.fetch = async (url) => {
      called.push(url);
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response("forbidden", { status: 403 });
      }
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ name: "Pollo y arroz", verdict: "bien", summary: "Equilibrado", visible: ["pollo", "arroz"], calories: 480, protein: 36, carbs: 45, fat: 12 }) }] } }] }),
        { status: 200 },
      );
    };
    const response = await onRequestPost({
      request: request({ kind: "plate", image: "data:image/jpeg;base64,Zm9v" }),
      env: { GEMINI_API_KEY: "AQ.example-test-token-only" },
    });
    assert.equal(response.status, 200);
    assert.ok(called.some((u) => u.includes("aiplatform.googleapis.com")));
    const body = await response.json();
    assert.equal(body.protein, 36);
    assert.equal(body.carbs, 45);
  } finally {
    globalThis.fetch = originalFetch;
  }
});