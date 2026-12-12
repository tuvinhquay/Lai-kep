import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.ts";

const env = {
  FIREBASE_PROJECT_ID: "q-bot-fx-c1d1e",
  ALLOWED_ORIGINS: "https://app.example,capacitor://localhost,https://localhost",
  ASSETS: { fetch: async () => new Response("app asset", { status: 200 }) },
};

test("health endpoint is public and never exposes the Gemini secret", async () => {
  const response = await worker.fetch(new Request("https://worker.example/api/health"), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    service: "lai-kep-dola-api",
    geminiConfigured: false,
  });
});

test("health endpoint returns only a boolean when Gemini is configured", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/api/health"),
    { ...env, GEMINI_API_KEY: "must-not-be-returned" },
  );
  const body = await response.json() as Record<string, unknown>;
  assert.equal(body.geminiConfigured, true);
  assert.equal(JSON.stringify(body).includes("must-not-be-returned"), false);
});

test("CORS rejects an untrusted browser origin", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/api/health", { headers: { Origin: "https://evil.example" } }),
    env,
  );
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "origin_not_allowed" });
});

test("CORS preflight accepts only configured origins", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/api/dola/chat", {
      method: "OPTIONS",
      headers: { Origin: "https://app.example", "Access-Control-Request-Method": "POST" },
    }),
    env,
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://app.example");
});

test("chat endpoint rejects missing Firebase bearer token", async () => {
  const response = await worker.fetch(
    new Request("https://worker.example/api/dola/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Xin chào", financialSnapshot: {} }),
    }),
    env,
  );
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
});

test("static GET requests are passed through to Workers Assets", async () => {
  const response = await worker.fetch(new Request("https://worker.example/"), env);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "app asset");
});
