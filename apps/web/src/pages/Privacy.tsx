import { Link } from "react-router-dom";

export default function Privacy() {
  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif", color: "#18365D" }}>
      <h1>Privacy notice (draft)</h1>
      <p><strong>Not legally approved.</strong> This page is a placeholder pending review by a qualified South African legal/privacy adviser.</p>
      <p>Campus Rewards SA (SMKSXCVI) is committed to POPIA-aware data handling: minimal data, synthetic data in demos, no SA ID/DOB collection, private evidence with expiring links, append-only audit, retention rules, and data-subject rights (access/correction/deletion/objection/withdrawal).</p>
      <p>See the full working drafts in <code>docs/legal/</code>. Contact details and Information Officer information are added before live use.</p>
      <p><Link to="/">Back</Link></p>
    </div>
  );
}
