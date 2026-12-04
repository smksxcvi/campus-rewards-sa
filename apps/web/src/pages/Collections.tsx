import { useEffect, useState } from "react";
import { API_BASE, useAuth, apiFetch } from "../lib/auth";
import { Modal, Panel, Pager, Status } from "../components/ui";
import { eventStatus, fmtDateTime } from "../lib/format";

interface CollectionRow {
  id: string;
  sourceSystemRef?: string | null;
  status: string;
  occurredAt: string;
  siteId: string;
  materialVersionId: string;
  recordVersion: number;
}

interface OrganisationRow {
  id: string;
  displayName: string;
}

interface SiteRow {
  id: string;
  orgId: string;
  name: string;
}

interface MaterialRow {
  id: string;
  orgId: string | null;
  materialCode: string;
  displayLabel: string;
  standardUnit: string;
}

interface EvidenceRow {
  id: string;
  attachmentType: string;
  contentType: string;
  malwareScanStatus: string;
  uploadedAt: string;
}

interface CollectionDetail extends CollectionRow {
  quantity: { submittedQuantity: string; quantityUnit: string; acceptedQuantity: string | null } | null;
  evidence: EvidenceRow[];
}

interface Feedback {
  tone: "info" | "bad";
  text: string;
}

interface ImportResult {
  total: number;
  created: number;
  skippedDuplicate: number;
  errors: Array<{ row: number; message: string }>;
}

interface DraftEdit {
  id: string;
  recordVersion: number;
  siteId: string;
  materialVersionId: string;
  occurredAt: string;
  submittedQuantity: string;
  unit: string;
}

function localDateTimeValue(value?: string) {
  const date = value ? new Date(value) : new Date();
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function Collections() {
  const { token, user } = useAuth();
  const [items, setItems] = useState<CollectionRow[]>([]);
  const [orgs, setOrgs] = useState<OrganisationRow[]>([]);
  const [sites, setSites] = useState<SiteRow[]>([]);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [form, setForm] = useState({
    orgId: "",
    siteId: "",
    materialVersionId: "",
    submittedQuantity: "",
    unit: "kg",
    occurredAt: localDateTimeValue(),
  });
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<DraftEdit | null>(null);
  const [evidenceFor, setEvidenceFor] = useState<CollectionDetail | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const load = () =>
    apiFetch("/collections", token)
      .then((rows: CollectionRow[]) =>
        setItems([...rows].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())),
      )
      .catch((e) => setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) }));

  useEffect(() => {
    void load();
    if (!token) return;
    apiFetch("/organisations", token).then(setOrgs).catch(() => setOrgs([]));
    apiFetch("/sites", token).then(setSites).catch(() => setSites([]));
    apiFetch("/materials", token).then(setMaterials).catch(() => setMaterials([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (user?.orgId && !form.orgId) setForm((current) => ({ ...current, orgId: user.orgId ?? "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.orgId]);

  const visibleSites = form.orgId ? sites.filter((site) => site.orgId === form.orgId) : sites;
  const visibleMaterials = materials.filter((material) => !form.orgId || !material.orgId || material.orgId === form.orgId);

  const create = async (status: "draft" | "submitted") => {
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch("/collections", token, {
        method: "POST",
        body: JSON.stringify({
          ...form,
          status,
          measurementMethod: "manual",
          idempotencyKey: `web-${status}-${Date.now()}`,
        }),
      });
      setFeedback({
        tone: "info",
        text:
          status === "draft"
            ? "Draft saved. It is not in the verification queue until you submit it."
            : "Collection submitted. It now waits for verification.",
      });
      setForm((current) => ({ ...current, submittedQuantity: "", occurredAt: localDateTimeValue() }));
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const openEdit = async (row: CollectionRow) => {
    try {
      const detail = (await apiFetch(`/collections/${row.id}`, token)) as CollectionDetail;
      if (!detail.quantity) throw new Error("This draft has no quantity record.");
      setEdit({
        id: detail.id,
        recordVersion: detail.recordVersion,
        siteId: detail.siteId,
        materialVersionId: detail.materialVersionId,
        occurredAt: localDateTimeValue(detail.occurredAt),
        submittedQuantity: detail.quantity.submittedQuantity,
        unit: detail.quantity.quantityUnit,
      });
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    }
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!edit) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/collections/${edit.id}`, token, {
        method: "PATCH",
        body: JSON.stringify({
          siteId: edit.siteId,
          materialVersionId: edit.materialVersionId,
          occurredAt: edit.occurredAt,
          submittedQuantity: edit.submittedQuantity,
          unit: edit.unit,
          recordVersion: edit.recordVersion,
        }),
      });
      setFeedback({ tone: "info", text: "Draft updated. The previous version stays in the audit trail." });
      setEdit(null);
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const submitDraft = async (row: CollectionRow) => {
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/collections/${row.id}/submit`, token, { method: "POST" });
      setFeedback({ tone: "info", text: "Draft submitted. It is now in the verification queue." });
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const openEvidence = async (row: CollectionRow) => {
    try {
      setEvidenceFor((await apiFetch(`/collections/${row.id}`, token)) as CollectionDetail);
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    }
  };

  const uploadEvidence = async (file: File) => {
    if (!evidenceFor) return;
    setUploading(true);
    setFeedback(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result ?? "");
          resolve(result.includes(",") ? result.slice(result.indexOf(",") + 1) : result);
        };
        reader.onerror = () => reject(new Error("The file could not be read."));
        reader.readAsDataURL(file);
      });
      await apiFetch("/evidence/upload", token, {
        method: "POST",
        body: JSON.stringify({
          eventId: evidenceFor.id,
          type: file.type === "application/pdf" ? "doc" : "photo",
          contentType: file.type,
          base64,
        }),
      });
      setEvidenceFor((await apiFetch(`/collections/${evidenceFor.id}`, token)) as CollectionDetail);
      setFeedback({ tone: "info", text: "Evidence attached privately. It is available once the malware scan is clean." });
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setUploading(false);
    }
  };

  const viewEvidence = async (evidenceId: string) => {
    try {
      const result = (await apiFetch("/evidence/signed-url", token, {
        method: "POST",
        body: JSON.stringify({ evidenceId }),
      })) as { url: string };
      window.open(`${API_BASE}${result.url}`, "_blank", "noopener,noreferrer");
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    }
  };

  const importCsvFile = async (file: File) => {
    setImporting(true);
    setImportResult(null);
    setFeedback(null);
    try {
      const csv = await file.text();
      const result = (await apiFetch("/collections/import-csv", token, {
        method: "POST",
        body: JSON.stringify({
          csv,
          orgId: form.orgId || undefined,
          siteId: form.siteId || undefined,
          materialVersionId: form.materialVersionId || undefined,
        }),
      })) as ImportResult;
      setImportResult(result);
      setFeedback({
        tone: result.errors.length > 0 ? "bad" : "info",
        text: `${result.created} collection${result.created === 1 ? "" : "s"} imported, ${
          result.skippedDuplicate
        } duplicate${result.skippedDuplicate === 1 ? "" : "s"} skipped, ${result.errors.length} row error${
          result.errors.length === 1 ? "" : "s"
        }.`,
      });
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setImporting(false);
    }
  };

  const downloadImportTemplate = () => {
    const sample = [
      "external_reference,occurred_at,quantity,unit",
      `WEB-${Date.now()},${new Date().toISOString()},"1.5",kg`,
      "",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([sample], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "collection-import-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageItems = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="content">
      <p className="page-intro">
        Record what arrives at the scale. A submitted collection is not yet accepted, and acceptance is what rewards
        are calculated from. Drafts stay in the collector workspace and are not sent to verification.
      </p>

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <Panel title="New collection" aside={<span className="status status-neutral">manual entry</span>}>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            void create("submitted");
          }}
        >
          <div className="form-field">
            <label htmlFor="collection-org">Organisation</label>
            <select
              id="collection-org"
              required
              value={form.orgId}
              onChange={(e) => setForm({ ...form, orgId: e.target.value, siteId: "", materialVersionId: "" })}
            >
              <option value="">Select organisation</option>
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-site">Collection site</label>
            <select
              id="collection-site"
              required
              value={form.siteId}
              onChange={(e) => setForm({ ...form, siteId: e.target.value })}
            >
              <option value="">Select site</option>
              {visibleSites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-material">Material</label>
            <select
              id="collection-material"
              required
              value={form.materialVersionId}
              onChange={(e) => setForm({ ...form, materialVersionId: e.target.value })}
            >
              <option value="">Select material</option>
              {visibleMaterials.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.materialCode} · {material.displayLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-quantity">Submitted quantity</label>
            <input
              id="collection-quantity"
              type="number"
              min="0.001"
              step="0.001"
              required
              value={form.submittedQuantity}
              onChange={(e) => setForm({ ...form, submittedQuantity: e.target.value })}
              placeholder="0.000"
            />
          </div>

          <div className="form-field">
            <label htmlFor="collection-unit">Unit</label>
            <select id="collection-unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              <option value="kg">kg</option>
              <option value="unit">units</option>
              <option value="litre">litres</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-occurred">Deposited at</label>
            <input
              id="collection-occurred"
              type="datetime-local"
              required
              value={form.occurredAt}
              onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
            />
          </div>

          <div className="btn-row" style={{ gridColumn: "1 / -1", marginTop: 4 }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Submit collection"}
            </button>
            <button className="btn" type="button" disabled={busy} onClick={() => void create("draft")}>
              Save draft
            </button>
          </div>
        </form>

        <p className="form-note">
          Submitting is idempotent: retrying the same entry does not create a duplicate event. A verifier records
          accepted and rejected quantities separately, and the submitted record is never overwritten.
        </p>
      </Panel>

      <Panel title="Bulk import" aside={<span className="status status-neutral">CSV · 5 MB / 5 000 rows</span>}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="collection-csv">CSV file</label>
            <input
              id="collection-csv"
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importCsvFile(file);
                event.target.value = "";
              }}
            />
            <span className="hint">
              Required columns: occurred_at, quantity. Site and material default to the New collection selections above.
            </span>
          </div>
          <div className="form-field">
            <label>Template</label>
            <button className="btn" type="button" onClick={downloadImportTemplate}>
              Download CSV template
            </button>
            <span className="hint">external_reference, occurred_at, quantity, unit</span>
          </div>
        </div>

        {importResult && (
          <div style={{ marginTop: 14 }}>
            <p className="form-note" style={{ marginTop: 0 }}>
              Read {importResult.total} row{importResult.total === 1 ? "" : "s"}: created {importResult.created},
              duplicate {importResult.skippedDuplicate}, rejected {importResult.errors.length}.
            </p>
            {importResult.errors.length > 0 && (
              <div className="alert alert-bad" role="status">
                <span className="ico" aria-hidden="true">
                  !
                </span>
                <span>
                  {importResult.errors
                    .slice(0, 10)
                    .map((error) => `Row ${error.row}: ${error.message}`)
                    .join(" · ")}
                  {importResult.errors.length > 10 ? ` · +${importResult.errors.length - 10} more` : ""}
                </span>
              </div>
            )}
          </div>
        )}

        <p className="form-note">
          Imported rows enter the verification queue like any other submission. Re-importing the same external
          reference is skipped rather than duplicated.
        </p>
      </Panel>

      <Panel
        title="Recent collections"
        aside={<span className="status status-neutral">{items.length} in scope</span>}
        flush
      >
        {items.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">
              ○
            </span>
            <h3>No collections yet</h3>
            <p>Submitted collections for your organisation will appear here, newest first.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Status</th>
                  <th scope="col">Deposited</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item) => {
                  const status = eventStatus(item.status);
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.sourceSystemRef ?? item.id.slice(0, 8)}</strong>
                      </td>
                      <td>
                        <Status label={status.label} tone={status.tone} />
                      </td>
                      <td>{fmtDateTime(item.occurredAt)}</td>
                      <td>
                        <div className="row-actions">
                          {item.status === "draft" && (
                            <>
                              <button type="button" className="btn btn-sm" onClick={() => openEdit(item)}>
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                disabled={busy}
                                onClick={() => void submitDraft(item)}
                              >
                                Submit
                              </button>
                            </>
                          )}
                          <button type="button" className="btn btn-sm" onClick={() => void openEvidence(item)}>
                            Evidence
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={safePage} pageSize={pageSize} total={items.length} onPage={setPage} />
      </Panel>

      <p className="page-foot">
        Scope comes from your signed-in account. Submitted ≠ accepted ≠ rewarded, and a missing quantity stays unknown
        rather than becoming zero.
      </p>

      {edit && (
        <Modal title="Edit draft" onClose={() => setEdit(null)}>
          <form className="form-grid" onSubmit={saveEdit}>
            <div className="form-field">
              <label htmlFor="edit-site">Collection site</label>
              <select
                id="edit-site"
                required
                value={edit.siteId}
                onChange={(event) => setEdit({ ...edit, siteId: event.target.value })}
              >
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-material">Material</label>
              <select
                id="edit-material"
                required
                value={edit.materialVersionId}
                onChange={(event) => setEdit({ ...edit, materialVersionId: event.target.value })}
              >
                {materials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.materialCode} · {material.displayLabel}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-quantity">Submitted quantity</label>
              <input
                id="edit-quantity"
                type="number"
                min="0.001"
                step="0.001"
                required
                value={edit.submittedQuantity}
                onChange={(event) => setEdit({ ...edit, submittedQuantity: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="edit-unit">Unit</label>
              <select id="edit-unit" value={edit.unit} onChange={(event) => setEdit({ ...edit, unit: event.target.value })}>
                <option value="kg">kg</option>
                <option value="unit">units</option>
                <option value="litre">litres</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-occurred">Deposited at</label>
              <input
                id="edit-occurred"
                type="datetime-local"
                required
                value={edit.occurredAt}
                onChange={(event) => setEdit({ ...edit, occurredAt: event.target.value })}
              />
            </div>
            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save draft"}
              </button>
              <button className="btn" type="button" onClick={() => setEdit(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      {evidenceFor && (
        <Modal title="Evidence" onClose={() => setEvidenceFor(null)}>
          <p className="form-note" style={{ marginTop: 0 }}>
            {evidenceFor.sourceSystemRef ?? evidenceFor.id.slice(0, 8)} · {eventStatus(evidenceFor.status).label}
          </p>
          {evidenceFor.evidence.length === 0 ? (
            <p className="form-note">No evidence attached yet.</p>
          ) : (
            <ul className="evidence-list">
              {evidenceFor.evidence.map((item) => (
                <li key={item.id}>
                  <span>{item.attachmentType}</span>
                  <span className="muted">{item.contentType}</span>
                  <span className="muted">{item.malwareScanStatus}</span>
                  <button type="button" className="btn btn-sm" onClick={() => void viewEvidence(item.id)}>
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="form-field" style={{ marginTop: 14 }}>
            <label htmlFor="collection-evidence">Attach a file</label>
            <input
              id="collection-evidence"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadEvidence(file);
                event.target.value = "";
              }}
            />
            <span className="hint">JPEG, PNG, WebP or PDF; 8 MB maximum.</span>
          </div>
        </Modal>
      )}
    </div>
  );
}
