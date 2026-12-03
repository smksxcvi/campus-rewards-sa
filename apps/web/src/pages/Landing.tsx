import { Link } from "react-router-dom";
import {
  AUDIENCES,
  CONTACT_EMAIL,
  CONTACT_MAILTO,
  DATA_PILLARS,
  PILLARS,
  STATUS_ROWS,
  STEPS,
} from "../content/site";

const CHART_BARS = [38, 58, 46, 72, 64, 84, 56, 76];

export default function Landing() {
  return (
    <div className="site-page">
      <section className="site-hero">
        <div className="site-container">
          <p className="site-eyebrow">Campus Rewards SA</p>
          <h1>
            Making recycling rewarding.
            <br />
            Making impact measurable.
          </h1>
          <p className="site-lead">
            Campus Rewards SA is developing a recycling model that connects participation, rewards and material
            recovery with useful information for institutions.
          </p>
          <div className="site-actions">
            <Link className="site-btn site-btn-primary" to="/#how-it-works">
              Explore the model
            </Link>
            <a className="site-btn" href={CONTACT_MAILTO}>
              Discuss a partnership
            </a>
          </div>
          <p className="site-fine">
            Starting with a proposed university pilot, we're exploring how everyday recycling can create
            environmental, behavioural and institutional value.
          </p>

          <div className="site-track" aria-label="Participation, material recovery and data">
            {["Participation", "Material recovery", "Data & insights"].map((label, index) => (
              <div className="site-track-item" key={label}>
                <span className={index === 2 ? "site-track-dot is-active" : "site-track-dot"} aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <p className="site-track-note">Linking participation, material recovery and institutional insight.</p>
        </div>
      </section>

      <section className="site-section" id="opportunity">
        <div className="site-container">
          <p className="site-eyebrow">The opportunity</p>
          <h2>A recycling bin is only the beginning.</h2>
          <p className="site-section-lead">
            Successful recycling programmes need more than collection infrastructure. They need consistent
            participation, reliable recovery pathways and visibility into what's happening.
          </p>
          <div className="site-grid site-grid-3">
            {PILLARS.map((pillar) => (
              <article className="site-cell" key={pillar.title}>
                <h3>{pillar.title}</h3>
                <p>{pillar.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section" id="how-it-works">
        <div className="site-container">
          <p className="site-eyebrow">How it works</p>
          <h2>One action. Five steps.</h2>
          <p className="site-section-lead">
            A connected process bringing participation, incentives, recovery and measurement together.
          </p>
          <ol className="site-steps">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="site-step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="site-note">Connecting behaviour, recovery and data in one loop.</p>
        </div>
      </section>

      <section className="site-section" id="data">
        <div className="site-container">
          <p className="site-eyebrow">Data and institutional reporting</p>
          <h2>From recycling activity to useful information.</h2>
          <p className="site-section-lead">
            CRSA is being designed to help institutions understand participation patterns, material flows and
            programme performance — not simply count collection volumes.
          </p>

          <div className="site-grid site-grid-3 site-data-grid">
            {DATA_PILLARS.map((pillar, index) => (
              <article className="site-data-cell" key={pillar.title}>
                <span className="site-data-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{pillar.title}</h3>
                <p>{pillar.body}</p>
              </article>
            ))}
          </div>

          <div className="site-concept">
            <div className="site-concept-head">
              <div>
                <p className="site-eyebrow">Institutional programme view</p>
                <h3>Concept interface</h3>
              </div>
              <span className="site-badge">Illustrative only</span>
            </div>

            <div className="site-concept-grid">
              <div className="site-concept-card">
                <span className="site-concept-index">01</span>
                <h4>Participation overview</h4>
                <div className="site-stat">
                  <strong>1&nbsp;284</strong>
                  <span>verified deposits</span>
                </div>
                <div className="site-spark" aria-hidden="true">
                  {CHART_BARS.slice(0, 6).map((height, index) => (
                    <span key={index} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <p className="site-concept-note">Illustrative view · No live data</p>
              </div>

              <div className="site-concept-card">
                <span className="site-concept-index">02</span>
                <h4>Material category breakdown</h4>
                <ul className="site-mix">
                  <li>
                    <span>PET</span>
                    <span className="site-mix-bar">
                      <span style={{ width: "62%" }} />
                    </span>
                    <span>62%</span>
                  </li>
                  <li>
                    <span>HDPE</span>
                    <span className="site-mix-bar">
                      <span style={{ width: "23%" }} />
                    </span>
                    <span>23%</span>
                  </li>
                  <li>
                    <span>Metal</span>
                    <span className="site-mix-bar">
                      <span style={{ width: "15%" }} />
                    </span>
                    <span>15%</span>
                  </li>
                </ul>
                <p className="site-concept-note">Illustrative view · No live data</p>
              </div>

              <div className="site-concept-card">
                <span className="site-concept-index">03</span>
                <h4>Collection activity and recovery</h4>
                <div className="site-chart" aria-hidden="true">
                  {CHART_BARS.map((height, index) => (
                    <span key={index} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="site-chart-legend">
                  <span>
                    <i className="is-submitted" aria-hidden="true" /> Submitted
                  </span>
                  <span>
                    <i className="is-accepted" aria-hidden="true" /> Accepted
                  </span>
                </div>
                <p className="site-concept-note">Illustrative view · No live data</p>
              </div>
            </div>

            <div className="site-concept-foot">
              <span>Reporting period · Illustrative selector</span>
              <span>Illustrative dashboard concept. Not connected to live operational data.</span>
            </div>
          </div>

          <div className="site-portal-bridge">
            <div>
              <p className="site-eyebrow">Staff access</p>
              <h3>The operational portal is live behind this site.</h3>
              <p>
                Institution, verification, transfers, finance and platform staff sign in to the portal. Figures
                shown there are scoped to the signed-in account and carry their definition and basis.
              </p>
            </div>
            <Link className="site-btn site-btn-primary" to="/login">
              Staff sign in
            </Link>
          </div>

          <p className="site-note">
            Designed to turn recycling activity into information institutions can use to evaluate and improve their
            programmes.
          </p>
        </div>
      </section>

      <section className="site-section" id="approach">
        <div className="site-container">
          <p className="site-eyebrow">Our approach</p>
          <h2>Built through collaboration.</h2>
          <p className="site-section-lead">
            Campus Rewards SA brings together the people and organisations needed to connect recycling participation,
            material recovery and measurement.
          </p>

          <div className="site-grid site-grid-2 site-audience-grid">
            {AUDIENCES.map((audience) => (
              <Link className="site-audience" to={`/${audience.slug}`} key={audience.slug}>
                <div>
                  <h3>{audience.title}</h3>
                  <p>{audience.body}</p>
                </div>
                <span className="site-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section" id="status">
        <div className="site-container">
          <div className="site-status-head">
            <div>
              <p className="site-eyebrow">Where we are</p>
              <h2>Development and partner validation</h2>
            </div>
            <p>
              We are refining the operating model, exploring technology and verification requirements, developing a
              proposed rewards mechanism and exploring potential material recovery partnerships.
            </p>
          </div>

          <p className="site-status-note">
            A proposed initial pilot at the University of Pretoria is being explored. Any implementation depends on
            institutional approval and partner readiness.
          </p>

          <dl className="site-status-list">
            {STATUS_ROWS.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="site-section" id="talk">
        <div className="site-container">
          <div className="site-cta">
            <p className="site-eyebrow">Partner with us</p>
            <h2>Help us build what comes next.</h2>
            <p>
              We're looking to connect with organisations and individuals who can contribute to developing, testing
              and implementing the Campus Rewards SA model.
            </p>
            <div className="site-actions">
              <a className="site-btn site-btn-primary" href={CONTACT_MAILTO}>
                Start a conversation
              </a>
              <a className="site-cta-email" href={CONTACT_MAILTO}>
                {CONTACT_EMAIL}
              </a>
            </div>
            <div className="site-cta-grid">
              {[
                ["Host a pilot", "Universities and institutions exploring a proposed pilot."],
                ["Build with us", "Technology developers, researchers and implementation partners."],
                ["Support the programme", "Brands and organisations interested in rewards and campaigns."],
                ["Recover with us", "Recyclers, buy-back centres and upcyclers interested in recovery."],
              ].map(([title, body]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="site-section site-section-last">
        <div className="site-container">
          <p className="site-eyebrow">Campus is the starting point, not the destination.</p>
          <p className="site-future">
            Universities <span aria-hidden="true">→</span> Corporate campuses <span aria-hidden="true">→</span>{" "}
            Shopping centres <span aria-hidden="true">→</span> Events <span aria-hidden="true">→</span> Communities
          </p>
        </div>
      </section>
    </div>
  );
}
