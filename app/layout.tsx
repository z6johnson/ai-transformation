import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Transformation Practice — OSI, UC San Diego",
  description:
    "Workspace for the AI Transformation Practice: AI-assisted Layer 1 lifecycle mapping and the executive measurement dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const passwordMode = (process.env.AUTH_MODE || "password") !== "proxy";
  const year = new Date().getFullYear();

  return (
    <html lang="en">
      <body>
        <a className="sr-only sr-only-focusable" href="#main-content">
          Skip to main content
        </a>
        <header className="layout-header">
          <section className="layout-title" aria-label="AI Transformation Practice">
            <div className="layout-container container">
              <a className="title-header title-header-large" href="/">
                AI Transformation Practice
              </a>
              <a
                className="title-header title-header-short"
                href="/"
                aria-hidden="true"
                tabIndex={-1}
              >
                AITP
              </a>
              <a className="title-logo" href="https://www.ucsd.edu">
                UC San Diego
              </a>
            </div>
          </section>
        </header>
        <SiteNav showLogout={passwordMode} />
        <main className="layout-main" id="main-content" role="main">
          <div className="container app-content">{children}</div>
        </main>
        <footer className="footer">
          <div className="container">
            <div className="footer-grid">
              <div className="footer-grid__main">
                <p>
                  <span>UC San Diego 9500 Gilman Dr. La Jolla, CA 92093 (858) 534-2230</span>
                  <br />
                  <span>
                    Copyright &copy; {year} Regents of the University of California. All rights
                    reserved.
                  </span>
                </p>
                <ul className="footer-links">
                  <li>
                    <a href="https://accessibility.ucsd.edu/">Accessibility</a>
                  </li>
                  <li>
                    <a href="https://ucsd.edu/about/privacy.html">Privacy</a>
                  </li>
                  <li>
                    <a href="https://ucsd.edu/about/terms-of-use.html">Terms of Use</a>
                  </li>
                </ul>
              </div>
              <div className="footer-grid__logo">
                <img
                  src="https://cdn.ucsd.edu/developer/decorator/5.0.2/img/ucsd-footer-logo-white.png"
                  alt="UC San Diego"
                  className="img-responsive footer-logo"
                />
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
