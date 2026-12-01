"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function isSection(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/engagements");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteNav({ showLogout }: { showLogout: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (pathname === "/login") return null;

  const items = [
    { href: "/", label: "Engagements" },
    { href: "/dashboard", label: "Dashboard" },
  ];

  return (
    <nav className="navbar navbar-default navbar-static-top" aria-label="Primary">
      <div className="container">
        <div className="navbar-header">
          <button
            type="button"
            className={`navbar-toggle${open ? "" : " collapsed"}`}
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-nav"
          >
            <span className="sr-only">Toggle navigation</span>
            <span className="mobile-nav-bars">
              <span className="icon-bar" />
              <span className="icon-bar" />
              <span className="icon-bar" />
            </span>
            <span className="mobile-nav-icon">MENU</span>
          </button>
          <div className="col-sm-4 pull-right visible-xs-block">
            <img
              src="https://cdn.ucsd.edu/developer/decorator/5.0.2/img/ucsd-footer-logo-white.png"
              alt="UC San Diego"
              className="img-responsive header-logo"
            />
          </div>
        </div>
        <div className={`collapse navbar-collapse${open ? " in" : ""}`} id="site-nav">
          <ul className="nav navbar-nav">
            {items.map((item) => {
              const active = isSection(pathname, item.href);
              return (
                <li key={item.href} className={active ? "active" : undefined}>
                  <a href={item.href} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </a>
                </li>
              );
            })}
            {showLogout ? (
              <li className="nav-signout">
                <form action="/api/auth/logout" method="post">
                  <button type="submit" className="btn btn-link navbar-btn">
                    Sign out
                  </button>
                </form>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </nav>
  );
}
