import { useEffect, useMemo, useState } from "react";
import { apiFetch, useAuth } from "../lib/auth";
import { Panel, Pager, Status } from "../components/ui";
import { fmtDateTime, orgTypeLabel } from "../lib/format";

type Tab = "users" | "sites" | "organisations" | "audit" | "enquiries";

interface AdminUser {
  id: string;
  orgId: string | null;
  contactEmail: string | null;
  role: string;
  accountStatus: string;
  siteAssignments: string[];
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt?: string;
}

interface Site {
  id: string;
  orgId: string;
  siteCode: string;
  name: string;
  status: string;
}

interface Org {
  id: string;
  legalName: string;
  displayName: string;
  orgType: string;
  status: string;
}

interface AuditItem {
  id: string;
  actorEmail: string | null;
  actorType: string;
  action: string;
  objectType: string;
  objectId: string | null;
  occurredAt: string;
  success: boolean;
  failureReason: string | null;
  correlationId: string | null;
}

interface Enquiry {
  id: string;
  name: string;
  email: string;
  organisation: string | null;
  enquiryType: string;
  message: string;
  status: string;
  createdAt: string;
}

const ROLE_OPTIONS = [
  ["platform_admin", "Platform administrator"],
  ["org_admin", "Institution administrator"],
  ["collector", "Site operator"],
  ["verifier", "Verifier"],
  ["transfers_officer", "Transfers officer"],
  ["finance_reporter", "Finance reporter"],
];

const STATUS_OPTIONS = [
  ["active", "Active"],
  ["invited", "Invited"],
  ["disabled", "Disabled"],
];

function statusTone(value: string) {
  if (value === "active") return "ok" as const;
  if (value === "disabled") return "bad" as const;
  return "neutral" as const;
}

export default function Admin() {
  const { token, user } = useAuth();
  const isPlatform = Boolean(user?.roles.includes("platform_admin"));
  const [tab, setTab] = useState<Tab>("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [audit, setAudit] = useState<AuditItem[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { role: string; accountStatus: string }>>({});
  const [feedback, setFeedback] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [auditFilter, setAuditFilter] = useState({ action: "", objectType: "", success: "" });
  const [auditPage, setAuditPage] = useState(0);
  const [auditHasNext, setAuditHasNext] = useState(false);
  const [enquiryPage, setEnquiryPage] = useState(1);
  const enquiryPageSize = 10;
  const [siteForm, setSiteForm] = useState({ orgId: "", siteCode: "", name: "" });
  const [orgForm, setOrgForm] = useState({ legalName: "", displayName: "", orgType: "institution" });

  const orgName = useMemo(() => new Map(orgs.map((org) => [org.id, org.displayName])), [orgs]);

  const loadUsers = async () => {
    if (!token) return;
    const rows = (await apiFetch("/admin/users", token)) as AdminUser[];
    setUsers(rows);
    setDrafts(
      Object.fromEntries(rows.map((row) => [row.id, { role: row.role, accountStatus: row.accountStatus }])),
    );
  };

  const loadSites = async () => {
    if (!token) return;
    setSites((await apiFetch("/sites", token)) as Site[]);
  };

  const loadOrgs = async () => {
    if (!token) return;
    setOrgs((await apiFetch("/organisations", token)) as Org[]);
  };

  const loadAudit = async (filters = auditFilter, page = auditPage) => {
    if (!token) return;
    const params = new URLSearchParams();
    if (filters.action) params.set("action", filters.action);
    if (filters.objectType) params.set("objectType", filters.objectType);
    if (filters.success) params.set("success", filters.success);
    params.set("limit", "25");
    params.set("offset", String(page * 25));
    const result = (await apiFetch(`/admin/audit?${params.toString()}`, token)) as { items: AuditItem[] };
    setAudit(result.items);
    setAuditPage(page);
    setAuditHasNext(result.items.length === 25);
  };

  const loadEnquiries = async () => {
    if (!token || !isPlatform) return;
    setEnquiries((await apiFetch("/enquiries", token)) as Enquiry[]);
  };

  const loadAll = async () => {
    setFeedback(null);
    try {
      await Promise.all([loadUsers(), loadSites(), loadOrgs(), loadAudit(), loadEnquiries()]);
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (user?.orgId && !siteForm.orgId) setSiteForm((current) => ({ ...current, orgId: user.orgId ?? "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.orgId]);

  const saveUser = async (row: AdminUser) => {
    const draft = drafts[row.id];
    if (!draft) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/admin/users/${row.id}`, token, {
        method: "PATCH",
        body: JSON.stringify({ role: draft.role, accountStatus: draft.accountStatus }),
      });
      setFeedback({ tone: "info", text: `${row.contactEmail ?? row.id} updated. Their other sessions were revoked.` });
      await loadUsers();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const createSite = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch("/sites", token, {
        method: "POST",
        body: JSON.stringify({
          orgId: isPlatform ? siteForm.orgId : undefined,
          siteCode: siteForm.siteCode,
          name: siteForm.name,
        }),
      });
      setFeedback({ tone: "info", text: "Site created." });
      setSiteForm((current) => ({ ...current, siteCode: "", name: "" }));
      await loadSites();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const createOrg = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch("/organisations", token, {
        method: "POST",
        body: JSON.stringify(orgForm),
      });
      setFeedback({ tone: "info", text: "Organisation created." });
      setOrgForm({ legalName: "", displayName: "", orgType: "institution" });
      await loadOrgs();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const enquiryPageCount = Math.max(1, Math.ceil(enquiries.length / enquiryPageSize));
  const safeEnquiryPage = Math.min(enquiryPage, enquiryPageCount);
  const enquiryItems = enquiries.slice(
    (safeEnquiryPage - 1) * enquiryPageSize,
    safeEnquiryPage * enquiryPageSize,
  );

  return (
    <div className="content">
      <p className="page-intro">
        Reference data, staff access and the audit trail. Every change is attributed and written to the append-only
        audit log; administrators cannot edit history.
      </p>

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="btn-row" role="tablist" aria-label="Administration sections">
        {(
          [
            ["users", "Users & roles"],
            ["sites", "Sites"],
            ...(isPlatform ? [["organisations", "Organisations"]] : []),
            ["audit", "Audit trail"],
            ...(isPlatform ? [["enquiries", "Enquiries"]] : []),
          ] as Array<[Tab, string]>
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? "btn btn-sm btn-primary" : "btn btn-sm"}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <Panel title="Staff access" aside={<span className="status status-neutral">{users.length} accounts</span>}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Organisation</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">MFA</th>
                  <th scope="col">Last sign-in</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((row) => {
                  const draft = drafts[row.id] ?? { role: row.role, accountStatus: row.accountStatus };
                  const self = row.id === user?.sub;
                  const protectedRow = !isPlatform && row.role === "platform_admin";
                  const locked = self || protectedRow;
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.contactEmail ?? row.id.slice(0, 8)}</strong>
                        {self && <div className="muted">You</div>}
                      </td>
                      <td>{row.orgId ? orgName.get(row.orgId) ?? "Unknown" : "Platform"}</td>
                      <td>
                        <select
                          aria-label={`Role for ${row.contactEmail ?? row.id}`}
                          value={draft.role}
                          disabled={locked}
                          onChange={(event) =>
                            setDrafts({ ...drafts, [row.id]: { ...draft, role: event.target.value } })
                          }
                        >
                          {ROLE_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for ${row.contactEmail ?? row.id}`}
                          value={draft.accountStatus}
                          disabled={locked}
                          onChange={(event) =>
                            setDrafts({ ...drafts, [row.id]: { ...draft, accountStatus: event.target.value } })
                          }
                        >
                          {STATUS_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{row.mfaEnabled ? "Enabled" : "Not enabled"}</td>
                      <td>{row.lastLoginAt ? fmtDateTime(row.lastLoginAt) : "Never"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={busy || locked || (draft.role === row.role && draft.accountStatus === row.accountStatus)}
                          onClick={() => void saveUser(row)}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="form-note">
            Role or status changes revoke the user's other sessions. You cannot change your own role or disable your own
            account. At least one active platform administrator must remain.
          </p>
        </Panel>
      )}

      {tab === "sites" && (
        <>
          <Panel title="Add site" aside={<span className="status status-neutral">organisation scoped</span>}>
            <form className="form-grid" onSubmit={createSite}>
              {isPlatform && (
                <div className="form-field">
                  <label htmlFor="admin-site-org">Organisation</label>
                  <select
                    id="admin-site-org"
                    required
                    value={siteForm.orgId}
                    onChange={(event) => setSiteForm({ ...siteForm, orgId: event.target.value })}
                  >
                    <option value="">Select organisation</option>
                    {orgs.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-field">
                <label htmlFor="admin-site-code">Site code</label>
                <input
                  id="admin-site-code"
                  required
                  maxLength={40}
                  value={siteForm.siteCode}
                  onChange={(event) => setSiteForm({ ...siteForm, siteCode: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="admin-site-name">Site name</label>
                <input
                  id="admin-site-name"
                  required
                  maxLength={120}
                  value={siteForm.name}
                  onChange={(event) => setSiteForm({ ...siteForm, name: event.target.value })}
                />
              </div>
              <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  Create site
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="Sites" aside={<span className="status status-neutral">{sites.length}</span>}>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Site</th>
                    <th scope="col">Organisation</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.map((site) => (
                    <tr key={site.id}>
                      <td>
                        <strong>{site.name}</strong>
                        <div className="muted">{site.siteCode}</div>
                      </td>
                      <td>{orgName.get(site.orgId) ?? "Unknown"}</td>
                      <td>
                        <Status label={site.status} tone={statusTone(site.status)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {tab === "organisations" && isPlatform && (
        <>
          <Panel title="Add organisation" aside={<span className="status status-neutral">platform only</span>}>
            <form className="form-grid" onSubmit={createOrg}>
              <div className="form-field">
                <label htmlFor="admin-org-legal">Legal name</label>
                <input
                  id="admin-org-legal"
                  required
                  maxLength={160}
                  value={orgForm.legalName}
                  onChange={(event) => setOrgForm({ ...orgForm, legalName: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="admin-org-display">Display name</label>
                <input
                  id="admin-org-display"
                  required
                  maxLength={120}
                  value={orgForm.displayName}
                  onChange={(event) => setOrgForm({ ...orgForm, displayName: event.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="admin-org-type">Type</label>
                <select
                  id="admin-org-type"
                  value={orgForm.orgType}
                  onChange={(event) => setOrgForm({ ...orgForm, orgType: event.target.value })}
                >
                  {["institution", "recycler", "brand", "crsa", "buyback", "other"].map((type) => (
                    <option key={type} value={type}>
                      {orgTypeLabel(type)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  Create organisation
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="Organisations" aside={<span className="status status-neutral">{orgs.length}</span>}>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Organisation</th>
                    <th scope="col">Legal name</th>
                    <th scope="col">Type</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orgs.map((org) => (
                    <tr key={org.id}>
                      <td>
                        <strong>{org.displayName}</strong>
                      </td>
                      <td>{org.legalName}</td>
                      <td>{orgTypeLabel(org.orgType)}</td>
                      <td>
                        <Status label={org.status} tone={statusTone(org.status)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      {tab === "audit" && (
        <Panel title="Audit trail" aside={<span className="status status-neutral">{audit.length} latest</span>}>
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              void loadAudit(auditFilter, 0);
            }}
          >
            <div className="form-field">
              <label htmlFor="audit-action">Action</label>
              <input
                id="audit-action"
                placeholder="e.g. auth.login"
                value={auditFilter.action}
                onChange={(event) => setAuditFilter({ ...auditFilter, action: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="audit-object">Object type</label>
              <input
                id="audit-object"
                placeholder="e.g. collection_event"
                value={auditFilter.objectType}
                onChange={(event) => setAuditFilter({ ...auditFilter, objectType: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="audit-success">Outcome</label>
              <select
                id="audit-success"
                value={auditFilter.success}
                onChange={(event) => setAuditFilter({ ...auditFilter, success: event.target.value })}
              >
                <option value="">All outcomes</option>
                <option value="true">Successful</option>
                <option value="false">Failed</option>
              </select>
            </div>
            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit">
                Apply filters
              </button>
            </div>
          </form>

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Object</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Request</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((item) => (
                  <tr key={item.id}>
                    <td>{fmtDateTime(item.occurredAt)}</td>
                    <td>{item.actorEmail ?? item.actorType}</td>
                    <td>
                      <strong>{item.action}</strong>
                    </td>
                    <td>
                      {item.objectType}
                      {item.objectId ? <div className="muted">{item.objectId.slice(0, 8)}</div> : null}
                    </td>
                    <td>
                      <Status
                        label={item.success ? "Success" : "Failed"}
                        tone={item.success ? "ok" : "bad"}
                      />
                      {item.failureReason && <div className="muted">{item.failureReason}</div>}
                    </td>
                    <td className="muted">{item.correlationId ? item.correlationId.slice(0, 8) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {audit.length === 0 && <p className="form-note">No audit events match those filters.</p>}
          <nav className="pager" aria-label="Audit pagination">
            <button
              type="button"
              className="btn btn-sm"
              disabled={auditPage === 0}
              onClick={() => void loadAudit(auditFilter, auditPage - 1)}
            >
              Previous
            </button>
            <span className="pager-summary">Page {auditPage + 1}</span>
            <button
              type="button"
              className="btn btn-sm"
              disabled={!auditHasNext}
              onClick={() => void loadAudit(auditFilter, auditPage + 1)}
            >
              Next
            </button>
          </nav>
        </Panel>
      )}

      {tab === "enquiries" && isPlatform && (
        <Panel title="Public enquiries" aside={<span className="status status-neutral">{enquiries.length}</span>}>
          {enquiries.length === 0 ? (
            <p className="form-note">No enquiries have been submitted yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Received</th>
                    <th scope="col">From</th>
                    <th scope="col">Type</th>
                    <th scope="col">Message</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiryItems.map((item) => (
                    <tr key={item.id}>
                      <td>{fmtDateTime(item.createdAt)}</td>
                      <td>
                        <strong>{item.name}</strong>
                        <div className="muted">{item.email}</div>
                        {item.organisation && <div className="muted">{item.organisation}</div>}
                      </td>
                      <td>{item.enquiryType.replace(/_/g, " ")}</td>
                      <td>{item.message}</td>
                      <td>
                        <Status label={item.status.replace(/_/g, " ")} tone={item.status === "new" ? "info" : "neutral"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            page={safeEnquiryPage}
            pageSize={enquiryPageSize}
            total={enquiries.length}
            onPage={setEnquiryPage}
          />
        </Panel>
      )}
    </div>
  );
}
