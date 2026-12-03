#!/usr/bin/env node
/**
 * Dependency-free smoke test for the staff portal.
 *
 * Usage (with API and web running):
 *   pnpm smoke
 *   SMOKE_API_URL=https://api.example.com SMOKE_WEB_URL=https://example.com pnpm smoke
 *
 * It checks every seeded role can sign in, read a role-scoped dashboard summary
 * and read all seven report metrics. When a web URL is reachable it also checks
 * the public and staff routes return the SPA shell.
 */

const API = (process.env.SMOKE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const WEB = (process.env.SMOKE_WEB_URL ?? "http://localhost:5173").replace(/\/$/, "");
const PASSWORD = process.env.SMOKE_PASSWORD ?? process.env.CRSA_DEMO_PASSWORD;

const ACCOUNTS = [
  ["platform.admin@crsa.invalid", "platform_admin"],
  ["up.admin@crsa.invalid", "org_admin"],
  ["collector@crsa.invalid", "collector"],
  ["verifier@crsa.invalid", "verifier"],
  ["transfers@crsa.invalid", "transfers_officer"],
  ["finance@crsa.invalid", "finance_reporter"],
];

const failures = [];
let checks = 0;

function check(condition, label, detail) {
  checks += 1;
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures.push(label);
    console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

async function json(path, init) {
  const response = await fetch(`${API}${path}`, init);
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body, text };
}

async function main() {
  console.log(`API ${API}`);
  const health = await json("/healthz");
  check(health.response.ok && health.body?.status === "ok", "API health", `${health.response.status}`);
  const anonymous = await json("/dashboard/summary");
  check(anonymous.response.status === 401, "dashboard requires sign-in", `${anonymous.response.status}`);

  for (const [email, expectedRole] of ACCOUNTS) {
    console.log(`\n${expectedRole} (${email})`);
    const login = await json("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    check(login.response.ok, "sign in", `${login.response.status} ${login.text.slice(0, 160)}`);
    const token = login.body?.accessToken;
    check(typeof token === "string" && token.length > 20, "access token returned");
    if (!token) continue;

    const headers = { Authorization: `Bearer ${token}` };
    const summary = await json("/dashboard/summary", { headers });
    check(summary.response.ok, "dashboard summary", `${summary.response.status} ${summary.text.slice(0, 200)}`);
    const body = summary.body;
    if (!body) continue;
    check(body.role === expectedRole, "role matches", `got ${body.role}`);
    check(Array.isArray(body.metrics) && body.metrics.length > 0, "metrics present");
    check(Array.isArray(body.queues), "queues present");
    check(Array.isArray(body.alerts), "alerts present");
    const bad = (body.metrics ?? []).filter((m) => m.value !== null && (typeof m.value !== "number" || Number.isNaN(m.value)));
    check(bad.length === 0, "metric values are numbers or null", bad.map((m) => m.key).join(", "));

    if (expectedRole === "collector") {
      const collections = await json("/collections", { headers });
      const pending = Array.isArray(collections.body)
        ? collections.body.find((item) => item.status === "pending_verification")
        : null;
      check(Boolean(pending), "pending collection available for role check");
      if (pending) {
        const attempt = await json(`/collections/${pending.id}/verify`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        check(attempt.response.status === 403, "collector blocked from verification", `${attempt.response.status}`);
      }
    }
  }

  console.log("\nreports (finance)");
  const finance = await json("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "finance@crsa.invalid", password: PASSWORD }),
  });
  const token = finance.body?.accessToken;
  check(typeof token === "string", "finance sign in");
  if (token) {
    const headers = { Authorization: `Bearer ${token}` };
    for (let i = 1; i <= 7; i += 1) {
      const report = await json(`/reports/m${i}`, { headers });
      check(report.response.ok, `M${i}`, `${report.response.status} ${report.text.slice(0, 160)}`);
    }
  }

  console.log(`\nweb ${WEB}`);
  let webReachable = false;
  try {
    const home = await fetch(`${WEB}/`);
    webReachable = home.ok;
    check(home.ok, "home route", `${home.status}`);
  } catch (error) {
    console.log(`  skip web routes — ${error instanceof Error ? error.message : error}`);
  }
  if (webReachable) {
    for (const route of ["/login", "/dashboard", "/students", "/universities", "/brands", "/recovery-partners"]) {
      const response = await fetch(`${WEB}${route}`);
      const html = await response.text();
      check(response.ok && html.includes('id="root"'), route, `${response.status}`);
    }
  }

  console.log(`\n${checks - failures.length}/${checks} checks passed`);
  if (failures.length > 0) {
    console.error(`FAILED: ${failures.join("; ")}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
