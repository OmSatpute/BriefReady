import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

const python = resolve(process.platform === "win32" ? "../.venv/Scripts/python.exe" : "../.venv/bin/python");
const token = randomUUID();
const web = "http://127.0.0.1:18173";
const api = "http://127.0.0.1:18300";
const ai = "http://127.0.0.1:18301";

export default defineConfig({
  testDir: "./tests/integration",
  outputDir: "./test-results/integration",
  workers: 1,
  use: { baseURL: web },
  webServer: [
    { command: `"${python}" tests/integration/ai_fixture.py`, url: ai + "/health",
      env: { GEMINI_API_KEY: "synthetic-test-only", AI_TOKEN: token } },
    { command: `"${python}" -m uvicorn app.main:app --host 127.0.0.1 --port 18300`,
      cwd: "../backend", url: api + "/health",
      env: { AI_MODE: "http", AI_ENDPOINT: ai + "/analyze", AI_TOKEN: token,
             CORS_ORIGINS: web, DATABASE_URL: "sqlite:///file:integration?mode=memory&cache=shared&uri=true" } },
    { command: "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 18173",
      url: web, env: { VITE_API_BASE_URL: api + "/api/v1" } },
  ],
});
