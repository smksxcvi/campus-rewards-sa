import { Link } from "react-router-dom";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../content/site";

const FAQS = [
  {
    q: "Is Campus Rewards SA live yet?",
    a: "Not as a public programme. We are building and testing the platform with synthetic pilot data. The staff portal shows what the operational model is designed to do; no real student, partner or material data is being processed on this site.",
  },
  {
    q: "Can students sign up for rewards now?",
    a: "Not yet. Participant accounts and the student portal are planned for a later phase. The current build focuses on the staff workflow that records, verifies and reconciles material before any reward is awarded.",
  },
  {
    q: "How are rewards calculated?",
    a: "Points are intended to be awarded only after a verifier accepts a deposit. The reward basis is the verified quantity, not the quantity a collector first submits. The rules engine and catalogue are being built so that points stay traceable to a verified event.",
  },
  {
    q: "What happens if a transfer is short or contaminated?",
    a: "Dispatch, receipt and downstream recovery are recorded separately. A difference between declared and received material becomes a reconciliation exception with a reason and evidence. Missing downstream confirmation stays unknown rather than becoming zero.",
  },
  {
    q: "Which materials are supported?",
    a: "The pilot catalogue currently covers PET, HDPE #2 and metal packaging. Material versions are controlled so historical records keep the definition that applied when they were captured.",
  },
  {
    q: "How do universities or brands get involved?",
    a: "Start a conversation through the contact form or email us. We are looking for pilot partners who want to test collection, participation and reporting together, with clear boundaries on what is operational and what is still under development.",
  },
  {
    q: "What data does the public site collect?",
    a: "The public site does not use advertising trackers. If you send an enquiry, we store the details you choose to provide so we can respond. The staff portal uses a secure session cookie and audit logging. Read the privacy notice for the full picture.",
  },
  {
    q: "Are the figures on this site real impact results?",
    a: "No. Figures shown in the staff portal are synthetic pilot data for testing. Public material avoids presenting modelled or illustrative numbers as measured outcomes.",
  },
];

export default function Faq() {
  return (
    <div className="site-page">
      <section className="site-section">
        <div className="site-container site-info">
          <p className="site-eyebrow">Frequently asked questions</p>
          <h1>Straight answers about where this is going.</h1>
          <p className="site-section-lead">
            Campus Rewards SA is a developing initiative. These answers separate what is being built from what is
            already operational.
          </p>

          <div className="site-faq">
            {FAQS.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <p className="site-note">
            Still have a question? <Link to="/contact">Send an enquiry</Link> or email{" "}
            <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </section>
    </div>
  );
}
