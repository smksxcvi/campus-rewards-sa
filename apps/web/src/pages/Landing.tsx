import { Link } from "react-router-dom";

const SECTIONS = [
  { title: "Hero", body: "Campus Rewards SA connects students, universities, businesses and recycling partners through a platform that makes campus recycling easier to participate in, easier to manage and easier to measure." },
  { title: "How it works", body: "Recycle → Verify → Reward → Recover → Measure. Every material movement is tracked from student deposit to downstream partner confirmation." },
  { title: "Stakeholders", body: "Students earn rewards. Universities get verified impact data. PROs and brands fund measurable programmes. Recovery partners confirm receipts." },
  { title: "Platform", body: "Multi-tenant, RVM-independent, three ledgers (material / rewards / financial), append-only audit, POPIA-aware." },
  { title: "Rewards", body: "Points unlock practical and experiential rewards. Points have no fixed rand value. No cash withdrawals or P2P transfers in the MVP." },
  { title: "Universities", body: "Verified material flows, participation, contamination rates, targets, monthly/quarterly/annual reports, exports." },
  { title: "PRO & corporate", body: "Programme funding, budgets, allocations, expenditure, restricted vs unrestricted funds, campaign performance." },
  { title: "Traceability", body: "Deposit → verification → collection → sorting → batch → dispatch → partner receipt → acceptance → recovery confirmation. Unknown ≠ zero." },
  { title: "Impact", body: "Stage-labelled metrics M1–M7 with written definitions. No automated carbon claims without an approved methodology." },
  { title: "Partner with CRSA", body: "University enquiries, PRO programmes, brand sponsorships, recovery partnerships." },
  { title: "FAQ", body: "What materials? PET, HDPE #2, metal packaging (pilot). Where? University of Pretoria (pilot). How are rewards funded? Partner sponsorship and PRO programmes." },
  { title: "Privacy & terms", body: "Privacy notice, data subject rights, retention, security safeguards. Contact and Information Regulator details published." },
];

export default function Landing() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", color: "#18365D" }}>
      <header style={{ background: "#18365D", color: "white", padding: "16px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>Campus Rewards SA</strong>
        <nav style={{ display: "flex", gap: 16, fontSize: 14 }}>
          <a href="#how" style={{ color: "white", textDecoration: "none" }}>How it works</a>
          <a href="#stakeholders" style={{ color: "white", textDecoration: "none" }}>Stakeholders</a>
          <a href="#partner" style={{ color: "white", textDecoration: "none" }}>Partner</a>
          <Link to="/login" style={{ color: "white", textDecoration: "none", background: "#2459C4", padding: "6px 12px", borderRadius: 4 }}>Student login</Link>
        </nav>
      </header>
      <section style={{ padding: "64px 32px", background: "#F0F3F7", textAlign: "center" }}>
        <h1 style={{ fontSize: 40, margin: 0 }}>Making recycling rewarding.</h1>
        <h1 style={{ fontSize: 40, margin: "0 0 16px", color: "#23966B" }}>Making impact measurable.</h1>
        <p style={{ maxWidth: 640, margin: "0 auto 24px", color: "#444" }}>{SECTIONS[0].body}</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <a href="#partner" style={{ background: "#2459C4", color: "white", padding: "12px 20px", borderRadius: 4, textDecoration: "none", fontWeight: 600 }}>Partner with CRSA</a>
          <a href="#how" style={{ background: "white", color: "#18365D", padding: "12px 20px", borderRadius: 4, textDecoration: "none", fontWeight: 600, border: "1px solid #18365D" }}>Explore the platform</a>
        </div>
      </section>
      <main style={{ maxWidth: 960, margin: "0 auto", padding: 32 }}>
        {SECTIONS.slice(1).map((s) => (
          <section key={s.title} id={s.title.toLowerCase().replace(/\s+/g, "-")} style={{ marginBottom: 32 }}>
            <h2 style={{ color: "#18365D", borderBottom: "2px solid #23966B", paddingBottom: 4, display: "inline-block" }}>{s.title}</h2>
            <p style={{ color: "#333", lineHeight: 1.6 }}>{s.body}</p>
          </section>
        ))}
        <section id="partner" style={{ background: "#18365D", color: "white", padding: 24, borderRadius: 8, marginTop: 32 }}>
          <h2 style={{ margin: "0 0 8px" }}>Partnership enquiries</h2>
          <p style={{ margin: 0, opacity: 0.9 }}>University enquiries, PRO programmes, brand sponsorships, recovery partnerships — contact CRSA via the details on this page. Feature status is labelled honestly: operational, under development, or planned.</p>
        </section>
      </main>
      <footer style={{ background: "#F0F3F7", padding: 24, textAlign: "center", fontSize: 12, color: "#666", marginTop: 32 }}>
        Campus Rewards SA · SMKSXCVI (Pty) Ltd · Privacy notice · Terms · Contact · Status: pilot (University of Pretoria)
      </footer>
    </div>
  );
}
