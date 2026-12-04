import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "../content/site";

const NAV = [
  { to: "/#how-it-works", label: "How it works" },
  { to: "/#data", label: "The data" },
  { to: "/#approach", label: "Our approach" },
  { to: "/#talk", label: "Partner with us" },
];

const AUDIENCE_LINKS = [
  { to: "/students", label: "Students" },
  { to: "/universities", label: "Institutions" },
  { to: "/brands", label: "Brands" },
  { to: "/recovery-partners", label: "Recovery partners" },
];

const TITLES: Record<string, string> = {
  "/": "Campus Rewards SA | Making recycling rewarding",
  "/students": "For Students — Campus Rewards SA",
  "/universities": "For Universities & Institutions — Campus Rewards SA",
  "/brands": "For Brands & Strategic Partners — Campus Rewards SA",
  "/recovery-partners": "For Recovery Partners — Campus Rewards SA",
  "/faq": "FAQs — Campus Rewards SA",
  "/privacy": "Privacy notice — Campus Rewards SA",
  "/terms": "Terms of use — Campus Rewards SA",
  "/contact": "Contact — Campus Rewards SA",
};

type Theme = "light" | "dark";

export default function SiteLayout() {
  const { pathname, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem("crsa_site_theme") === "dark" ? "dark" : "light",
  );

  useEffect(() => {
    localStorage.setItem("crsa_site_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.title = TITLES[pathname] ?? "Campus Rewards SA";
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
    if (hash) {
      const id = hash.slice(1);
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [pathname, hash]);

  return (
    <div className="site" data-theme={theme}>
      <a className="site-skip" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-container site-header-inner">
          <Link to="/" className="site-brand" aria-label="Campus Rewards SA home">
            <span className="site-brand-name">Campus Rewards SA</span>
            <span className="site-brand-sub">A project of SMKSXCVI</span>
          </Link>

          <nav className="site-nav" aria-label="Primary">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="site-header-actions">
            <Link to="/login" className="site-btn site-btn-quiet site-btn-sm site-staff-link">
              Staff sign in
            </Link>
            <button
              type="button"
              className="site-icon-btn"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M12 2v2.4M12 19.6V22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2 12h2.4M19.6 12H22M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            <button
              type="button"
              className="site-icon-btn site-menu-btn"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="site-mobile-nav">
            <div className="site-container">
              <nav aria-label="Mobile">
                {NAV.map((item) => (
                  <Link key={item.to} to={item.to}>
                    {item.label}
                  </Link>
                ))}
                <div className="site-mobile-group">
                  <span>Audiences</span>
                  {AUDIENCE_LINKS.map((item) => (
                    <Link key={item.to} to={item.to}>
                      {item.label}
                    </Link>
                  ))}
                </div>
                <Link to="/login" className="site-btn site-btn-primary site-mobile-staff">
                  Staff sign in
                </Link>
              </nav>
            </div>
          </div>
        )}
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-container site-footer-grid">
          <div className="site-footer-brand">
            <span className="site-brand-name">Campus Rewards SA</span>
            <p>Making recycling rewarding. Making impact measurable.</p>
            <p className="site-footer-small">
              A developing initiative connecting recycling participation, rewards, material recovery and useful
              information for institutions.
            </p>
            <p className="site-footer-small">
              An initiative of{" "}
              <a href="https://smksxcvi.lovable.app/" target="_blank" rel="noreferrer">
                SMKSXCVI (Pty) Ltd
              </a>
            </p>
          </div>

          <div className="site-footer-col">
            <h2>Explore</h2>
            {NAV.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
            <Link to="/faq">FAQs</Link>
          </div>

          <div className="site-footer-col">
            <h2>Audiences</h2>
            {AUDIENCE_LINKS.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </div>

          <div className="site-footer-col">
            <h2>Contact</h2>
            <a href={CONTACT_MAILTO}>{CONTACT_EMAIL}</a>
            <Link to="/contact">Send an enquiry</Link>
            <Link to="/login">Staff sign in</Link>
            <span className="site-footer-note">Participant accounts are not open yet.</span>
          </div>
        </div>

        <div className="site-container site-footer-bottom">
          <span>© 2026 Campus Rewards SA</span>
          <span className="site-footer-legal">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <span>Proposed University of Pretoria pilot · Developing model</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
