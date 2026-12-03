export function fmtNumber(value: number | null | undefined, maxFractionDigits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Unknown";
  const fixed = value.toFixed(maxFractionDigits).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
  const [whole, fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return fraction ? `${grouped},${fraction}` : grouped;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "No activity";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  }).format(date);
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Johannesburg",
  }).format(date);
}

export function fmtAge(hours: number): string {
  if (hours < 1) return "under 1 h";
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function humaniseAction(action: string): string {
  return action.replace(/[._]/g, " ");
}

export type StatusTone = "neutral" | "info" | "ok" | "warn" | "bad";

export function eventStatus(status: string): { label: string; tone: StatusTone } {
  switch (status) {
    case "draft":
      return { label: "Draft", tone: "neutral" };
    case "submitted":
      return { label: "Submitted", tone: "info" };
    case "pending_verification":
      return { label: "Pending verification", tone: "info" };
    case "accepted":
      return { label: "Accepted", tone: "ok" };
    case "partially_accepted":
      return { label: "Partially accepted", tone: "warn" };
    case "rejected":
      return { label: "Rejected", tone: "bad" };
    case "transferred":
      return { label: "Transferred", tone: "info" };
    case "downstream_confirmed":
      return { label: "Downstream confirmed", tone: "ok" };
    case "cancelled_reversed":
      return { label: "Reversed", tone: "neutral" };
    default:
      return { label: status.replace(/_/g, " "), tone: "neutral" };
  }
}

export function transferStatus(status: string): { label: string; tone: StatusTone } {
  switch (status) {
    case "dispatched":
      return { label: "In transit", tone: "info" };
    case "received":
      return { label: "Received", tone: "ok" };
    case "confirmed":
      return { label: "Recovery confirmed", tone: "ok" };
    case "exception":
      return { label: "Exception", tone: "bad" };
    default:
      return { label: status.replace(/_/g, " "), tone: "neutral" };
  }
}

export function orgTypeLabel(type: string): string {
  switch (type) {
    case "institution":
      return "University";
    case "recycler":
      return "Recovery partner";
    case "brand":
      return "Brand / sponsor";
    case "crsa":
      return "Programme operator";
    case "buyback":
      return "Buy-back centre";
    default:
      return "Other";
  }
}

export function qualityTone(status: string): StatusTone {
  switch (status) {
    case "pass":
      return "ok";
    case "warning":
      return "warn";
    case "action":
      return "bad";
    default:
      return "neutral";
  }
}
