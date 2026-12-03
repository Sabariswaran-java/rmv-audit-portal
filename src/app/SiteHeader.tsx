"use client";

import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import MegaMenu from "@/app/MegaMenu";
import RmvBrand from "@/app/RmvBrand";

type SiteHeaderProps = {
  homePage?: boolean;
};

export default function SiteHeader({
  homePage = false
}: SiteHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  function contactLink(className: string) {
    return (
      <Link
        className={className}
        href={homePage ? "#footer" : "/#footer"}
        scroll={false}
        onClick={(event) => {
          if (!homePage) {
            window.sessionStorage.setItem("rmv-audits-scroll-to-footer", "true");
            return;
          }
          const footer = document.getElementById("footer");
          if (!footer) return;
          event.preventDefault();
          setMobileMenuOpen(false);
          window.history.replaceState(window.history.state, "", "#footer");
          footer.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "end"
          });
        }}
      >
        Contact Us <ArrowUpRight size={15} />
      </Link>
    );
  }

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileMenuButtonRef.current?.focus();
        }
      }}
    >
      <div className="site-header-inner">
        <div className="site-header-brand-area">
          <Link className="brand" href={homePage ? "#overview" : "/"} aria-label="RMV Audits home">
            <RmvBrand header />
          </Link>
          <span className="header-brand-divider" aria-hidden="true" />
        </div>
        <button
          ref={mobileMenuButtonRef}
          aria-controls="primary-navigation"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen((open) => !open)}
          type="button"
        >
          <Menu aria-hidden="true" size={22} />
        </button>
        <nav
          className={mobileMenuOpen ? "desktop-nav mobile-nav-open" : "desktop-nav"}
          id="primary-navigation"
          aria-label="Main navigation"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a")) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <div className="mobile-drawer-header">
            <Link className="brand" href={homePage ? "#overview" : "/"} aria-label="RMV Audits home" onClick={() => setMobileMenuOpen(false)}>
              <RmvBrand header />
            </Link>
            <button
              aria-label="Close menu"
              className="mobile-drawer-close"
              onClick={() => {
                setMobileMenuOpen(false);
                mobileMenuButtonRef.current?.focus();
              }}
              type="button"
            >
              <X aria-hidden="true" size={23} />
            </button>
          </div>
          <MegaMenu mobileContactAction={contactLink("button button-compact advisor-button")} />
          <div className="header-actions">
            {contactLink("button button-compact advisor-button")}
          </div>
        </nav>
      </div>
    </header>
  );
}
