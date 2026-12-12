import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const fixture = (name) =>
  JSON.parse(
    readFileSync(
      new URL("../../../docs/fixtures/" + name + ".json", import.meta.url),
    ),
  );
const requestText = fixture("sample-request").request;
const token = "private-test-only-token-0123456789012";
const states = [
  "project-created",
  "project-analyzed",
  "clarification-pending",
  "clarification-approved",
  "risk-resolved",
  "baseline-approved",
].map(fixture);

async function setup(
  page,
  { revision = -1, stale = false, failAnalysis = false } = {},
) {
  let rev = revision;
  const calls = [],
    unexpected = [];
  await page.route("http://127.0.0.1:8000/**", async (route) => {
    const request = route.request(),
      method = request.method(),
      path = new URL(request.url()).pathname;
    const reply = (json, status = 200) => route.fulfill({ json, status });
    if (path === "/api/v1/auth/login") return reply({ access_token: token, account_id: "fixture" });
    if (path === "/health") return reply(fixture("health"));
    if (path === "/api/v1/sample") return reply(fixture("sample-request"));
    expect(request.headers().authorization).toBe("Bearer " + token);
    const body = request.postDataJSON();
    calls.push({ method, path, body });
    if (path === "/api/v1/projects") {
      if (method === "GET")
        return reply(
          rev < 0
            ? []
            : [
                {
                  ...fixture("project-list")[0],
                  revision: rev,
                  readiness: states[rev].readiness.score,
                },
              ],
        );
      if (method === "POST") {
        expect(body.request).toBe(requestText);
        rev = 0;
        return reply(states[rev], 201);
      }
    }
    const prefix = "/api/v1/projects/" + states[0].id;
    const suffix = path.slice(prefix.length);
    if (path.startsWith(prefix)) {
      if (method === "GET" && !suffix) return reply(states[rev]);
      if (method === "DELETE" && !suffix) {
        rev = -1;
        return route.fulfill({ status: 204 });
      }
      if (suffix === "/versions")
        return reply(fixture("versions").filter((v) => v.revision <= rev));
      if (suffix.startsWith("/versions/"))
        return reply(states[Number(suffix.split("/").pop())]);
      if (suffix === "/scope-check") {
        expect(body).toEqual({ proposed: ["Add payment gateway"] });
        return reply(fixture("scope-comparison"));
      }
      if (suffix === "/export")
        return route.fulfill({
          contentType: "text/markdown",
          body: readFileSync(
            new URL(
              "../../../docs/fixtures/export-example.md",
              import.meta.url,
            ),
            "utf8",
          ),
        });
      if (suffix === "/analyze" && failAnalysis) {
        failAnalysis = false;
        return reply({ detail: "Analysis service offline" }, 503);
      }
      if (stale) {
        stale = false;
        rev++;
        return reply(fixture("stale-revision-error"), 409);
      }
      const actions = [
        "/analyze",
        "/clarifications",
        "/clarifications/approve",
        "/risks/resolve",
        "/baseline",
      ];
      if (method === "POST" && suffix === actions[rev]) {
        expect(body.expected_revision).toBe(rev);
        if (rev === 1) {
          expect(body.answer).toBe(states[2].clarifications[0].answer);
          expect(body.question_id).toBe(states[1].questions[0].id);
        }
        if (rev === 2) {
          expect(body.client_confirmed).toBe(true);
          expect(body.clarification_id).toBe(states[2].clarifications[0].id);
        }
        if (rev === 3) expect(body.risk_id).toBe(states[3].risks[0].id);
        return reply(states[++rev]);
      }
    }
    unexpected.push(method + " " + path);
    return reply({ detail: "Unexpected test route" }, 404);
  });
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill("fixture@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Saved projects" }),
  ).toBeVisible();
  return { calls, unexpected };
}
const nav = (page, name) =>
  page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
const open = (page) =>
  page.getByRole("button", { name: "Sample website", exact: true }).click();
test("sample request through approved scope, snapshots, export and deletion", async ({
  page,
}) => {
  const { unexpected } = await setup(page);
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project title").fill("Sample website");
  await page.getByRole("button", { name: "Use synthetic sample" }).click();
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("button", { name: "Analyze request" }).click();
  await expect(page.locator("mark")).toHaveText("Build a five-page website");
  await nav(page, "Readiness");
  await expect(page.locator(".bigScore")).toHaveText("40%");
  await nav(page, "Clarifications");
  await page
    .getByLabel("Client answer", { exact: true })
    .first()
    .fill(states[2].clarifications[0].answer);
  await page
    .getByRole("button", { name: "Record pending answer" })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "Approve answer" }),
  ).toBeDisabled();
  await nav(page, "Project brief");
  await expect(page.locator(".briefDocument")).not.toContainText(
    "Deliver by 20",
  );
  await nav(page, "Readiness");
  await expect(page.locator(".bigScore")).toHaveText("40%");
  await nav(page, "Clarifications");
  await page.getByRole("checkbox", { name: /I confirm/ }).check();
  await page.getByRole("button", { name: "Approve answer" }).click();
  await expect(
    page.getByText("Approved answer", { exact: true }),
  ).toBeVisible();
  await nav(page, "Readiness");
  await expect(page.locator(".bigScore")).toHaveText("45%");
  await expect(
    page.getByRole("button", { name: "Review risks" }),
  ).toBeVisible();
  await nav(page, "Requirement analysis");
  await page
    .locator(".entry")
    .filter({
      has: page.getByRole("heading", { name: "Deadline", exact: true }),
    })
    .getByRole("button")
    .click();
  await expect(page.locator("#source")).toContainText(
    "Approved client clarification",
  );
  await expect(page.locator("#source mark")).toHaveCount(0);
  await nav(page, "Decision impact map");
  await expect(page.getByLabel("Inspect relationship")).toBeVisible();
  await nav(page, "Risk review");
  await page
    .getByLabel("Resolution note")
    .fill("Deadline confirmed with the client.");
  await page.getByRole("button", { name: "Resolve after review" }).click();
  await expect(page.getByText(/Critical · Blocker · Resolved/)).toBeVisible();
  await nav(page, "Version history");
  await page.getByRole("button", { name: "Review baseline approval" }).click();
  await page
    .getByRole("button", { name: "Approve baseline", exact: true })
    .click();
  await page.getByLabel("Compare with").selectOption("proposed");
  await page
    .getByLabel("Proposed statements", { exact: false })
    .fill("Add payment gateway");
  await page.getByRole("button", { name: "Compare scope" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: /^Add payment gateway$/ }),
  ).toBeVisible();
  await page.getByLabel("Earlier snapshot").selectOption("2");
  await page.getByLabel("Later snapshot").selectOption("3");
  await expect(page.getByText("Later · 45%")).toBeVisible();
  await nav(page, "Project brief");
  await expect(page.locator(".briefDocument")).toContainText("Deliver by 20");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Markdown" }).click();
  expect((await download).suggestedFilename()).toBe("Sample website.md");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("aside")).toBeHidden();
  await expect(page.locator(".briefDocument")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await nav(page, "Projects");
  await page.getByRole("button", { name: "Delete Sample website" }).click();
  await page
    .getByRole("button", { name: "Delete project permanently" })
    .click();
  await expect(page.getByText("Your workspace is ready.")).toBeVisible();
  expect(unexpected).toEqual([]);
});
test("409 reloads state, retains draft and waits for review", async ({
  page,
}) => {
  const { calls } = await setup(page, { revision: 1, stale: true });
  await open(page);
  await nav(page, "Project brief");
  await page.getByRole("button", { name: "Edit title and notes" }).click();
  await page.getByLabel("User notes", { exact: true }).fill("Private draft");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("button", { name: "I reviewed this revision" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("textbox", { name: "User notes", exact: true }),
  ).toHaveValue("Private draft");
  expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
});
test("service failure permits explicit retry without fabricated results", async ({
  page,
}) => {
  await setup(page, { revision: 0, failAnalysis: true });
  await open(page);
  await page.getByRole("button", { name: "Analyze request" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Analysis is unavailable",
  );
  await expect(page.locator("mark")).toHaveCount(0);
  await page.getByRole("button", { name: "Analyze request" }).click();
  await expect(page.locator("mark")).toBeVisible();
});
test("mobile keyboard navigation, theme and opt-in tab recovery", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await setup(page);
  await page.getByLabel("Recover drafts in this tab").check();
  await page.getByRole("button", { name: "New project" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Project title").fill("Mobile draft");
  await nav(page, "Projects");
  await page.getByRole("button", { name: "New project" }).click();
  await expect(page.getByLabel("Project title")).toHaveValue("Mobile draft");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Use light theme" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Project title")).toHaveValue("Mobile draft");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    await page.evaluate(
      (token) => JSON.stringify(sessionStorage).includes(token),
      token,
    ),
  ).toBe(true);
});

test("withdrawal submits the pending ID and renders the returned state", async ({
  page,
}) => {
  await setup(page, { revision: 2 });
  const pending = states[2].clarifications[0];
  const withdrawn = structuredClone(states[2]);
  withdrawn.revision = 3;
  withdrawn.clarifications[0].status = "withdrawn";
  await page.route(
    "**/clarifications/" + pending.id + "/withdraw",
    async (route) => {
      expect(route.request().postDataJSON()).toEqual({ expected_revision: 2 });
      await route.fulfill({ json: withdrawn });
    },
  );
  await open(page);
  await nav(page, "Clarifications");
  await page.getByRole("button", { name: "Withdraw answer" }).click();
  await expect(
    page.getByText("Withdrawn answer", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Approve answer" }),
  ).toHaveCount(0);
  await nav(page, "Readiness");
  await expect(page.locator(".bigScore")).toHaveText("40%");
});

test("review views fit small and tablet screens and edits retain note provenance", async ({
  page,
}) => {
  await setup(page, { revision: 3 });
  await open(page);
  for (const width of [375, 768]) {
    await page.setViewportSize({ width, height: 900 });
    for (const section of [
      "Requirement analysis",
      "Readiness",
      "Clarifications",
      "Decision impact map",
      "Project brief",
      "Version history",
    ]) {
      await nav(page, section);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
  await nav(page, "Project brief");
  const edited = structuredClone(states[3]);
  edited.title = edited.brief.title = "Edited title";
  edited.notes = edited.brief.user_notes = "Manual suggestion";
  edited.revision = 4;
  await page.route("**/projects/" + edited.id + "/brief", async (route) => {
    expect(route.request().method()).toBe("PATCH");
    expect(route.request().postDataJSON()).toEqual({
      expected_revision: 3,
      title: edited.title,
      notes: edited.notes,
    });
    await route.fulfill({ json: edited });
  });
  await page.getByRole("button", { name: "Edit title and notes" }).click();
  await page.getByLabel("Brief title").fill(edited.title);
  await page.getByRole("textbox", { name: "User notes" }).fill(edited.notes);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".briefDocument")).toContainText(edited.notes);
  await expect(
    page.locator(".briefDocument section").first(),
  ).not.toContainText(edited.notes);
});
