import { Link } from "react-router-dom";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../content/site";

export default function Terms() {
  return (
    <div className="site-page">
      <section className="site-section">
        <div className="site-container site-info">
          <p className="site-eyebrow">Terms of use</p>
          <h1>Using this developing site.</h1>
          <p className="site-section-lead">
            These terms are a plain-language draft for the pilot website. They do not create a contract for recycling,
            reward, sponsorship or commercial services, and they are not legal advice.
          </p>

          <h2>What this site is</h2>
          <p>
            Campus Rewards SA is a developing initiative of SMKSXCVI (Pty) Ltd. The public site explains the model and
            lets you contact us. The staff portal is a restricted operational tool for authorised users. Features
            described as planned or under development are not live commitments.
          </p>

          <h2>No live reward or recycling offer</h2>
          <p>
            Nothing on this site is an offer of points, cash, rewards, collection services or material purchase.
            Reward values, material acceptance rules and partner terms remain subject to pilot agreements and may
            change. Illustrative figures and synthetic pilot data are not measured impact results.
          </p>

          <h2>Staff accounts</h2>
          <p>
            Staff accounts are issued by CRSA or a participating organisation. You must keep credentials and second
            factors private, use the portal only for authorised purposes, and report suspected compromise promptly.
            Access may be suspended to protect the platform or investigate misuse.
          </p>

          <h2>Acceptable use</h2>
          <ul>
            <li>Do not attempt to access another organisation's records or another person's account.</li>
            <li>Do not upload malware, unlawful content or evidence you are not authorised to hold.</li>
            <li>Do not scrape, probe or interfere with the service or its security controls.</li>
            <li>Do not present synthetic or modelled figures as verified real-world outcomes.</li>
          </ul>

          <h2>Availability and changes</h2>
          <p>
            The site is provided as-is while it is being built. We may change, suspend or withdraw features, and we do
            not promise uninterrupted availability. To the extent permitted by law, SMKSXCVI is not liable for loss
            arising from reliance on a developing or illustrative feature.
          </p>

          <h2>Privacy and contact</h2>
          <p>
            Our <Link to="/privacy">privacy notice</Link> explains how we handle personal information. Questions about
            these terms can be sent to <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>.
          </p>

          <p className="site-note">Draft for pilot review · not yet legally approved · December 2026</p>
        </div>
      </section>
    </div>
  );
}
