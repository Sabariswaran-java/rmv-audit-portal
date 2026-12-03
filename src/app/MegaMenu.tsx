"use client";

import Fuse from "fuse.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import {
  useEffect,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { fetchApi } from "@/app/apiClient";

type NavigationNode = {
  id: number;
  category: string;
  groupName: string;
  label: string;
  slug: string;
  route: string;
  children: NavigationNode[];
};

type SearchEntry = {
  category: string;
  label: string;
  groupName: string;
  route: string;
  path: string;
};

const DEFAULT_NAVIGATION: NavigationNode[] = [
  { id: 1, category: "SERVICES", groupName: "", label: "Services", slug: "services", route: "#services", children: [] },
  { id: 15, category: "CALCULATORS", groupName: "", label: "Calculators", slug: "calculators", route: "#calculators", children: [] },
  { id: 31, category: "BULLETINS", groupName: "", label: "Bulletins", slug: "bulletins", route: "/resources/bulletins", children: [] },
  { id: 48, category: "UTILITIES", groupName: "", label: "Utilities", slug: "utilities", route: "/resources/utilities", children: [] },
  { id: 64, category: "LINKS", groupName: "", label: "Links", slug: "links", route: "/resources/links", children: [] },
  { id: 69, category: "ACTS", groupName: "", label: "Acts", slug: "acts", route: "/resources/acts", children: [] },
  { id: 103, category: "RULES", groupName: "", label: "Rules", slug: "rules", route: "/resources/rules", children: [] },
  { id: 119, category: "FORMS", groupName: "", label: "Forms", slug: "forms", route: "/resources/forms", children: [] }
];

const NAVIGATION_CACHE_KEY = "rmv-audits-navigation-tree";

function menuHref(node: Pick<NavigationNode, "category" | "slug" | "route">) {
  if (node.category === "SERVICES") return `/services/${encodeURIComponent(node.slug)}`;
  if (node.category === "CALCULATORS") return `/calculators/${encodeURIComponent(node.slug)}`;
  if (node.category !== "LINKS" && /^https?:\/\//.test(node.route)) return node.route;
  return `/directory/${encodeURIComponent(node.category.toLowerCase())}/${encodeURIComponent(node.slug)}`;
}

function ScrollArea({ className, children }: { className: string; children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ visible: false, height: 30, offset: 0 });

  const measure = useCallback((element: HTMLElement) => {
    if (element.scrollHeight <= element.clientHeight) {
      setIndicator((current) => current.visible ? { ...current, visible: false } : current);
      return;
    }
    const height = Math.max(12, (element.clientHeight / element.scrollHeight) * 100);
    const offset = (element.scrollTop / (element.scrollHeight - element.clientHeight)) * (100 - height);
    setIndicator({ visible: true, height, offset });
  }, []);

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (contentRef.current) measure(contentRef.current);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [children, measure]);

  return (
    <div className="mega-scroll-viewport">
      <div className={className} onScroll={(event) => measure(event.currentTarget)} ref={contentRef}>
        {children}
      </div>
      {indicator.visible && (
        <span aria-hidden="true" className="mega-scroll-track">
          <span
            className="mega-scroll-thumb"
            style={{
              height: `${indicator.height}%`,
              transform: `translateY(${indicator.offset / indicator.height * 100}%)`
            }}
          />
        </span>
      )}
    </div>
  );
}

export default function MegaMenu({ mobileContactAction }: { mobileContactAction: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [tree, setTree] = useState<NavigationNode[]>(DEFAULT_NAVIGATION);
  const [activeCategory, setActiveCategory] = useState("");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offlineNotice, setOfflineNotice] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const panelMotion = {
    initial: prefersReducedMotion ? false : { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 },
    transition: {
      duration: prefersReducedMotion ? 0 : 0.22,
      ease: [0.22, 1, 0.36, 1] as const
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchApi<NavigationNode[]>("/api/v1/navigation/tree", controller.signal)
      .then((items) => {
        if (!Array.isArray(items) || items.length === 0) {
          throw new Error("Navigation service unavailable.");
        }
        setTree(items);
        setError("");
        localStorage.setItem(NAVIGATION_CACHE_KEY, JSON.stringify(items));
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        const cached = localStorage.getItem(NAVIGATION_CACHE_KEY);
        if (cached) {
          try {
            const items = JSON.parse(cached) as NavigationNode[];
            if (Array.isArray(items) && items.length > 0) {
              setTree(items);
              setOfflineNotice("The live directory is unavailable; showing the last database-backed menu saved on this device.");
              return;
            }
          } catch {
            localStorage.removeItem(NAVIGATION_CACHE_KEY);
          }
        }
        setError(cause instanceof Error ? cause.message : "Navigation service unavailable.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) searchInputRef.current?.focus();
  }, [mobileSearchOpen]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setActiveCategory("");
        setSearchOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (activeCategory || searchOpen)) {
        setActiveCategory("");
        setSearch("");
        setSearchOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [activeCategory, searchOpen]);

  const searchEntries = useMemo(() => {
    const entries: SearchEntry[] = [];
    const visit = (node: NavigationNode, path: string[]) => {
      const currentPath = [...path, node.label];
      if (path.length > 0 && node.children.length === 0) {
        entries.push({
          category: node.category,
          groupName: node.groupName,
          label: node.label,
          route: menuHref(node),
          path: currentPath.join(" · ")
        });
      }
      node.children.forEach((child) => visit(child, currentPath));
    };
    tree.forEach((node) => visit(node, []));
    return entries;
  }, [tree]);

  const searchResults = useMemo(
    () => search.trim()
      ? new Fuse(searchEntries, {
          keys: [
            { name: "label", weight: 0.6 },
            { name: "groupName", weight: 0.2 },
            { name: "category", weight: 0.15 },
            { name: "path", weight: 0.05 }
          ],
          threshold: 0.36,
          ignoreLocation: true
        }).search(search).slice(0, 18).map((result) => result.item)
      : [],
    [search, searchEntries]
  );

  const active = tree.find((node) => node.category === activeCategory);
  const groups = useMemo(() => {
    if (!active) return [];
    const grouped = new Map<string, NavigationNode[]>();
    active.children.forEach((node) => {
      if (node.children.length) {
        grouped.set(node.label, node.children);
      } else {
        const group = node.groupName || "Explore";
        grouped.set(group, [...(grouped.get(group) ?? []), node]);
      }
    });
    const entries = [...grouped.entries()];
    if (active.category === "BULLETINS") {
      const gstIndex = entries.findIndex(([, items]) => items.some((node) => node.label.toLowerCase() === "gst"));
      if (gstIndex >= 0) {
        const [gstGroup, gstItems] = entries.splice(gstIndex, 1)[0];
        gstItems.sort((left, right) => Number(right.label.toLowerCase() === "gst") - Number(left.label.toLowerCase() === "gst"));
        entries.unshift([gstGroup, gstItems]);
      }
    }
    return entries;
  }, [active]);

  function closeMenu() {
    setActiveCategory("");
    setSearch("");
    setSearchOpen(false);
  }

  function navigateMenuItems(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;

    const panel = event.target instanceof Element ? event.target.closest(".mega-panel") : null;
    if (!panel) {
      if (event.key === "ArrowDown") {
        const openPanel = menuRef.current?.querySelector(".mega-panel");
        const firstItem = openPanel?.querySelector<HTMLElement>(".header-search input, a[href]");
        if (firstItem) {
          event.preventDefault();
          firstItem.focus();
        }
      }
      return;
    }

    const items = [...panel.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]")];
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex = currentIndex;
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
    if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;
    event.preventDefault();
    items[nextIndex]?.focus();
  }

  return (
    <div className={mobileSearchOpen ? "mega-menu mobile-search-open" : "mega-menu"} onKeyDown={navigateMenuItems} ref={menuRef}>
      <div className="mega-menu-bar" aria-label="Regulatory navigation">
        <div className="mega-category-links">
          {tree.map((item) => {
            const isOpen = activeCategory === item.category;
            return (
              <div className="mega-menu-item" key={item.id}>
                <button
                  aria-controls={`navigation-${item.id}`}
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  className={isOpen ? "mega-trigger active" : "mega-trigger"}
                  onClick={(event) => {
                    triggerRef.current = event.currentTarget;
                    setSearch("");
                    setSearchOpen(false);
                    setActiveCategory(isOpen ? "" : item.category);
                  }}
                >
                  {item.label}<ChevronDown size={11} />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      {...panelMotion}
                      className="mega-panel category-panel"
                      id={`navigation-${item.id}`}
                      role="region"
                      aria-label={`${item.label} menu`}
                    >
                      {loading ? (
                        <p className="mega-state">Loading menu from the regulatory directory...</p>
                      ) : error ? (
                        <p className="mega-state api-error">The menu could not be loaded: {error}</p>
                      ) : groups.length ? (
                        <ScrollArea className="mega-groups">
                          {groups.map(([group, items]) => (
                            <section className="mega-group" key={group}>
                              <h3>{group}</h3>
                              {items.map((entry) => (
                                <a href={menuHref(entry)} key={entry.id} onClick={closeMenu}>
                                  {entry.label}{/^https?:\/\//.test(entry.route) && <ArrowUpRight size={11} />}
                                </a>
                              ))}
                            </section>
                          ))}
                        </ScrollArea>
                      ) : (
                        <p className="mega-state">No directory entries are available in this category.</p>
                      )}
                      {offlineNotice && <p className="mega-state">{offlineNotice}</p>}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
        <div className="mega-search-wrap">
          <label className="header-search">
            <Search aria-hidden="true" size={16} />
            <input
              aria-controls="navigation-search"
              aria-label="Search services, calculators, bulletins, utilities, links, acts, rules and forms"
              autoComplete="off"
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchOpen(Boolean(event.target.value.trim()));
              }}
              onFocus={() => setSearchOpen(Boolean(search.trim()))}
              placeholder="Search..."
              type="search"
              value={search}
              ref={searchInputRef}
            />
          </label>
          <AnimatePresence>
            {searchOpen && search.trim() && (
              <motion.div
                {...panelMotion}
                className="mega-panel search-panel"
                id="navigation-search"
                role="region"
                aria-label="Live navigation search results"
              >
                {loading ? (
                  <p className="mega-state">Loading menu from the regulatory directory...</p>
                ) : error ? (
                  <p className="mega-state api-error">The menu could not be loaded: {error}</p>
                ) : (
                  <ScrollArea className="mega-results">
                    {searchResults.length ? searchResults.map((entry) => (
                      <a className="mega-result" href={entry.route} key={`${entry.category}-${entry.path}`} onClick={closeMenu}>
                        <span><b>{entry.label}</b><small>{entry.path}</small></span><ArrowUpRight size={14} />
                      </a>
                    )) : <p className="mega-state">No matching menu entries.</p>}
                  </ScrollArea>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="mobile-nav-utilities">
        <button
          aria-expanded={mobileSearchOpen}
          className="mobile-search-toggle"
          onClick={() => {
            if (mobileSearchOpen) {
              setSearch("");
              setSearchOpen(false);
            }
            setMobileSearchOpen(!mobileSearchOpen);
          }}
          type="button"
        >
          <Search aria-hidden="true" size={17} /> Search
        </button>
        {mobileContactAction}
      </div>
    </div>
  );
}
