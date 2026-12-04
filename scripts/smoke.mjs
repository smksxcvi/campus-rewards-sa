#!/usr/bin/env node
/**
 * Dependency-free smoke test for the staff portal.
 *
 * Usage (with API and web running):
 *   pnpm smoke
 *   SMOKE_API_URL=https://api.example.com SMOKE_WEB_URL=https://example.com pnpm smoke
 *   SMOKE_WRITE=1 pnpm smoke   # also submits one real public enquiry
 *
 * It checks every seeded role can sign in, read a role-scoped dashboard summary
 * and read all seven report metrics. It also exercises the draft, catalogue,
 * transfer, evidence and MFA read paths, the administration endpoints, and the
 * cross-tenant guards. When a web URL is reachable it checks the public and
 * staff routes return the SPA shell.
 */

const API = (process.env.SMOKE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const WEB = (process.env.SMOKE_WEB_URL ?? "http://localhost:5173").replace(/\/$/, "");
const PASSWORD = process.env.SMOKE_PASSWORD ?? process.env.CRSA_DEMO_PASSWORD;
const WRITE = process.env.SMOKE_WRITE === "1";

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

function auth(token, extra) {
  return { Authorization: `Bearer ${token}`, ...(extra ?? {}) };
}

async function signIn(email) {
  const login = await json("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  return login;
}

async function main() {
  if (!PASSWORD) {
    console.error("SMOKE_PASSWORD or CRSA_DEMO_PASSWORD is required");
    process.exitCode = 1;
    return;
  }

  console.log(`API ${API}`);
  const health = await json("/healthz");
  check(health.response.ok && health.body?.status === "ok", "API health", `${health.response.status}`);
  const ready = await json("/readyz");
  check(
    ready.response.ok && ready.body?.checks?.database === "ok",
    "API readiness (database)",
    `${ready.response.status} ${ready.text.slice(0, 160)}`,
  );
  const anonymous = await json("/dashboard/summary");
  check(anonymous.response.status === 401, "dashboard requires sign-in", `${anonymous.response.status}`);

  const sessions = new Map();

  for (const [email, expectedRole] of ACCOUNTS) {
    console.log(`\n${expectedRole} (${email})`);
    const login = await signIn(email);
    check(login.response.ok, "sign in", `${login.response.status} ${login.text.slice(0, 160)}`);
    const token = login.body?.accessToken;
    check(typeof token === "string" && token.length > 20, "access token returned");
    if (!token) continue;
    sessions.set(expectedRole, { token, user: login.body?.user });

    const headers = auth(token);
    const summary = await json("/dashboard/summary", { headers });
    check(summary.response.ok, "dashboard summary", `${summary.response.status} ${summary.text.slice(0, 200)}`);
    const body = summary.body;
    if (!body) continue;
    check(body.role === expectedRole, "role matches", `got ${body.role}`);
    check(Array.isArray(body.metrics) && body.metrics.length > 0, "metrics present");
    check(Array.isArray(body.queues), "queues present");
    check(Array.isArray(body.alerts), "alerts present");
    const bad = (body.metrics ?? []).filter(
      (m) => m.value !== null && (typeof m.value !== "number" || Number.isNaN(m.value)),
    );
    check(bad.length === 0, "metric values are numbers or null", bad.map((m) => m.key).join(", "));

    const mfa = await json("/auth/mfa/manage/status", { headers });
    check(
      mfa.response.ok && typeof mfa.body?.mfaEnabled === "boolean",
      "MFA status readable",
      `${mfa.response.status} ${mfa.text.slice(0, 120)}`,
    );

    if (expectedRole === "collector") {
      const materials = await json("/materials", { headers });
      check(
        materials.response.ok && Array.isArray(materials.body) && materials.body.length >= 3,
        "material catalogue available",
        `${materials.response.status} ${materials.text.slice(0, 120)}`,
      );

      const collections = await json("/collections", { headers });
      check(collections.response.ok && Array.isArray(collections.body), "collections list");
      const rows = Array.isArray(collections.body) ? collections.body : [];
      const draft = rows.find((item) => item.status === "draft");
      check(Boolean(draft), "collector sees own draft");
      if (draft) {
        const detail = await json(`/collections/${draft.id}`, { headers });
        check(detail.response.ok && detail.body?.quantity, "draft detail includes quantity");
      }

      const evidenced = rows.find((item) => item.evidencePrimaryId);
      check(Boolean(evidenced), "seeded evidence link present");
      if (evidenced) {
        const detail = await json(`/collections/${evidenced.id}`, { headers });
        const attachment = detail.body?.evidence?.[0];
        check(Boolean(attachment), "collection evidence metadata readable");
        if (attachment) {
          const signed = await json("/evidence/signed-url", {
            method: "POST",
            headers: auth(token, { "Content-Type": "application/json" }),
            body: JSON.stringify({ evidenceId: attachment.id }),
          });
          check(
            signed.response.ok && typeof signed.body?.url === "string" && signed.body.url.includes("sig="),
            "evidence signed URL issued",
            `${signed.response.status} ${signed.text.slice(0, 120)}`,
          );
          if (signed.body?.url) {
            const tampered = signed.body.url.replace(/sig=[^&]+/, "sig=0000");
            const guessed = await json(tampered);
            check(guessed.response.status === 403, "tampered evidence URL rejected", `${guessed.response.status}`);
          }
        }
      }

      const pending = rows.find((item) => item.status === "pending_verification");
      check(Boolean(pending), "pending collection available for role check");
      if (pending) {
        const attempt = await json(`/collections/${pending.id}/verify`, {
          method: "POST",
          headers: auth(token, { "Content-Type": "application/json" }),
          body: JSON.stringify({}),
        });
        check(attempt.response.status === 403, "collector blocked from verification", `${attempt.response.status}`);
      }
    }

    if (expectedRole === "verifier") {
      const collections = await json("/collections", { headers });
      const pending = Array.isArray(collections.body)
        ? collections.body.find((item) => item.status === "pending_verification")
        : null;
      check(Boolean(pending), "verifier sees pending queue");
      if (pending) {
        const detail = await json(`/collections/${pending.id}`, { headers });
        check(detail.response.ok && Array.isArray(detail.body?.history), "verifier reads event history");
      }
      const forbidden = await json("/admin/users", { headers });
      check(forbidden.response.status === 403, "verifier blocked from administration", `${forbidden.response.status}`);
    }

    if (expectedRole === "transfers_officer") {
      const transfers = await json("/transfers", { headers });
      check(transfers.response.ok && Array.isArray(transfers.body), "transfers list");
      const rows = Array.isArray(transfers.body) ? transfers.body : [];
      check(rows.length >= 2, "seeded transfers visible", `${rows.length}`);
      const inbox = await json("/transfers/inbox", { headers });
      check(inbox.response.ok && Array.isArray(inbox.body), "receiver inbox readable");
      const confirmed = rows.find((item) => item.status === "confirmed");
      check(Boolean(confirmed), "confirmed transfer present");
      if (confirmed) {
        const detail = await json(`/transfers/${confirmed.id}`, { headers });
        check(detail.response.ok && Array.isArray(detail.body?.lines), "transfer lines readable");
        check(Boolean(detail.body?.receipt), "receipt confirmation readable");
        check(Boolean(detail.body?.recovery), "recovery confirmation readable");
        check(
          Array.isArray(detail.body?.reconciliationExceptions),
          "reconciliation exceptions readable",
        );
      }
      const forbidden = await json("/admin/users", { headers });
      check(forbidden.response.status === 403, "transfers blocked from administration", `${forbidden.response.status}`);
    }

    if (expectedRole === "finance_reporter") {
      const forbidden = await json("/collections", {
        method: "POST",
        headers: auth(token, { "Content-Type": "application/json" }),
        body: JSON.stringify({}),
      });
      check(forbidden.response.status === 403, "finance blocked from collection capture", `${forbidden.response.status}`);
    }

    if (expectedRole === "org_admin") {
      const users = await json("/admin/users", { headers });
      check(users.response.ok && Array.isArray(users.body), "admin users readable");
      const scoped = Array.isArray(users.body)
        ? users.body.every((row) => row.orgId === login.body?.user?.orgId)
        : false;
      check(scoped, "admin users are organisation scoped");

      const audit = await json("/admin/audit?limit=20", { headers });
      check(audit.response.ok && Array.isArray(audit.body?.items), "admin audit readable");
      const auditScoped = Array.isArray(audit.body?.items)
        ? audit.body.items.every((item) => item.orgId === login.body?.user?.orgId)
        : false;
      check(auditScoped, "audit trail is organisation scoped");
    }
  }

  console.log("\nreports (finance)");
  const finance = sessions.get("finance_reporter");
  if (finance) {
    const headers = auth(finance.token);
    for (let i = 1; i <= 7; i += 1) {
      const report = await json(`/reports/m${i}`, { headers });
      check(report.response.ok, `M${i}`, `${report.response.status} ${report.text.slice(0, 160)}`);
    }
  }

  const platform = sessions.get("platform_admin");
  const orgAdmin = sessions.get("org_admin");
  if (platform) {
    console.log("\nplatform administration");
    const headers = auth(platform.token);
    const users = await json("/admin/users", { headers });
    check(users.response.ok && Array.isArray(users.body), "platform user directory readable");
    check(Array.isArray(users.body) && users.body.length >= 6, "seeded staff accounts visible");

    const audit = await json("/admin/audit?limit=20", { headers });
    check(audit.response.ok && Array.isArray(audit.body?.items), "platform audit readable");

    const enquiries = await json("/enquiries", { headers });
    check(enquiries.response.ok && Array.isArray(enquiries.body), "enquiry inbox readable");

    const invalid = await json("/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "not-an-email", message: "short" }),
    });
    check(invalid.response.status === 400, "invalid enquiry rejected", `${invalid.response.status}`);

    if (WRITE) {
      const valid = await json("/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Smoke Test",
          email: "smoke@crsa.invalid",
          organisation: "Smoke",
          enquiryType: "general",
          message: "This enquiry was submitted by the smoke test.",
        }),
      });
      check(valid.response.ok && typeof valid.body?.id === "string", "valid enquiry accepted", `${valid.response.status}`);
    }

    const sites = await json("/sites", { headers });
    const orgs = await json("/organisations", { headers });
    const foreignSite = Array.isArray(sites.body)
      ? sites.body.find((site) => site.orgId !== orgAdmin?.user?.orgId)
      : null;
    const foreignOrg = Array.isArray(orgs.body)
      ? orgs.body.find((org) => org.id !== orgAdmin?.user?.orgId)
      : null;
    check(Boolean(foreignSite), "platform can see another organisation's site");
    check(Boolean(foreignOrg), "platform can see another organisation");

    if (orgAdmin && foreignSite) {
      const blocked = await json(`/sites/${foreignSite.id}`, { headers: auth(orgAdmin.token) });
      check(blocked.response.status === 403, "org admin blocked from foreign site", `${blocked.response.status}`);
    }
    if (orgAdmin && foreignOrg) {
      const blocked = await json(`/organisations/${foreignOrg.id}`, { headers: auth(orgAdmin.token) });
      check(
        blocked.response.status === 403 || blocked.response.status === 404,
        "org admin blocked from foreign organisation",
        `${blocked.response.status}`,
      );
      const write = await json("/sites", {
        method: "POST",
        headers: auth(orgAdmin.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({ orgId: foreignOrg.id, siteCode: "SMOKE-X", name: "Smoke" }),
      });
      check(
        write.response.status === 403 || write.response.status === 400,
        "org admin blocked from writing into foreign organisation",
        `${write.response.status}`,
      );
    }
    if (orgAdmin && users.body) {
      const platformUser = users.body.find((row) => row.role === "platform_admin");
      if (platformUser) {
        const blocked = await json(`/admin/users/${platformUser.id}`, {
          method: "PATCH",
          headers: auth(orgAdmin.token, { "Content-Type": "application/json" }),
          body: JSON.stringify({ accountStatus: "disabled" }),
        });
        check(blocked.response.status === 403, "org admin blocked from platform account", `${blocked.response.status}`);
      }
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
    for (const route of [
      "/login",
      "/dashboard",
      "/students",
      "/universities",
      "/brands",
      "/recovery-partners",
      "/faq",
      "/privacy",
      "/terms",
      "/contact",
      "/admin",
    ]) {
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
