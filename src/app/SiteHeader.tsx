"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import MegaMenu from "@/app/MegaMenu";
import RmvBrand from "@/app/RmvBrand";

type SiteHeaderProps = {
  homePage?: boolean;
};

export default function SiteHeader({
  homePage = false
}: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="site-header-brand-area">
          <Link className="brand" href={homePage ? "#overview" : "/"} aria-label="RMV Audits home">
            <RmvBrand header />
          </Link>
          <span className="header-brand-divider" aria-hidden="true" />
        </div>
        <nav className="desktop-nav" aria-label="Main navigation">
          <MegaMenu />
          <div className="header-actions">
            <Link
              className="button button-compact advisor-button"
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
                window.history.replaceState(window.history.state, "", "#footer");
                footer.scrollIntoView({
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                  block: "end"
                });
              }}
            >
              Contact Us <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
