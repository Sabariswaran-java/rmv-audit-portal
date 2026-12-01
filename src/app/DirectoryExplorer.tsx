"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, FileSearch, Search, ShieldCheck } from "lucide-react";
import SiteHeader from "@/app/SiteHeader";

type NavigationNode = {
  id: number;
  category: string;
  groupName: string;
  label: string;
  slug: string;
  route: string;
  children: NavigationNode[];
};

type ResourceItem = {
  code: string;
  title: string;
  category: string;
  summary: string;
  jurisdiction: string;
  section: string | null;
  effectiveDate: string | null;
  downloadUrl: string | null;
};

type ServiceOffering = {
  id: number;
  title: string;
  category: string;
  description: string;
  regulatoryRef: string;
  iconName: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const NAVIGATION_CACHE_KEY = "rmv-audits-navigation-tree";

function flatten(nodes: NavigationNode[]): NavigationNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children ?? [])]);
}

function readableSlug(slug: string) {
  return slug.split("-").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function getResourceDomain(category: string, label: string, slug: string, groupName = "") {
  const topic = `${category} ${groupName} ${label} ${slug}`.toLowerCase();
  if (/gst|cgst|igst|gstr|hsn|sac|indirect tax|service tax|sales tax|customs|excise|\bvat\b/.test(topic)) return "gst";
  if (/rera|ibc|insolvency|real estate/.test(topic)) return "rera & ibc";
  if (/corporate|company|companies|roc|llp|governance/.test(topic)) return "corporate";
  if (/labour|payroll|employee|provident fund|\besi\b|\bpf\b/.test(topic)) return "labour";
  return "direct tax";
}

function resourceText(resource: ResourceItem) {
  return normalize(`${resource.title} ${resource.code} ${resource.category} ${resource.summary}`);
}

function resourceRank(resource: ResourceItem, label: string, domain: string) {
  const title = normalize(resource.title);
  const summary = normalize(resource.summary);
  const text = resourceText(resource);
  const tokens = normalize(label).split(/\s+/).filter((token) => token.length > 2 && !["the", "and", "for", "from", "with"].includes(token));
  let score = normalize(resource.category) === domain ? 3 : 0;
  for (const token of tokens) {
    if (title.includes(token)) score += 6;
    else if (text.includes(token)) score += 3;
    else if (summary.includes(token)) score += 2;
  }
  if (/\bforms?\b/.test(label.toLowerCase()) && /\b(form|itr-|gstr-|aoc-|mgt-|adt-)/i.test(resource.title)) score += 8;
  if (/\brules?\b/.test(label.toLowerCase()) && /\brules?\b/i.test(resource.title)) score += 8;
  if (/\bacts?\b/.test(label.toLowerCase()) && /\bacts?\b/i.test(resource.title)) score += 8;
  return score;
}

function getCached<T>(key: string): T | null {
  const value = localStorage.getItem(key);
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

async function loadRecords<T>(path: string, signal: AbortSignal) {
  const key = `rmv-audits-cache:${path}`;
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
      signal,
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`Directory service returned ${response.status}.`);
    const data = await response.json() as T;
    localStorage.setItem(key, JSON.stringify(data));
    return { data, cached: false };
  } catch (cause) {
    if (cause instanceof Error && cause.name === "AbortError") throw cause;
    const data = getCached<T>(key);
    if (data !== null) return { data, cached: true };
    throw cause;
  }
}

export default function DirectoryExplorer({ category, slug }: { category: string; slug: string }) {
  const [navigationItem, setNavigationItem] = useState<NavigationNode | null>(null);
  const [siblings, setSiblings] = useState<NavigationNode[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offlineNotice, setOfflineNotice] = useState("");
  const servicePage = category.toLowerCase() === "services";

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadPage() {
      setLoading(true);
      setError("");
      setOfflineNotice("");
      try {
        let tree: NavigationNode[];
        let fromCache = false;
        try {
          const result = await loadRecords<NavigationNode[]>("/api/v1/navigation/tree", controller.signal);
          tree = result.data;
          fromCache = result.cached;
        } catch (cause) {
          const cached = getCached<NavigationNode[]>(NAVIGATION_CACHE_KEY);
          if (!cached) throw cause;
          tree = cached;
          fromCache = true;
        }
        const nodes = flatten(tree);
        const item = nodes.find((node) =>
          node.category.toLowerCase() === category.toLowerCase() && node.slug === slug
        );
        if (!item) throw new Error("This menu item is not present in the active navigation directory.");
        if (!active) return;
        setNavigationItem(item);
        setSiblings(nodes.filter((node) =>
          node.category === item.category && node.slug !== item.slug && node.children.length === 0
        ));
        if (fromCache) setOfflineNotice("Showing previously loaded database-backed navigation because the API is unavailable.");

        const resourceResult = await loadRecords<ResourceItem[]>(
          "/api/v1/resources",
          controller.signal
        );
        if (active) {
          setResources(resourceResult.data);
          if (resourceResult.cached) setOfflineNotice("Showing cached database records because the API is unavailable.");
        }

        if (servicePage) {
          const serviceResult = await loadRecords<ServiceOffering[]>("/api/v1/services", controller.signal);
          if (active) {
            setServices(serviceResult.data);
            if (serviceResult.cached) setOfflineNotice("Showing cached database service records because the API is unavailable.");
          }
        }
      } catch (cause) {
        if (!active || (cause instanceof Error && cause.name === "AbortError")) return;
        setError(cause instanceof Error ? cause.message : "The directory could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPage();
    return () => {
      active = false;
      controller.abort();
    };
  }, [category, servicePage, slug]);

  const relatedServices = useMemo(() => {
    if (!navigationItem) return { items: [] as ServiceOffering[], specific: false };
    const wanted = normalize(navigationItem.label);
    const exact = services.filter((service) =>
      normalize(service.category) === wanted || normalize(service.title) === wanted
    );
    if (exact.length) return { items: exact, specific: true };
    const terms = normalize(`${navigationItem.label} ${slug.replace(/-/g, " ")}`)
      .split(/\s+/).filter((term) => term.length > 2);
    const matched = services.filter((service) => {
      const content = normalize(`${service.title} ${service.category} ${service.description} ${service.regulatoryRef}`);
      return terms.some((term) => content.includes(term));
    });
    return { items: matched.length ? matched : services, specific: matched.length > 0 };
  }, [navigationItem, services, slug]);

  const resourceDomain = navigationItem
    ? getResourceDomain(category, navigationItem.label, slug, navigationItem.groupName)
    : getResourceDomain(category, readableSlug(slug), slug);
  const domainResources = useMemo(() => {
    const selected = resources.filter((resource) => normalize(resource.category) === resourceDomain);
    return selected.length ? selected : resources;
  }, [resourceDomain, resources]);
  const rankedResources = useMemo(() => {
    const label = navigationItem?.label ?? readableSlug(slug);
    return domainResources
      .map((resource) => ({ resource, score: resourceRank(resource, label, resourceDomain) }))
      .sort((left, right) => right.score - left.score || left.resource.title.localeCompare(right.resource.title));
  }, [domainResources, navigationItem, resourceDomain, slug]);
  const resourceSearchMiss = Boolean(query.trim()) && !domainResources.some((resource) =>
    resourceText(resource).includes(normalize(query))
  );
  const visibleResources = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (terms.length) {
      const matched = rankedResources.filter(({ resource }) => {
        const text = resourceText(resource);
        return terms.some((term) => text.includes(term) || (term.endsWith("s") && text.includes(term.slice(0, -1))));
      });
      if (matched.length) return matched.slice(0, 30).map(({ resource }) => resource);
    }
    return rankedResources.slice(0, 18).map(({ resource }) => resource);
  }, [query, rankedResources]);
  const visibleServices = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    if (!lowerQuery) return relatedServices.items;
    return relatedServices.items.filter((service) =>
      `${service.title} ${service.category} ${service.description} ${service.regulatoryRef}`.toLowerCase().includes(lowerQuery)
    );
  }, [query, relatedServices]);

  const title = navigationItem?.label ?? readableSlug(slug);
  const externalUrl = navigationItem && /^https?:\/\//.test(navigationItem.route)
    ? navigationItem.route
    : "";

  return (
    <main className="directory-page">
      <SiteHeader />
      <section className="directory-content section-shell">
        <div className="eyebrow"><span className="eyebrow-line" /> {category.toUpperCase()} · DATABASE DIRECTORY</div>
        <h1>{title}</h1>
        <p className="directory-intro">
          This view is assembled from the active navigation, service, and statutory-resource records.
          Confirm current applicability before relying on any reference.
        </p>
        {loading && <p className="directory-state">Loading live directory records...</p>}
        {error && <p className="directory-state api-error" role="alert">{error}</p>}
        {offlineNotice && <p className="directory-state" role="status">{offlineNotice}</p>}
        {resourceSearchMiss && (
          <p className="directory-state" role="status">
            No exact match for “{query}”; showing the closest records in {resourceDomain}.
          </p>
        )}

        {navigationItem && (
          <div className="directory-toolbar">
            <label className="search-box">
              <Search size={17} />
              <input
                aria-label={`Search ${title} records`}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${title} records...`}
                type="search"
                value={query}
              />
            </label>
            {externalUrl && (
              <a className="button" href={externalUrl} target="_blank" rel="noreferrer">
                Open official link <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        )}

        {servicePage && (
          <section className="directory-block">
            <div className="directory-block-heading">
              <div><span className="eyebrow"><span className="eyebrow-line" /> ACTIVE SERVICE CATALOG</span><h2>Scope &amp; regulatory references</h2></div>
              <a className="button" href={`/?inquiry=1&service=${encodeURIComponent(title)}`}>Discuss this service <ArrowUpRight size={15} /></a>
            </div>
            <div className="directory-service-grid">
              <AnimatePresence initial={false}>
                {visibleServices.map((service, index) => (
                  <motion.article
                    animate={{ opacity: 1, y: 0 }}
                    className="directory-card"
                    exit={{ opacity: 0, y: -5 }}
                    initial={{ opacity: 0, y: 8 }}
                    key={service.id}
                    layout
                    transition={{ duration: 0.2, delay: Math.min(index * 0.02, 0.12) }}
                  >
                    <span className="service-category">{service.category}</span>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <div className="directory-reference"><strong>Applicable reference</strong><span>{service.regulatoryRef}</span></div>
                    <Link href={`/?inquiry=1&service=${encodeURIComponent(service.title)}`} className="service-link">
                      Request a consultation <ArrowUpRight size={14} />
                    </Link>
                  </motion.article>
                ))}
              </AnimatePresence>
              {!services.length && !loading && <p className="directory-state">No service catalog records are available from the API or saved cache.</p>}
              {services.length > 0 && !visibleServices.length && query.trim() && <p className="directory-state">No service record matches this search.</p>}
            </div>
            {services.length > 0 && !relatedServices.specific && (
              <p className="directory-note">No service offering is specifically tagged to this category in the active catalog; the current service records are shown for comparison.</p>
            )}
            <p className="directory-note">
              Detailed deliverables and statutory timelines are shown only when supplied in the database records.
              No additional obligations are inferred here.
            </p>
          </section>
        )}

        <section className="directory-block">
          <div className="directory-block-heading">
            <div><span className="eyebrow"><span className="eyebrow-line" /> {servicePage ? "RELATED STATUTORY RECORDS" : "LIVE DATABASE RECORDS"}</span><h2>{servicePage ? "Applicable references" : `Explore ${title}`}</h2></div>
            <span className="directory-count">
              {loading ? "Loading database records..." : visibleResources.length ? `${visibleResources.length} relevant records` : "Database records unavailable"}
            </span>
          </div>
          <div className="directory-records">
            <AnimatePresence initial={false}>
              {visibleResources.map((resource, index) => (
                <motion.article
                  animate={{ opacity: 1, y: 0 }}
                  className="directory-record"
                  initial={{ opacity: 0, y: 8 }}
                  key={resource.code}
                  layout
                  transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.12) }}
                >
                <FileSearch size={17} />
                <div>
                  <h3>{resource.title}</h3>
                  <span>{resource.code} · {resource.category} · {resource.jurisdiction}</span>
                  <p>{resource.summary}</p>
                </div>
                {resource.downloadUrl && (
                  <a aria-label={`Open ${resource.title} official source`} href={resource.downloadUrl} target="_blank" rel="noreferrer">
                    <ArrowUpRight size={15} />
                  </a>
                )}
                </motion.article>
              ))}
            </AnimatePresence>
            {!visibleResources.length && !loading && (
              <p className="directory-state">
                No statutory-resource rows are available for this directory in the current database. The active navigation record and related menu items remain available below.
              </p>
            )}
          </div>
          <aside className="directory-disclaimer"><ShieldCheck size={16} /> References are informational; verify the current law, notification, date, and applicability.</aside>
        </section>

        <section className="directory-block">
          <div className="directory-block-heading">
            <div><span className="eyebrow"><span className="eyebrow-line" /> RELATED MENU ITEMS</span><h2>Continue exploring</h2></div>
          </div>
          <div className="directory-siblings">
            {siblings.map((sibling) => (
              <Link
                href={sibling.category === "SERVICES"
                  ? `/services/${encodeURIComponent(sibling.slug)}`
                  : `/directory/${encodeURIComponent(sibling.category.toLowerCase())}/${encodeURIComponent(sibling.slug)}`}
                key={sibling.id}
              >
                {sibling.label}<ArrowUpRight size={14} />
              </Link>
            ))}
            {!siblings.length && !loading && <p className="directory-state">No related menu entries are available.</p>}
          </div>
        </section>
      </section>
    </main>
  );
}
