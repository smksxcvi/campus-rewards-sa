import { useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../lib/auth";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../content/site";

const TYPES = [
  { value: "university", label: "University or institution" },
  { value: "brand", label: "Brand or strategic partner" },
  { value: "recovery_partner", label: "Recovery partner" },
  { value: "student", label: "Student or participant" },
  { value: "general", label: "General enquiry" },
];

interface FormState {
  name: string;
  email: string;
  organisation: string;
  enquiryType: string;
  message: string;
  consent: boolean;
}

const EMPTY: FormState = {
  name: "",
  email: "",
  organisation: "",
  enquiryType: "general",
  message: "",
  consent: false,
};

export default function Contact() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!form.consent) {
      setError("Please confirm that we may use your details to respond.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          organisation: form.organisation || undefined,
          enquiryType: form.enquiryType,
          message: form.message,
        }),
      });
      const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
      if (!response.ok) {
        const message = Array.isArray(body?.message) ? body.message.join(" ") : body?.message;
        throw new Error(message || "The enquiry could not be sent.");
      }
      setSent(true);
      setForm(EMPTY);
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "The enquiry could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="site-page">
      <section className="site-section">
        <div className="site-container site-contact">
          <div>
            <p className="site-eyebrow">Contact</p>
            <h1>Start a conversation.</h1>
            <p className="site-section-lead">
              Tell us what you are exploring — a campus pilot, a brand partnership, recovery capacity or a research
              question. We will reply by email.
            </p>
            <p>
              Prefer email? Write to <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
            </p>
            <p className="site-note">
              We use your details only to respond to this enquiry. See the <Link to="/privacy">privacy notice</Link>.
            </p>
          </div>

          <div className="site-contact-card">
            {sent ? (
              <div className="site-success" role="status">
                <h2>Enquiry received</h2>
                <p>Thank you. We have recorded your message and will reply to the email address you provided.</p>
                <button className="site-btn" type="button" onClick={() => setSent(false)}>
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form className="site-contact-form" onSubmit={submit}>
                {error && (
                  <div className="site-error" role="alert">
                    <span aria-hidden="true">!</span>
                    <span>{error}</span>
                  </div>
                )}

                <div className="site-field">
                  <label htmlFor="enquiry-name">Name</label>
                  <input
                    id="enquiry-name"
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </div>

                <div className="site-field">
                  <label htmlFor="enquiry-email">Email</label>
                  <input
                    id="enquiry-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </div>

                <div className="site-field">
                  <label htmlFor="enquiry-organisation">Organisation (optional)</label>
                  <input
                    id="enquiry-organisation"
                    name="organisation"
                    autoComplete="organization"
                    maxLength={160}
                    value={form.organisation}
                    onChange={(event) => setForm({ ...form, organisation: event.target.value })}
                  />
                </div>

                <div className="site-field">
                  <label htmlFor="enquiry-type">What is this about?</label>
                  <select
                    id="enquiry-type"
                    name="enquiryType"
                    value={form.enquiryType}
                    onChange={(event) => setForm({ ...form, enquiryType: event.target.value })}
                  >
                    {TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="site-field">
                  <label htmlFor="enquiry-message">Message</label>
                  <textarea
                    id="enquiry-message"
                    name="message"
                    required
                    minLength={10}
                    maxLength={4000}
                    rows={6}
                    value={form.message}
                    onChange={(event) => setForm({ ...form, message: event.target.value })}
                  />
                </div>

                <label className="site-check">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(event) => setForm({ ...form, consent: event.target.checked })}
                  />
                  <span>
                    I agree that CRSA may use these details to respond to my enquiry, as described in the{" "}
                    <Link to="/privacy">privacy notice</Link>.
                  </span>
                </label>

                <button className="site-btn site-btn-primary" type="submit" disabled={busy}>
                  {busy ? "Sending…" : "Send enquiry"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
