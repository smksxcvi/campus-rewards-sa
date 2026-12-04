import { useEffect, useMemo, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";
import { Modal, Panel, Pager, Status } from "../components/ui";
import { fmtDateTime, transferStatus } from "../lib/format";

interface Transfer {
  id: string;
  orgId: string;
  receiverOrgId: string;
  sourceSiteId: string;
  receiverSiteId?: string | null;
  dispatchedAt: string;
  status: string;
  proofReference?: string | null;
}

interface TransferLine {
  id: string;
  materialVersionId: string;
  declaredQuantity: string;
  unit: string;
}

interface TransferDetail extends Transfer {
  lines: TransferLine[];
  receipt?: {
    receivedWeight: string;
    acceptedAmount: string;
    rejectedAmount: string;
    weightUnit: string;
    confirmedAt: string;
    discrepancyReason?: string | null;
  } | null;
  reconciliationExceptions?: Array<{
    id: string;
    variance: string;
    status: string;
    resolutionNote?: string | null;
  }>;
  recovery?: {
    outcome: string;
    confirmedAmount: string | null;
    weightUnit: string;
    proofReference?: string | null;
  } | null;
}

interface Site {
  id: string;
  name: string;
  orgId: string;
}

interface Org {
  id: string;
  displayName: string;
  orgType: string;
}

interface Material {
  id: string;
  materialCode: string;
  displayLabel: string;
  standardUnit: string;
}

function localDateTimeValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function declaredTotal(transfer: TransferDetail) {
  if (transfer.lines.length === 0) return null;
  return transfer.lines.reduce((sum, line) => sum + Number(line.declaredQuantity), 0);
}

function declaredLabel(transfer: TransferDetail) {
  const total = declaredTotal(transfer);
  if (total === null) return "Unknown";
  return `${total.toLocaleString("en-ZA")} ${transfer.lines[0]?.unit ?? "kg"}`;
}

function recoveryLabel(transfer: TransferDetail) {
  if (!transfer.recovery) return "Recovery not confirmed";
  const amount =
    transfer.recovery.confirmedAmount === null
      ? "unknown quantity"
      : `${Number(transfer.recovery.confirmedAmount).toLocaleString("en-ZA")} ${transfer.recovery.weightUnit}`;
  return `Recovered: ${amount} · ${transfer.recovery.outcome.replace(/_/g, " ")}`;
}

function exceptionLabel(transfer: TransferDetail) {
  const exception = transfer.reconciliationExceptions?.find((item) => item.status === "open");
  if (!exception) return null;
  return `Variance ${Number(exception.variance).toLocaleString("en-ZA")} kg · open`;
}

interface ReceiptDraft {
  transfer: TransferDetail;
  receivedWeight: string;
  acceptedAmount: string;
  rejectedAmount: string;
  qualityCategory: string;
  contaminationCategory: string;
  proofReference: string;
  discrepancyReason: string;
}

interface RecoveryDraft {
  transfer: TransferDetail;
  outcome: "accepted" | "processed" | "recycled" | "rejected" | "unknown";
  confirmedAmount: string;
  proofReference: string;
  note: string;
}

export default function Transfers() {
  const { token, user } = useAuth();
  const [outgoing, setOutgoing] = useState<TransferDetail[]>([]);
  const [incoming, setIncoming] = useState<TransferDetail[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [feedback, setFeedback] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [outgoingPage, setOutgoingPage] = useState(1);
  const [incomingPage, setIncomingPage] = useState(1);
  const pageSize = 10;
  const [receipt, setReceipt] = useState<ReceiptDraft | null>(null);
  const [recovery, setRecovery] = useState<RecoveryDraft | null>(null);
  const [form, setForm] = useState({
    sourceSiteId: "",
    receiverOrgId: "",
    receiverSiteId: "",
    materialVersionId: "",
    declaredQuantity: "",
    unit: "kg",
    dispatchedAt: localDateTimeValue(),
    proofReference: "",
  });

  const orgName = useMemo(() => new Map(orgs.map((org) => [org.id, org.displayName])), [orgs]);

  const load = async () => {
    if (!token) return;
    try {
      const [outRows, inRows] = await Promise.all([
        apiFetch("/transfers", token) as Promise<Transfer[]>,
        apiFetch("/transfers/inbox", token) as Promise<Transfer[]>,
      ]);
      const detail = async (row: Transfer): Promise<TransferDetail> => {
        try {
          return (await apiFetch(`/transfers/${row.id}`, token)) as TransferDetail;
        } catch {
          return { ...row, lines: [] };
        }
      };
      setOutgoing(await Promise.all(outRows.map(detail)));
      setIncoming(await Promise.all(inRows.map(detail)));
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    }
  };

  useEffect(() => {
    void load();
    if (!token) return;
    apiFetch("/sites", token).then(setSites).catch(() => setSites([]));
    apiFetch("/organisations/directory", token).then(setOrgs).catch(() => setOrgs([]));
    apiFetch("/materials", token).then(setMaterials).catch(() => setMaterials([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const submitDispatch = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const sourceOrgId = sites.find((site) => site.id === form.sourceSiteId)?.orgId;
      await apiFetch("/transfers", token, {
        method: "POST",
        body: JSON.stringify({
          orgId: user?.roles.includes("platform_admin") ? sourceOrgId : undefined,
          sourceSiteId: form.sourceSiteId,
          receiverOrgId: form.receiverOrgId,
          receiverSiteId: form.receiverSiteId || undefined,
          dispatchedAt: form.dispatchedAt,
          proofReference: form.proofReference || undefined,
          lines: [
            {
              materialVersionId: form.materialVersionId,
              declaredQuantity: form.declaredQuantity,
              unit: form.unit,
            },
          ],
        }),
      });
      setFeedback({ tone: "info", text: "Dispatch recorded. The receiver must confirm what arrived; dispatch is not recovery." });
      setForm((current) => ({
        ...current,
        declaredQuantity: "",
        proofReference: "",
        dispatchedAt: localDateTimeValue(),
      }));
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const submitReceipt = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!receipt) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/transfers/${receipt.transfer.id}/receipt`, token, {
        method: "POST",
        body: JSON.stringify({
          receiverOrgId: user?.roles.includes("platform_admin") ? receipt.transfer.receiverOrgId : undefined,
          receivedWeight: receipt.receivedWeight,
          acceptedAmount: receipt.acceptedAmount,
          rejectedAmount: receipt.rejectedAmount || "0",
          qualityCategory: receipt.qualityCategory || undefined,
          contaminationCategory: receipt.contaminationCategory || undefined,
          proofReference: receipt.proofReference || undefined,
          discrepancyReason: receipt.discrepancyReason || undefined,
        }),
      });
      setFeedback({ tone: "info", text: "Receipt confirmed. Any difference from the declared quantity is recorded as a reconciliation exception." });
      setReceipt(null);
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const submitRecovery = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!recovery) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/transfers/${recovery.transfer.id}/recovery`, token, {
        method: "POST",
        body: JSON.stringify({
          orgId: user?.roles.includes("platform_admin") ? recovery.transfer.receiverOrgId : undefined,
          outcome: recovery.outcome,
          confirmedAmount: recovery.confirmedAmount || undefined,
          proofReference: recovery.proofReference || undefined,
          note: recovery.note || undefined,
        }),
      });
      setFeedback({ tone: "info", text: "Downstream recovery recorded. Only this confirmation counts as recovered material." });
      setRecovery(null);
      await load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const outgoingPages = Math.max(1, Math.ceil(outgoing.length / pageSize));
  const safeOutgoingPage = Math.min(outgoingPage, outgoingPages);
  const outgoingItems = outgoing.slice((safeOutgoingPage - 1) * pageSize, safeOutgoingPage * pageSize);
  const incomingPages = Math.max(1, Math.ceil(incoming.length / pageSize));
  const safeIncomingPage = Math.min(incomingPage, incomingPages);
  const incomingItems = incoming.slice((safeIncomingPage - 1) * pageSize, safeIncomingPage * pageSize);

  return (
    <div className="content">
      <p className="page-intro">
        Dispatch, receipt and recovery are separate confirmations. A dispatched transfer is in transit, not recycled;
        the receiver records what actually arrived, and only a recovery confirmation supports a downstream figure.
      </p>

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <Panel title="Dispatch material" aside={<span className="status status-neutral">sender records</span>}>
        <form className="form-grid" onSubmit={submitDispatch}>
          <div className="form-field">
            <label htmlFor="transfer-site">Source site</label>
            <select
              id="transfer-site"
              required
              value={form.sourceSiteId}
              onChange={(event) => setForm({ ...form, sourceSiteId: event.target.value })}
            >
              <option value="">Select site</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="transfer-receiver">Receiver organisation</label>
            <select
              id="transfer-receiver"
              required
              value={form.receiverOrgId}
              onChange={(event) => setForm({ ...form, receiverOrgId: event.target.value })}
            >
              <option value="">Select receiver</option>
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.displayName}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="transfer-material">Material</label>
            <select
              id="transfer-material"
              required
              value={form.materialVersionId}
              onChange={(event) => setForm({ ...form, materialVersionId: event.target.value })}
            >
              <option value="">Select material</option>
              {materials.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.materialCode} · {material.displayLabel}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="transfer-quantity">Declared quantity</label>
            <input
              id="transfer-quantity"
              type="number"
              min="0.001"
              step="0.001"
              required
              value={form.declaredQuantity}
              onChange={(event) => setForm({ ...form, declaredQuantity: event.target.value })}
              placeholder="0.000"
            />
          </div>
          <div className="form-field">
            <label htmlFor="transfer-unit">Unit</label>
            <select id="transfer-unit" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })}>
              <option value="kg">kg</option>
              <option value="unit">units</option>
              <option value="litre">litres</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="transfer-dispatched">Dispatched at</label>
            <input
              id="transfer-dispatched"
              type="datetime-local"
              required
              value={form.dispatchedAt}
              onChange={(event) => setForm({ ...form, dispatchedAt: event.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="transfer-proof">Proof reference</label>
            <input
              id="transfer-proof"
              value={form.proofReference}
              onChange={(event) => setForm({ ...form, proofReference: event.target.value })}
              placeholder="Waybill or ticket reference"
            />
          </div>
          <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Recording…" : "Record dispatch"}
            </button>
          </div>
        </form>
      </Panel>

      <Panel
        title="Outgoing transfers"
        aside={<span className="status status-neutral">{outgoing.length} in scope</span>}
        flush
      >
        {outgoing.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">
              ○
            </span>
            <h3>No transfers yet</h3>
            <p>Dispatches from your organisation appear here with their declared quantity and status.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Transfer</th>
                  <th scope="col">Receiver</th>
                  <th scope="col">Dispatched</th>
                  <th scope="col" className="num">
                    Declared
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {outgoingItems.map((transfer) => {
                  const status = transferStatus(transfer.status);
                  return (
                    <tr key={transfer.id}>
                      <td>
                        <strong>{transfer.id.slice(0, 8)}</strong>
                        <div className="muted">{transfer.proofReference ?? "No proof reference"}</div>
                      </td>
                      <td>{orgName.get(transfer.receiverOrgId) ?? "Unknown receiver"}</td>
                      <td>{fmtDateTime(transfer.dispatchedAt)}</td>
                      <td className="num">{declaredLabel(transfer)}</td>
                      <td>
                        <Status label={status.label} tone={status.tone} />
                        {transfer.status === "confirmed" && <div className="muted">{recoveryLabel(transfer)}</div>}
                        {exceptionLabel(transfer) && <div className="muted">{exceptionLabel(transfer)}</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={safeOutgoingPage} pageSize={pageSize} total={outgoing.length} onPage={setOutgoingPage} />
      </Panel>

      <Panel
        title="Incoming transfers"
        aside={<span className="status status-neutral">{incoming.length} in scope</span>}
        flush
      >
        {incoming.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">
              ○
            </span>
            <h3>Nothing incoming</h3>
            <p>Transfers addressed to your organisation appear here for receipt and recovery confirmation.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Transfer</th>
                  <th scope="col">Sender</th>
                  <th scope="col">Dispatched</th>
                  <th scope="col" className="num">
                    Declared
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {incomingItems.map((transfer) => {
                  const status = transferStatus(transfer.status);
                  const total = declaredTotal(transfer);
                  return (
                    <tr key={transfer.id}>
                      <td>
                        <strong>{transfer.id.slice(0, 8)}</strong>
                        <div className="muted">{transfer.proofReference ?? "No proof reference"}</div>
                      </td>
                      <td>{orgName.get(transfer.orgId) ?? "Unknown sender"}</td>
                      <td>{fmtDateTime(transfer.dispatchedAt)}</td>
                      <td className="num">{declaredLabel(transfer)}</td>
                      <td>
                        <Status label={status.label} tone={status.tone} />
                        {transfer.status === "confirmed" && <div className="muted">{recoveryLabel(transfer)}</div>}
                        {exceptionLabel(transfer) && <div className="muted">{exceptionLabel(transfer)}</div>}
                      </td>
                      <td>
                        <div className="row-actions">
                          {transfer.status === "dispatched" && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                setReceipt({
                                  transfer,
                                  receivedWeight: total === null ? "" : String(total),
                                  acceptedAmount: total === null ? "" : String(total),
                                  rejectedAmount: "0",
                                  qualityCategory: "",
                                  contaminationCategory: "",
                                  proofReference: transfer.proofReference ?? "",
                                  discrepancyReason: "",
                                })
                              }
                            >
                              Confirm receipt
                            </button>
                          )}
                          {transfer.status === "confirmed" && !transfer.recovery && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() =>
                                setRecovery({
                                  transfer,
                                  outcome: "recycled",
                                  confirmedAmount:
                                    transfer.receipt?.acceptedAmount ??
                                    (total === null ? "" : String(total)),
                                  proofReference: "",
                                  note: "",
                                })
                              }
                            >
                              Confirm recovery
                            </button>
                          )}
                          {transfer.recovery && <span className="muted">Recovery recorded</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={safeIncomingPage} pageSize={pageSize} total={incoming.length} onPage={setIncomingPage} />
      </Panel>

      <p className="page-foot">
        Declared ≠ received ≠ recovered. Missing downstream evidence stays unknown rather than becoming zero.
      </p>

      {receipt && (
        <Modal title="Confirm receipt" onClose={() => setReceipt(null)}>
          <form className="form-grid" onSubmit={submitReceipt}>
            <div className="form-field">
              <label htmlFor="receipt-received">Received weight</label>
              <input
                id="receipt-received"
                type="number"
                min="0"
                step="0.001"
                required
                value={receipt.receivedWeight}
                onChange={(event) => setReceipt({ ...receipt, receivedWeight: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="receipt-accepted">Accepted amount</label>
              <input
                id="receipt-accepted"
                type="number"
                min="0"
                step="0.001"
                required
                value={receipt.acceptedAmount}
                onChange={(event) => setReceipt({ ...receipt, acceptedAmount: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="receipt-rejected">Rejected amount</label>
              <input
                id="receipt-rejected"
                type="number"
                min="0"
                step="0.001"
                value={receipt.rejectedAmount}
                onChange={(event) => setReceipt({ ...receipt, rejectedAmount: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="receipt-quality">Quality category</label>
              <input
                id="receipt-quality"
                value={receipt.qualityCategory}
                onChange={(event) => setReceipt({ ...receipt, qualityCategory: event.target.value })}
                placeholder="e.g. grade_a"
              />
            </div>
            <div className="form-field">
              <label htmlFor="receipt-contamination">Contamination category</label>
              <input
                id="receipt-contamination"
                value={receipt.contaminationCategory}
                onChange={(event) => setReceipt({ ...receipt, contaminationCategory: event.target.value })}
                placeholder="e.g. mixed_plastics"
              />
            </div>
            <div className="form-field">
              <label htmlFor="receipt-proof">Proof reference</label>
              <input
                id="receipt-proof"
                value={receipt.proofReference}
                onChange={(event) => setReceipt({ ...receipt, proofReference: event.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="receipt-discrepancy">Discrepancy reason</label>
              <input
                id="receipt-discrepancy"
                value={receipt.discrepancyReason}
                onChange={(event) => setReceipt({ ...receipt, discrepancyReason: event.target.value })}
                placeholder="Required if received differs from declared"
              />
            </div>
            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Confirm receipt"}
              </button>
              <button className="btn" type="button" onClick={() => setReceipt(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      {recovery && (
        <Modal title="Confirm downstream recovery" onClose={() => setRecovery(null)}>
          <form className="form-grid" onSubmit={submitRecovery}>
            <div className="form-field">
              <label htmlFor="recovery-outcome">Outcome</label>
              <select
                id="recovery-outcome"
                value={recovery.outcome}
                onChange={(event) =>
                  setRecovery({ ...recovery, outcome: event.target.value as RecoveryDraft["outcome"] })
                }
              >
                <option value="recycled">Recycled</option>
                <option value="processed">Processed</option>
                <option value="accepted">Accepted at facility</option>
                <option value="rejected">Rejected</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="recovery-amount">Confirmed amount</label>
              <input
                id="recovery-amount"
                type="number"
                min="0"
                step="0.001"
                value={recovery.confirmedAmount}
                onChange={(event) => setRecovery({ ...recovery, confirmedAmount: event.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="recovery-proof">Proof reference</label>
              <input
                id="recovery-proof"
                value={recovery.proofReference}
                onChange={(event) => setRecovery({ ...recovery, proofReference: event.target.value })}
              />
            </div>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="recovery-note">Note</label>
              <input
                id="recovery-note"
                value={recovery.note}
                onChange={(event) => setRecovery({ ...recovery, note: event.target.value })}
              />
            </div>
            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Confirm recovery"}
              </button>
              <button className="btn" type="button" onClick={() => setRecovery(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
