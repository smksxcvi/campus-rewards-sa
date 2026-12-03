import { Link } from "react-router-dom";
import type { Audience } from "../content/site";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../content/site";

export default function AudiencePage({ audience }: { audience: Audience }) {
  const isUniversities = audience.slug === "universities";
  const isStudents = audience.slug === "students";

  return (
    <div className="site-page site-audience-page">
      <section className="site-page-hero">
        <div className="site-container">
          <p className="site-eyebrow">{audience.eyebrow}</p>
          <h1>{audience.title}</h1>
          <p className="site-lead">{audience.intro}</p>
          {audience.extra && <p className="site-fine">{audience.extra}</p>}

          <div className="site-actions">
            <a className="site-btn site-btn-primary" href={CONTACT_MAILTO}>
              Let's Talk
            </a>
            <a className="site-cta-email" href={CONTACT_MAILTO}>
              {CONTACT_EMAIL}
            </a>
          </div>

          <Link className="site-back" to="/">
            <span aria-hidden="true">←</span> Back to overview
          </Link>
        </div>
      </section>

      <section className="site-section">
        <div className="site-container site-audience-body">
          <aside className="site-audience-aside">
            {audience.involved ? (
              <>
                <p className="site-eyebrow">Who's involved</p>
                <ul className="site-chips">
                  {audience.involved.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="site-loop">
                {["Recycle", "Verify", "Reward", "Recover", "Measure"].map((step, index) => (
                  <span key={step} className="site-loop-step">
                    <span className="site-loop-name">{step}</span>
                    {index < 4 && <span className="site-loop-arrow" aria-hidden="true">→</span>}
                  </span>
                ))}
              </div>
            )}
          </aside>

          <div className="site-audience-main">
            {audience.sections?.map((section) => (
              <article className="site-prose-block" key={section.title}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </article>
            ))}

            {audience.tags && (
              <ul className="site-tags" aria-label="Development priorities">
                {audience.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            )}

            {isStudents && (
              <div className="site-callout">
                <p className="site-eyebrow">Pilot status</p>
                <h2>Participant accounts are not open yet.</h2>
                <p>
                  The model is being developed towards a proposed University of Pretoria pilot. If the pilot
                  proceeds, participants will be invited directly through their institution — there is no public
                  student sign-up.
                </p>
              </div>
            )}

            {audience.slug === "brands" && (
              <div className="site-callout">
                <p className="site-eyebrow">How it could work</p>
                <h2>Fund the reward, see the participation.</h2>
                <p>
                  Brands and strategic partners could support the reward pool or a specific campaign, with
                  participation and recovery reporting attached to the programme. This is a developing model; any
                  campaign would be scoped with the institution and the programme operator.
                </p>
              </div>
            )}

            {audience.slug === "recovery-partners" && (
              <div className="site-callout">
                <p className="site-eyebrow">Chain of custody</p>
                <h2>Receipt is a separate checkpoint.</h2>
                <p>
                  The model treats dispatch, receipt, acceptance and recovery confirmation as distinct records.
                  Recovery partners would confirm what actually arrived and what was processed, so downstream
                  quantities are evidenced rather than inferred.
                </p>
              </div>
            )}

            {isUniversities && (
              <div className="site-portal-bridge site-portal-bridge-compact">
                <div>
                  <p className="site-eyebrow">Institution staff</p>
                  <h2>Access the institution portal.</h2>
                  <p>
                    Staff accounts sign in to review collections, verification queues, transfers and reports. Every
                    figure is scoped to the account's organisation and carries its definition and basis.
                  </p>
                </div>
                <Link className="site-btn site-btn-primary" to="/login">
                  Staff sign in
                </Link>
              </div>
            )}

            <p className="site-note">
              This page describes a developing model, not a live public service. Implementation depends on
              institutional approval and partner readiness.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
