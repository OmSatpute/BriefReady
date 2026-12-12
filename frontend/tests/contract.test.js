import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { client, projectPath } from "../src/lib/api.js";
import { briefText, evidenceParts, snapshotChanges } from "../src/lib/model.js";

const fixture = (name) =>
  JSON.parse(
    readFileSync(
      new URL("../../docs/fixtures/" + name + ".json", import.meta.url),
    ),
  );
const analyzed = fixture("project-analyzed");
const pending = fixture("clarification-pending");
const approved = fixture("clarification-approved");
test("evidence uses Unicode code points and an exclusive end", () => {
  const item = {
    ...analyzed.requirements[0],
    evidence: "dé",
    evidence_span: { start: 2, end: 4, offset_unit: "unicode_code_point" },
  };
  assert.deepEqual(evidenceParts("🌱 dé!", item), ["🌱 ", "dé", "!"]);
  assert.equal(evidenceParts("🌱 de!", item), null);
  assert.equal(
    evidenceParts("🌱 dé!", { ...item, origin: "client_clarification" }),
    null,
  );
  assert.equal(
    evidenceParts("🌱 dé!", {
      ...item,
      evidence_span: { start: -1, end: 3, offset_unit: "unicode_code_point" },
    }),
    null,
  );
  for (const r of analyzed.requirements)
    assert.equal(
      evidenceParts(analyzed.original_request, r)?.[1] ?? null,
      r.evidence,
    );
});
test("pending answer stays outside brief until approval, blocker survives approval", () => {
  assert.doesNotMatch(briefText(pending), /Deliver by 20/);
  assert.match(briefText(approved), /Deliver by 20/);
  assert.equal(pending.readiness.score, analyzed.readiness.score);
  assert.deepEqual(
    approved.readiness.critical_blockers,
    pending.readiness.critical_blockers,
  );
  assert.ok(
    snapshotChanges(pending, approved).some(
      (c) => c.field === "Readiness" && c.after === "45%",
    ),
  );
  assert.deepEqual(snapshotChanges(approved, approved), []);
});
test("client sends exact revision and bearer header only to private routes", async () => {
  const calls = [];
  const api = client(
    "http://127.0.0.1:8000/api/v1",
    "test-token",
    async (url, opts) => {
      calls.push([url, opts]);
      return Response.json({ ok: true });
    },
  );
  await api("/sample");
  await api("/health");
  await api(projectPath("a/b") + "/analyze", {
    method: "POST",
    body: { expected_revision: 0 },
  });
  assert.equal(calls[0][1].headers.Authorization, undefined);
  assert.equal(calls[1][0], "http://127.0.0.1:8000/health");
  assert.equal(
    calls[2][0],
    "http://127.0.0.1:8000/api/v1/projects/a%2Fb/analyze",
  );
  assert.equal(calls[2][1].headers.Authorization, "Bearer test-token");
  assert.equal(calls[2][1].body, '{"expected_revision":0}');
  assert.throws(
    () => client("http://public.example/api/v1", "test-token"),
    /HTTPS/,
  );
});
for (const status of [401, 404, 409, 422, 502, 503])
  test("preserves HTTP " + status + " for recovery", async () => {
    const api = client("https://backend.example/api/v1", "token", async () =>
      Response.json({ detail: "Example detail" }, { status }),
    );
    await assert.rejects(
      api("/projects"),
      (e) => e.status === status && e.message.includes("Example detail"),
    );
  });
test("export is plain text and deletion accepts 204", async () => {
  const api = client(
    "https://backend.example/api/v1",
    "token",
    async (url, opts) =>
      opts.method === "DELETE"
        ? new Response(null, { status: 204 })
        : new Response("# Project"),
  );
  assert.equal(
    await api("/projects/id/export", { format: "text" }),
    "# Project",
  );
  assert.equal(await api("/projects/id", { method: "DELETE" }), null);
});
