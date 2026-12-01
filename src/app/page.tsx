"use client";

import Fuse from "fuse.js";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ChevronDown,
  Clock3,
  Facebook,
  FileCheck2,
  FileSearch,
  Instagram,
  Linkedin,
  Landmark,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  X
} from "lucide-react";
import {
  ComponentType,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { createPortal } from "react-dom";
import RmvBrand from "@/app/RmvBrand";
import SiteHeader from "@/app/SiteHeader";

type CalculatorMode = "gst" | "audit" | "interest" | "emi" | "capital";
type InterestMode = "delay" | "refund";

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

type ServiceDisplayCategory = "Audit & Assurance" | "Tax & GST" | "CFO & Finance" | "Corporate & Global";
type ServiceFilterCategory = "All Services" | ServiceDisplayCategory;
type ServiceDetailsField = { label: string; value: string };
type ServiceDisplayGroup = {
  key: string;
  title: string;
  category: ServiceDisplayCategory;
  offerings: ServiceOffering[];
  summary: string;
  references: string[];
};

type ComplianceMetric = {
  id: number;
  metricTitle: string;
  completionPercentage: number;
  status: string;
  updatedTimestamp: string;
};

type ComplianceSnapshot = {
  metrics: ComplianceMetric[];
  refreshedAt: string;
};

type TaxRate = {
  code: string;
  rateType: string;
  description: string;
  rate: number;
  effectiveFrom: string;
};

type ContactDetails = {
  officeName: string;
  officeAddress: string;
  officeCityRegion: string;
  email: string;
  phone: string;
  advisoryHours: string;
  timeZone: string;
  mapUrl: string;
  socials: {
    twitter: string;
    facebook: string;
    instagram: string;
    whatsapp: string;
  };
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const DEFAULT_SOCIALS = {
  twitter: "https://x.com/",
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  whatsapp: "https://www.whatsapp.com/"
};
const CONTACT_FALLBACK: ContactDetails = {
  officeName: "RMV Audits",
  officeAddress: "Office location details are available on request.",
  officeCityRegion: "",
  email: "",
  phone: "",
  advisoryHours: "By appointment; submit an inquiry to confirm availability.",
  timeZone: "",
  mapUrl: "",
  socials: DEFAULT_SOCIALS
};

const socialNetworks = [
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin },
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "facebook", label: "Facebook", Icon: Facebook },
  { key: "twitter", label: "Twitter (X)", Icon: X },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle }
] as const;

const serviceIconMap: Record<string, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  ShieldCheck,
  FileCheck2,
  Landmark,
  Clock3
};

const SERVICE_FILTERS: ServiceFilterCategory[] = [
  "All Services",
  "Audit & Assurance",
  "Tax & GST",
  "CFO & Finance",
  "Corporate & Global"
];
const MERGED_SERVICE_TITLES: Record<string, string> = {
  "audit-assurance": "Audit & Assurance",
  "cfo-services": "CFO Services",
  "corporate-governance": "Corporate Governance"
};

function getServiceDisplayCategory(service: ServiceOffering): ServiceDisplayCategory {
  const serviceText = `${service.category} ${service.title}`.toLowerCase();
  if (/tax|gst|tds|withholding|non-resident/.test(serviceText)) return "Tax & GST";
  if (/audit/.test(serviceText)) return "Audit & Assurance";
  if (/corporate governance|corporate services|secretarial|formation|entity support|board governance|regulatory filings/.test(serviceText)) {
    return "Corporate & Global";
  }
  return "CFO & Finance";
}

function getServiceGroupKey(service: ServiceOffering) {
  const category = service.category.toLowerCase();
  const title = service.title.toLowerCase();
  if (category.includes("cfo services") || title.includes("cfo services")) return "cfo-services";
  if (category.includes("corporate governance") || title.includes("corporate governance")) return "corporate-governance";
  if (category === "statutory audit" || category === "audit") return "audit-assurance";
  return `service-${service.id}`;
}

function getServiceDetails(description: string): ServiceDetailsField[] {
  const markers = Array.from(description.matchAll(/\b(Scope|Deliverables|Timeline):\s*/gi));
  if (!markers.length) return [{ label: "Scope", value: description }];

  return markers.map((marker, index) => {
    const start = (marker.index ?? 0) + marker[0].length;
    const end = markers[index + 1]?.index ?? description.length;
    const label = marker[1]?.toLowerCase();
    return {
      label: label === "scope" ? "Scope" : label === "deliverables" ? "Deliverables" : "Timeline",
      value: description.slice(start, end).trim().replace(/[.;]+$/, "")
    };
  });
}

function getServiceSummary(description: string) {
  return getServiceDetails(description).find((field) => field.label === "Scope")?.value ?? description;
}

async function fetchApi<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store"
  });
  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

function money(value: number) {
  return currency.format(Number.isFinite(value) ? value : 0);
}

function Field({
  label,
  value,
  onChange,
  min = 0,
  step = 1000,
  suffix
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-wrap">
        <input
          type="number"
          min={min}
          step={step}
          value={value}
          onChange={(event) => onChange(Math.max(min, Number(event.target.value) || 0))}
        />
        {suffix && <small>{suffix}</small>}
      </div>
    </label>
  );
}

function ResultRing({
  amount,
  label,
  percent = 64
}: {
  amount: string;
  label: string;
  percent?: number;
}) {
  return (
    <div
      className="result-ring"
      style={{ background: `conic-gradient(#ffa500 ${percent}%, #30302d ${percent}% 100%)` }}
    >
      <div className="ring-center">
        <span>{label}</span>
        <strong>{amount}</strong>
      </div>
    </div>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const [resourceItems, setResourceItems] = useState<ResourceItem[]>([]);
  const [resourceLoading, setResourceLoading] = useState(true);
  const [resourceError, setResourceError] = useState("");
  const [searchMatches, setSearchMatches] = useState<ResourceItem[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [serviceFilter, setServiceFilter] = useState<ServiceFilterCategory>("All Services");
  const [complianceSnapshot, setComplianceSnapshot] = useState<ComplianceSnapshot | null>(null);
  const [complianceError, setComplianceError] = useState("");
  const [liveClock, setLiveClock] = useState<Date | null>(null);
  const [gstRates, setGstRates] = useState<TaxRate[]>([]);
  const [auditThresholds, setAuditThresholds] = useState<TaxRate[]>([]);
  const [delayInterestRates, setDelayInterestRates] = useState<TaxRate[]>([]);
  const [refundInterestRates, setRefundInterestRates] = useState<TaxRate[]>([]);
  const [interestRateCode, setInterestRateCode] = useState("");
  const [rateError, setRateError] = useState("");
  const [mode, setMode] = useState<CalculatorMode>("gst");
  const [interestMode, setInterestMode] = useState<InterestMode>("delay");
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [contactDetails, setContactDetails] = useState<ContactDetails>(CONTACT_FALLBACK);
  const [contactConfigUnavailable, setContactConfigUnavailable] = useState(false);
  const [selectedInquiryService, setSelectedInquiryService] = useState("");
  const [inquiryStatus, setInquiryStatus] = useState("");
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [gstAmount, setGstAmount] = useState(100000);
  const [gstRate, setGstRate] = useState(0);
  const [taxType, setTaxType] = useState<"business" | "professional">("business");
  const [turnover, setTurnover] = useState(12500000);
  const [cashRatio, setCashRatio] = useState(3);
  const [principal, setPrincipal] = useState(100000);
  const [days, setDays] = useState(30);
  const [loanAmount, setLoanAmount] = useState(2500000);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanYears, setLoanYears] = useState(20);
  const [assets, setAssets] = useState(5000000);
  const [liabilities, setLiabilities] = useState(1750000);
  const [longTermCapital, setLongTermCapital] = useState(1000000);
  const [gstMode, setGstMode] = useState<"exclusive" | "inclusive">("exclusive");
  const prefersReducedMotion = useReducedMotion();

  const categories = useMemo(
    () => ["All", ...new Set(resourceItems.map((item) => item.category))],
    [resourceItems]
  );
  const serviceGroups = useMemo<ServiceDisplayGroup[]>(() => {
    const groups = new Map<string, ServiceOffering[]>();
    services.forEach((service) => {
      const key = getServiceGroupKey(service);
      const offerings = groups.get(key) ?? [];
      offerings.push(service);
      groups.set(key, offerings);
    });
    return Array.from(groups, ([key, offerings]) => ({
      key,
      title: MERGED_SERVICE_TITLES[key] ?? offerings[0].title,
      category: getServiceDisplayCategory(offerings[0]),
      offerings,
      summary: offerings.map((service) => getServiceSummary(service.description)).join(" "),
      references: Array.from(new Set(offerings.map((service) => service.regulatoryRef)))
    }));
  }, [services]);
  const serviceCategoryCounts = useMemo<Record<ServiceFilterCategory, number>>(() => {
    const counts: Record<ServiceFilterCategory, number> = {
      "All Services": serviceGroups.length,
      "Audit & Assurance": 0,
      "Tax & GST": 0,
      "CFO & Finance": 0,
      "Corporate & Global": 0
    };
    serviceGroups.forEach((group) => { counts[group.category] += 1; });
    return counts;
  }, [serviceGroups]);
  const visibleServiceGroups = useMemo(
    () => serviceFilter === "All Services"
      ? serviceGroups
      : serviceGroups.filter((group) => group.category === serviceFilter),
    [serviceFilter, serviceGroups]
  );
  const heroEntrance = (delay: number) => ({
    initial: prefersReducedMotion ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: prefersReducedMotion ? 0 : 0.55,
      delay: prefersReducedMotion ? 0 : delay,
      ease: [0.22, 1, 0.36, 1] as const
    }
  });
  const revealOnView = {
    initial: prefersReducedMotion ? false : { opacity: 0, y: 10 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.12 },
    transition: { duration: prefersReducedMotion ? 0 : 0.58, ease: [0.22, 1, 0.36, 1] as const }
  };
  const liveMetrics = complianceSnapshot?.metrics ?? [];
  const filingMetric = liveMetrics[0];
  const secondaryMetric = liveMetrics[1];
  const indiaDateParts = liveClock
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "numeric"
      }).formatToParts(liveClock)
    : [];
  const indiaYear = Number(indiaDateParts.find((part) => part.type === "year")?.value);
  const indiaMonth = Number(indiaDateParts.find((part) => part.type === "month")?.value);
  const financialYear = liveClock ? indiaMonth >= 4 ? indiaYear : indiaYear - 1 : null;
  const currentFinancialYear = financialYear === null
    ? "FY / AY-SPECIFIC"
    : `FY ${financialYear}-${String(financialYear + 1).slice(-2)} · AY ${financialYear + 1}-${String(financialYear + 2).slice(-2)}`;
  const activeInterestRates = interestMode === "delay" ? delayInterestRates : refundInterestRates;
  const selectedInterestRate = activeInterestRates.find((rate) => rate.code === interestRateCode)
    ?? activeInterestRates[0];

  useEffect(() => {
    if (window.sessionStorage.getItem("rmv-audits-scroll-to-footer") !== "true") return;
    window.sessionStorage.removeItem("rmv-audits-scroll-to-footer");
    document.getElementById("footer")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "end"
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchApi<ResourceItem[]>("/api/v1/resources/search?query=", controller.signal)
      .then((items) => {
        setResourceItems(items);
        setSearchMatches(items);
        setResourceError("");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setResourceError(error instanceof Error ? error.message : "Could not load resource library.");
      })
      .finally(() => setResourceLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/contact", { headers: { Accept: "application/json" }, signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Contact configuration returned ${response.status}.`);
        const details = await response.json() as Partial<ContactDetails>;
        const text = (value: string | undefined, fallback: string) =>
          typeof value === "string" && value.trim() ? value.trim() : fallback;
        setContactDetails({
          officeName: text(details.officeName, CONTACT_FALLBACK.officeName),
          officeAddress: text(details.officeAddress, CONTACT_FALLBACK.officeAddress),
          officeCityRegion: text(details.officeCityRegion, ""),
          email: text(details.email, ""),
          phone: text(details.phone, ""),
          advisoryHours: text(details.advisoryHours, CONTACT_FALLBACK.advisoryHours),
          timeZone: text(details.timeZone, ""),
          mapUrl: text(details.mapUrl, ""),
          socials: {
            twitter: text(details.socials?.twitter, DEFAULT_SOCIALS.twitter),
            facebook: text(details.socials?.facebook, DEFAULT_SOCIALS.facebook),
            instagram: text(details.socials?.instagram, DEFAULT_SOCIALS.instagram),
            whatsapp: text(details.socials?.whatsapp, DEFAULT_SOCIALS.whatsapp)
          }
        });
        setContactConfigUnavailable(false);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setContactDetails(CONTACT_FALLBACK);
        setContactConfigUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchApi<ServiceOffering[]>("/api/v1/services", controller.signal)
      .then((items) => {
        setServices(items);
        setServicesError("");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setServicesError(error instanceof Error ? error.message : "Could not load service offerings.");
      })
      .finally(() => setServicesLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchApi<TaxRate[]>("/api/v1/rates/gst", controller.signal),
      fetchApi<TaxRate[]>("/api/v1/rates/audit-thresholds", controller.signal),
      fetchApi<TaxRate[]>("/api/v1/rates/interest/delay", controller.signal),
      fetchApi<TaxRate[]>("/api/v1/rates/interest/refund", controller.signal)
    ]).then(([gst, thresholds, delayRates, refundRates]) => {
      setGstRates(gst);
      setAuditThresholds(thresholds);
      setDelayInterestRates(delayRates);
      setRefundInterestRates(refundRates);
      setInterestRateCode(delayRates[0]?.code ?? refundRates[0]?.code ?? "");
      setGstRate(gst.find((rate) => rate.rate === 18)?.rate ?? gst[0]?.rate ?? 0);
      setRateError("");
    }).catch((error: unknown) => {
      if (error instanceof Error && error.name === "AbortError") return;
      setRateError(error instanceof Error ? error.message : "Could not load statutory tax rates.");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    const loadSnapshot = () => {
      fetchApi<ComplianceSnapshot>("/api/v1/compliance/snapshot")
        .then((snapshot) => {
          if (!active) return;
          setComplianceSnapshot(snapshot);
          setComplianceError("");
        })
        .catch((error: unknown) => {
          if (!active) return;
          setComplianceError(error instanceof Error ? error.message : "Could not load compliance snapshot.");
        });
    };
    loadSnapshot();
    const interval = window.setInterval(loadSnapshot, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const updateClock = () => setLiveClock(new Date());
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const service = params.get("service");
      if (service) setSelectedInquiryService(service);
      if (params.get("inquiry") === "1") setInquiryOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ query });
      fetchApi<ResourceItem[]>(`/api/v1/resources/search?${params}`, controller.signal)
        .then((items) => {
          setSearchMatches(items);
          setResourceError("");
        })
        .catch((error: unknown) => {
          if (error instanceof Error && error.name === "AbortError") return;
          setResourceError(error instanceof Error ? error.message : "Could not search statutory resources.");
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const filteredResources = useMemo(() => {
    const source = query.trim()
      ? [...new Map([...searchMatches, ...resourceItems].map((item) => [item.code, item])).values()]
      : resourceItems;
    const searchable = query.trim() ? new Fuse(source, {
      keys: [
        { name: "title", weight: 0.6 },
        { name: "summary", weight: 0.3 },
        { name: "code", weight: 0.1 }
      ],
      threshold: 0.34,
      ignoreLocation: true
    }).search(query).map((result) => result.item) : resourceItems;
    const sectionNumber = query.trim().match(/^(?:section|sec\.?)\s+([a-z0-9./-]+)$/i)?.[1];
    const matches = sectionNumber
      ? source.filter((item) =>
          item.title.toLowerCase().includes(`section ${sectionNumber.toLowerCase()}`) ||
          item.code.toLowerCase().includes(sectionNumber.toLowerCase())
        )
      : searchable;
    return matches.filter((item) => category === "All" || item.category === category);
  }, [category, query, resourceItems, searchMatches]);
  const visibleResources = showAll ? filteredResources : filteredResources.slice(0, 6);

  const gstTaxableValue = gstMode === "exclusive" ? gstAmount : gstAmount / (1 + gstRate / 100);
  const gstValue = gstMode === "exclusive" ? gstAmount * (gstRate / 100) : gstAmount - gstTaxableValue;
  const gstInclusive = gstMode === "exclusive" ? gstAmount + gstValue : gstAmount;
  const auditLimit = taxType === "business"
    ? auditThresholds.find((rate) => rate.code === (
        cashRatio <= 5 ? "THRESHOLD-44AB-BUSINESS-CASHLESS" : "THRESHOLD-44AB-BUSINESS-OTHER"
      ))?.rate ?? null
    : auditThresholds.find((rate) => rate.code === "THRESHOLD-44AB-PROFESSION")?.rate ?? null;
  const auditApplies = auditLimit !== null && turnover > auditLimit;
  const interestValue = selectedInterestRate
    ? (principal * selectedInterestRate.rate * (days / 30)) / 100
    : 0;
  const monthlyRate = loanRate / 1200;
  const monthCount = loanYears * 12;
  const emi =
    monthlyRate === 0
      ? loanAmount / Math.max(monthCount, 1)
      : (loanAmount * monthlyRate * (1 + monthlyRate) ** monthCount) /
        ((1 + monthlyRate) ** monthCount - 1);
  const netWorth = assets - liabilities;
  const effectiveCapital = netWorth + longTermCapital;
  const totalLoanPayment = emi * monthCount;

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInquiryStatus("");
    if (!selectedInquiryService) {
      setInquiryStatus("Please select an area of support.");
      return;
    }
    setInquiryBusy(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(detail || `Request failed (${response.status})`);
      }
      form.reset();
      setSelectedInquiryService("");
      setInquiryStatus("Your inquiry has been recorded. The team will follow up through your preferred contact.");
    } catch (error) {
      setInquiryStatus(
        error instanceof Error
          ? `We could not submit your inquiry: ${error.message}. Please try again or contact the firm directly.`
          : "We could not submit your inquiry. Please try again."
      );
    } finally {
      setInquiryBusy(false);
    }
  }

  return (
    <main id="overview">
      <SiteHeader homePage />
      <div className="dashboard-atmosphere" aria-hidden="true" />
      <div className="dashboard-watermark" aria-hidden="true">RMV AUDIT</div>

      <section className="hero section-shell">
        <motion.div className="hero-copy" {...heroEntrance(0.04)}>
          <div className="eyebrow"><span className="eyebrow-line" /> A CLEARER VIEW OF COMPLIANCE</div>
          <h1>Your Growth Partner<br />in Finance &amp; Beyond<span className="gold-dot">.</span></h1>
          <p className="hero-lede">
            Independent audit, thoughtful tax guidance, and the statutory intelligence to make your next decision with confidence.
          </p>
          <div className="hero-actions">
            <a className="button" href="#resources">Explore resources <ArrowRight size={16} /></a>
            <a className="text-link" href="#services">Our approach <ArrowDownRight size={15} /></a>
          </div>
          <div className="hero-proof">
            <span className="proof-avatar">L</span>
            <span><strong>Built for considered decisions</strong><small>Independent. Clear. Confidential.</small></span>
          </div>
        </motion.div>
        <motion.div className="hero-visual" {...heroEntrance(0.16)}>
          <Image
            className="hero-building-image"
            src="/images/hero-building-clean.png"
            alt="RMV Audits glass office building beneath a clear sky"
            fill
            priority
            sizes="(max-width: 700px) 100vw, (max-width: 1200px) 50vw, 530px"
          />
          <div className="visual-topline"><span>COMPLIANCE SNAPSHOT</span><span className="live-dot">● &nbsp;LIVE</span></div>
          <motion.div className="snapshot-card" {...heroEntrance(0.25)}>
            <div className="snapshot-card-head"><span>{filingMetric?.metricTitle ?? "Compliance readiness"}</span><span className="snapshot-icon"><FileCheck2 size={16} /></span></div>
            <div className="snapshot-score">{filingMetric ? filingMetric.completionPercentage : "—"}{filingMetric && <span>%</span>}</div>
            <div className="score-track"><i style={{ width: `${filingMetric?.completionPercentage ?? 0}%` }} /></div>
            <div className="snapshot-foot"><span>{filingMetric ? filingMetric.status : complianceError || "Loading live metrics"}</span><span>{complianceSnapshot ? new Date(complianceSnapshot.refreshedAt).toLocaleTimeString("en-IN") : "—"}</span></div>
          </motion.div>
          <div className="floating-note note-top"><span className="note-icon"><ShieldCheck size={15} /></span><span><b>{secondaryMetric?.metricTitle ?? "Statutory review"}</b><small>{secondaryMetric ? `${secondaryMetric.status} · ${secondaryMetric.completionPercentage}%` : "Live status"}</small></span><span className="note-status" /></div>
          <div className="floating-note note-bottom"><span className="note-icon amber"><Calculator size={15} /></span><span><b>Financial year</b><small>{currentFinancialYear}</small></span><ArrowUpRight size={14} className="note-arrow" /></div>
        </motion.div>
      </section>

      <motion.section className="about-metrics section-shell" aria-label="About RMV Audits" {...revealOnView}>
        <div className="about-story">
          <div className="eyebrow"><span className="eyebrow-line" /> ABOUT RMV AUDITS</div>
          <h2>Independent assurance.<br /><span className="muted-heading">Practical perspective.</span></h2>
          <p>We connect audit, tax and statutory context with clear information and practical tools, helping teams approach important decisions with greater confidence.</p>
          <a className="text-link" href="#services">Explore our services <ArrowRight size={15} /></a>
        </div>
        <div className="about-metrics-panel">
          <div className="about-metrics-label">PORTAL AT A GLANCE</div>
          <div className="metrics-strip" aria-label="Portal highlights">
            <div className="metric-item"><strong>{resourceItems.length}</strong><span>live reference points</span></div>
            <div className="metric-item"><strong>{Math.max(0, categories.length - 1).toString().padStart(2, "0")}</strong><span>compliance domains</span></div>
            <div className="metric-item"><strong>05</strong><span>interactive tools</span></div>
            <div className="metric-note"><span className="metric-star">✳</span> A practical starting point for your compliance workflow.</div>
          </div>
        </div>
      </motion.section>

      <motion.section className="resource-section section-shell" id="resources" {...revealOnView}>
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> RESEARCH, WITHOUT THE RUNAROUND</div>
            <h2>Statutory <span className="muted-heading">intelligence.</span></h2>
          </div>
          <p>A considered index of provisions, forms, and filing references. Search the library and narrow by area.</p>
        </div>
        <div className="resource-layout">
          <div className="resource-main">
            <label className="search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search a section, form, act or topic..."
                value={query}
                onChange={(event) => { setQuery(event.target.value); setShowAll(false); }}
                aria-label="Search statutory resources"
              />
              <kbd>⌘ K</kbd>
            </label>
            <div className="category-row" aria-label="Filter by category">
              {categories.map((item) => (
                <button
                  className={category === item ? "category-chip active" : "category-chip"}
                  key={item}
                  onClick={() => { setCategory(item); setShowAll(false); }}
                >
                  {item === "All" ? "All resources" : item}
                </button>
              ))}
            </div>
            <div className="resource-list">
              {resourceLoading ? (
                <div className="empty-results"><Clock3 size={20} /><span>Loading references from the statutory library...</span></div>
              ) : resourceError ? (
                <div className="empty-results api-error"><FileSearch size={20} /><span>Resource service unavailable: {resourceError}</span></div>
              ) : visibleResources.length ? visibleResources.map((item) => <ResourceRow key={item.code} item={item} />) : (
                <div className="empty-results"><FileSearch size={20} /><span>No references match that search. Try another term or category.</span></div>
              )}
            </div>
            {filteredResources.length > 6 && (
              <button className="view-all" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show fewer references" : `View all ${filteredResources.length} references`} <ArrowRight size={14} />
              </button>
            )}
            <div className="results-note"><span>Showing {visibleResources.length} of {filteredResources.length} references</span><span>Search updates instantly</span></div>
          </div>
          <aside className="resource-aside">
            <div className="aside-kicker"><span>INDEX OVERVIEW</span><ArrowUpRight size={14} /></div>
            <div className="aside-number">{resourceLoading ? "—" : resourceItems.length}<span>+</span></div>
            <p>Database-backed references across core statutory domains.</p>
            <div className="domain-bars">
              {categories.slice(1).map((item) => {
                const count = resourceItems.filter((resource) => resource.category === item).length;
                return (
                  <button className="domain-bar" key={item} onClick={() => { setCategory(item); setShowAll(true); }}>
                    <span>{item}</span><span className="domain-bar-track"><i style={{ width: `${Math.max(14, (count / Math.max(resourceItems.length, 1)) * 100)}%` }} /></span><small>{String(count).padStart(2, "0")}</small>
                  </button>
                );
              })}
            </div>
            <div className="aside-disclaimer"><ShieldCheck size={14} /><span>Informational reference only. Confirm current law and applicability.</span></div>
          </aside>
        </div>
      </motion.section>

      <motion.section className="calculator-section section-shell" id="calculators" {...revealOnView}>
        <div className="section-heading calculator-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> PRACTICAL TOOLS, INSTANTLY</div>
            <h2>Make the numbers<br /><span className="muted-heading">make sense.</span></h2>
          </div>
          <p>Explore indicative calculations with transparent inputs. Results are for planning purposes and do not replace a professional review.</p>
        </div>
        <div className="calculator-layout">
          <div className="calculator-sidebar">
            <span className="sidebar-label">CALCULATOR SUITE</span>
            {([
              ["gst", "GST & MRP", "01"],
              ["audit", "Tax audit check", "02"],
              ["interest", "Delay / refund interest", "03"],
              ["emi", "EMI planner", "04"],
              ["capital", "Net worth & capital", "05"]
            ] as const).map(([key, title, index]) => (
              <button className={`calculator-tab ${mode === key ? "selected" : ""}`} onClick={() => setMode(key)} key={key}>
                <span className="tab-index">{index}</span><span>{title}</span><ArrowRight size={14} />
              </button>
            ))}
            <div className="calculator-sidebar-note"><span className="note-spark">✳</span><span>Transparent assumptions.<br />No hidden inputs.</span></div>
          </div>
          <motion.div className="calculator-card" {...revealOnView}>
            <div className="calc-card-head">
              <div><span className="calc-overline">INTERACTIVE WORKSHEET</span><h3>{mode === "gst" ? "GST rate & MRP" : mode === "audit" ? "Section 44AB · legacy screening" : mode === "interest" ? "Interest estimator" : mode === "emi" ? "EMI planner" : "Net worth & effective capital"}</h3></div>
              <span className="calc-icon"><Calculator size={19} /></span>
            </div>
            <div className="calc-divider" />
            {mode === "gst" && (
              <div className="calc-content">
                <div className="calc-inputs">
                  <Field label={gstMode === "exclusive" ? "Taxable amount" : "MRP / inclusive amount"} value={gstAmount} onChange={setGstAmount} />
                  <label className="field"><span>GST rate · database rates</span><div className="select-wrap"><select disabled={!gstRates.length} value={gstRate} onChange={(event) => setGstRate(Number(event.target.value))}>{gstRates.length ? gstRates.map((rate) => <option key={rate.code} value={rate.rate}>{rate.rate}%</option>) : <option value={0}>Rates unavailable</option>}</select><ChevronDown size={14} /></div></label>
                  <div className="toggle-row"><span>Price includes GST</span><button aria-pressed={gstMode === "inclusive"} className={`toggle-control ${gstMode === "inclusive" ? "on" : ""}`} onClick={() => setGstMode(gstMode === "exclusive" ? "inclusive" : "exclusive")} type="button"><i />{gstMode === "inclusive" ? "Inclusive" : "Exclusive"}</button></div>
                  {rateError && <div className="calc-hint api-error">{rateError}</div>}
                </div>
                <div className="calc-result">
                  <ResultRing amount={`${gstRate}%`} label="GST RATE" percent={gstRate * 3} />
                  <div className="result-breakdown"><div><span>Taxable value</span><b>{money(gstTaxableValue)}</b></div><div><span>GST amount</span><b className="gold-text">{money(gstValue)}</b></div><div className="result-total"><span>MRP / invoice total</span><b>{money(gstInclusive)}</b></div></div>
                </div>
              </div>
            )}
            {mode === "audit" && (
              <div className="calc-content">
                <div className="calc-inputs">
                  <label className="field"><span>Entity / activity</span><div className="select-wrap"><select value={taxType} onChange={(event) => setTaxType(event.target.value as "business" | "professional")}><option value="business">Business</option><option value="professional">Profession</option></select><ChevronDown size={14} /></div></label>
                  <Field label="Annual turnover / receipts" value={turnover} onChange={setTurnover} />
                  {taxType === "business" && <Field label="Cash receipts & payments" value={cashRatio} onChange={setCashRatio} step={0.5} suffix="%" />}
                  <div className={`calc-hint ${rateError ? "api-error" : ""}`}>{rateError || "Legacy screening under the Income-tax Act, 1961 only. Verify the law, threshold, and transition rules applicable to the relevant tax year."}</div>
                </div>
                <div className="calc-result">
                  <ResultRing amount={auditLimit === null ? "—" : auditApplies ? "Review" : "Below"} label="44AB CHECK" percent={auditLimit === null ? 0 : auditApplies ? 82 : 38} />
                  <div className="result-breakdown"><div><span>Indicative threshold</span><b>{auditLimit === null ? "Unavailable" : money(auditLimit)}</b></div><div><span>Turnover / receipts</span><b>{money(turnover)}</b></div><div className="result-total"><span>Initial screening</span><b className={auditApplies ? "gold-text" : ""}>{auditLimit === null ? "Threshold data unavailable" : auditApplies ? "Audit review indicated" : "Below threshold"}</b></div></div>
                </div>
              </div>
            )}
            {mode === "interest" && (
              <div className="calc-content">
                <div className="calc-inputs">
                  <label className="field"><span>Calculation type</span><div className="select-wrap"><select value={interestMode} onChange={(event) => { setInterestMode(event.target.value as InterestMode); setInterestRateCode(""); }}><option value="delay">Delay interest</option><option value="refund">Refund interest</option></select><ChevronDown size={14} /></div></label>
                  <Field label="Principal / refund amount" value={principal} onChange={setPrincipal} />
                  <label className="field"><span>Statutory provision · database rate</span><div className="select-wrap"><select disabled={!activeInterestRates.length} value={selectedInterestRate?.code ?? ""} onChange={(event) => setInterestRateCode(event.target.value)}>{activeInterestRates.length ? activeInterestRates.map((rate) => <option key={rate.code} value={rate.code}>{rate.code.replace("INTEREST-", "Section ")} · {rate.rate}% / month</option>) : <option value="">Rates unavailable</option>}</select><ChevronDown size={14} /></div></label>
                  <Field label="Period" value={days} onChange={setDays} step={1} suffix="days" />
                  {rateError && <div className="calc-hint api-error">{rateError}</div>}
                </div>
                <div className="calc-result">
                  <ResultRing amount={`${days}d`} label="PERIOD" percent={Math.min(days / 3.65, 100)} />
                  <div className="result-breakdown"><div><span>{interestMode === "delay" ? "Principal due" : "Refund principal"}</span><b>{money(principal)}</b></div><div><span>{selectedInterestRate?.code.replace("INTEREST-", "Section ") ?? "Statutory rate"}</span><b>{selectedInterestRate ? `${selectedInterestRate.rate}% / month` : "Unavailable"}</b></div><div className="result-total"><span>Estimated interest</span><b className="gold-text">{selectedInterestRate ? money(interestValue) : "Unavailable"}</b></div><p className="formula-note">Simple monthly pro-rata estimate using 30-day months; statutory calculation and eligibility may differ.</p></div>
                </div>
              </div>
            )}
            {mode === "emi" && (
              <div className="calc-content">
                <div className="calc-inputs">
                  <Field label="Loan principal" value={loanAmount} onChange={setLoanAmount} />
                  <Field label="Annual interest rate" value={loanRate} onChange={setLoanRate} step={0.1} suffix="%" />
                  <Field label="Tenure" value={loanYears} onChange={setLoanYears} step={1} suffix="years" />
                </div>
                <div className="calc-result">
                  <ResultRing amount={money(emi)} label="MONTHLY EMI" percent={58} />
                  <div className="result-breakdown"><div><span>Principal</span><b>{money(loanAmount)}</b></div><div><span>Total interest</span><b className="gold-text">{money(Math.max(0, totalLoanPayment - loanAmount))}</b></div><div className="result-total"><span>Total repayment</span><b>{money(totalLoanPayment)}</b></div><p className="formula-note">Indicative reducing-balance estimate. Fees and lender terms are excluded.</p></div>
                </div>
              </div>
            )}
            {mode === "capital" && (
              <div className="calc-content">
                <div className="calc-inputs">
                  <Field label="Total assets" value={assets} onChange={setAssets} />
                  <Field label="Total liabilities" value={liabilities} onChange={setLiabilities} />
                  <Field label="Eligible long-term capital" value={longTermCapital} onChange={setLongTermCapital} />
                  <div className="calc-hint">Illustrative view. Statutory “effective capital” definitions can include exclusions and adjustments.</div>
                </div>
                <div className="calc-result">
                  <ResultRing amount={money(netWorth)} label="NET WORTH" percent={Math.min(Math.max((netWorth / Math.max(assets, 1)) * 100, 0), 100)} />
                  <div className="result-breakdown"><div><span>Total assets</span><b>{money(assets)}</b></div><div><span>Total liabilities</span><b>{money(liabilities)}</b></div><div><span>Net worth</span><b>{money(netWorth)}</b></div><div className="result-total"><span>Indicative effective capital</span><b className="gold-text">{money(effectiveCapital)}</b></div></div>
                </div>
              </div>
            )}
            <div className="calc-footer"><span><span className="calc-footer-dot" /> Calculated locally in your browser</span><span>Indicative only · Verify before use</span></div>
          </motion.div>
        </div>
      </motion.section>

      <motion.section className="services-section section-shell" id="services" {...revealOnView}>
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> COMPREHENSIVE FINANCIAL SOLUTIONS</div>
            <h2>Comprehensive Financial<br /><span className="muted-heading">Solutions.</span></h2>
          </div>
          <p>We bring rigour to the details and perspective to the decisions that shape your organisation.</p>
        </div>
        <div className="service-filter-wrap">
          <div className="service-filter-bar" role="group" aria-label="Filter financial services">
            {SERVICE_FILTERS.map((filter) => (
              <button
                aria-pressed={serviceFilter === filter}
                className={serviceFilter === filter ? "service-filter-pill active" : "service-filter-pill"}
                disabled={servicesLoading || Boolean(servicesError)}
                key={filter}
                onClick={() => setServiceFilter(filter)}
                type="button"
              >
                <span>{filter}</span><span className="service-filter-count">{serviceCategoryCounts[filter]}</span>
              </button>
            ))}
          </div>
          {!servicesLoading && !servicesError && (
            <p aria-live="polite" className="service-results-count">
              Showing {visibleServiceGroups.length} service {visibleServiceGroups.length === 1 ? "group" : "groups"}
            </p>
          )}
        </div>
        <div className="services-grid">
          {servicesLoading ? (
            <p className="service-load-state">Loading service catalog...</p>
          ) : servicesError ? (
            <p className="service-load-state api-error">Service catalog unavailable: {servicesError}</p>
          ) : visibleServiceGroups.length ? (
            <AnimatePresence initial={false} mode="popLayout">
              {visibleServiceGroups.map((group, index) => {
                const primaryService = group.offerings[0];
                const Icon = serviceIconMap[primaryService.iconName] ?? FileCheck2;
                const referenceLabel = group.references.length > 1
                  ? `${group.references[0]} + ${group.references.length - 1} more`
                  : group.references[0];
                return (
                  <motion.article
                    animate={{ opacity: 1, y: 0 }}
                    className="service-card"
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    key={group.key}
                    layout={!prefersReducedMotion}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.28,
                      delay: prefersReducedMotion ? 0 : Math.min(index * 0.025, 0.15),
                      ease: [0.22, 1, 0.36, 1]
                    }}
                  >
                    <div className="service-card-top">
                      <span className="service-category-tag">{group.category}</span>
                      <span aria-label={`Service group ${String(index + 1).padStart(2, "0")}`} className="service-index">
                        <Icon aria-hidden="true" size={15} strokeWidth={1.7} />
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3>{group.title}</h3>
                    <p className="service-summary">{group.summary}</p>
                    <span className="service-reference" title={group.references.join(" · ")}>{referenceLabel}</span>
                    <details className="service-details">
                      <summary>Scope &amp; deliverables <ChevronDown aria-hidden="true" size={15} /></summary>
                      <div className="service-detail-content">
                        {group.offerings.map((service) => (
                          <section className="service-detail-offering" key={service.id}>
                            {group.offerings.length > 1 && <h4>{service.title}</h4>}
                            <dl className="service-detail-fields">
                              {getServiceDetails(service.description).map((field) => (
                                <div key={`${service.id}-${field.label}`}>
                                  <dt>{field.label}</dt><dd>{field.value}</dd>
                                </div>
                              ))}
                              <div><dt>Applicable framework</dt><dd>{service.regulatoryRef}</dd></div>
                            </dl>
                          </section>
                        ))}
                      </div>
                    </details>
                    <button
                      className="service-link"
                      onClick={() => {
                        setSelectedInquiryService(primaryService.title);
                        setInquiryOpen(true);
                      }}
                      type="button"
                    >
                      Discuss this service <ArrowUpRight size={14} />
                    </button>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          ) : (
            <p className="service-load-state">No services match this category.</p>
          )}
        </div>
      </motion.section>

      <motion.section className="practical-judgement section-shell" aria-labelledby="practical-judgement-heading" {...revealOnView}>
        <div className="practical-judgement-card">
          <div className="practical-judgement-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> A PRACTICAL APPROACH</div>
            <h2 id="practical-judgement-heading">Practical Statutory Judgement</h2>
            <p>
              Accurate numbers and current rules guide the way, while practical business context shapes the right decision—helping you stay compliant without unnecessary friction.
            </p>
            <a className="practical-action" href="#services">Explore services <ArrowRight size={15} /></a>
          </div>
          <div className="practical-example">
            <span>PRACTICAL CHECK</span>
            <p>Checking turnover thresholds, filing timelines, and compliance risk before filing.</p>
          </div>
        </div>
      </motion.section>

      <motion.section className="differentiator-section section-shell" aria-labelledby="differentiator-heading" {...revealOnView}>
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> A THOUGHTFUL WAY TO WORK</div>
            <h2 id="differentiator-heading">What sets us apart.</h2>
          </div>
          <p>Clear information, connected tools and considered support for the decisions that matter.</p>
        </div>
        <div className="differentiator-grid">
          <article className="differentiator-card">
            <span className="differentiator-icon"><ShieldCheck size={19} /></span>
            <h3>Independent perspective</h3>
            <p>Structured review, clear documentation and practical follow-through.</p>
          </article>
          <article className="differentiator-card">
            <span className="differentiator-icon"><FileCheck2 size={19} /></span>
            <h3>Connected statutory context</h3>
            <p>Services sit alongside searchable references, forms and compliance information.</p>
          </article>
          <article className="differentiator-card">
            <span className="differentiator-icon"><Calculator size={19} /></span>
            <h3>Transparent tools</h3>
            <p>Interactive calculators show their inputs and result breakdowns for planning.</p>
          </article>
          <article className="differentiator-card">
            <span className="differentiator-icon"><Clock3 size={19} /></span>
            <h3>Considered conversations</h3>
            <p>A confidential inquiry is a practical first step, without sharing sensitive identifiers.</p>
          </article>
        </div>
        <div className="commitment-banner">
          <div className="commitment-mark"><ShieldCheck size={21} /></div>
          <div className="commitment-copy">
            <span>OUR COMMITMENT</span>
            <h3>Rigour in the details. Perspective in every decision.</h3>
            <p>We aim to make complex financial and statutory matters clearer, with care and accountability.</p>
          </div>
          <button className="button" onClick={() => setInquiryOpen(true)}>Start a conversation <ArrowUpRight size={16} /></button>
        </div>
      </motion.section>

      <motion.section className="testimonials-section section-shell" aria-labelledby="testimonials-heading" {...revealOnView}>
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> CLIENT PERSPECTIVES</div>
            <h2 id="testimonials-heading">Confidence built<br /><span className="muted-heading">through clarity.</span></h2>
          </div>
          <p>Feedback shared by clients about their experience working with RMV Audits.</p>
        </div>
        <div className="testimonial-grid">
          <figure className="testimonial-card">
            <span className="testimonial-quote" aria-hidden="true">“</span>
            <blockquote>RMV Audits brings clarity and discipline to our annual statutory review and tax filings, helping our team resolve compliance items well ahead of deadlines.</blockquote>
            <figcaption><strong>Finance Controller</strong><span>Anonymous client</span></figcaption>
          </figure>
          <figure className="testimonial-card">
            <span className="testimonial-quote" aria-hidden="true">“</span>
            <blockquote>Their GST reconciliation and advisory support streamlined our monthly reporting and reduced last-minute filing bottlenecks.</blockquote>
            <figcaption><strong>Operations Lead</strong><span>Anonymous client</span></figcaption>
          </figure>
          <figure className="testimonial-card">
            <span className="testimonial-quote" aria-hidden="true">“</span>
            <blockquote>Practical guidance and clear documentation make statutory planning straightforward for a growing business.</blockquote>
            <figcaption><strong>Managing Director</strong><span>Anonymous client</span></figcaption>
          </figure>
        </div>
        <div className="contact-banner">
          <div className="banner-mark"><span /></div>
          <div><span className="banner-kicker">A THOUGHTFUL FIRST CONVERSATION</span><h3>Let’s Grow Together.</h3><p>Share what you’re working through. We’ll take it from there, confidentially.</p></div>
          <button className="button" onClick={() => setInquiryOpen(true)}>Make an inquiry <ArrowRight size={16} /></button>
        </div>
      </motion.section>

      <motion.footer className="site-footer" id="footer" {...revealOnView}>
        <div className="site-footer-inner">
          <div className="footer-brand-block">
            <a className="brand footer-brand" href="#overview" aria-label="RMV Audits home">
              <span className="footer-logo-card"><RmvBrand header /></span>
            </a>
            <p className="footer-tagline">Trust • Assurance • Growth</p>
            <nav className="footer-social-links" aria-label="Social media">
              {socialNetworks.map((network) => {
                const href = network.key === "linkedin"
                  ? "https://www.linkedin.com/"
                  : contactDetails.socials[network.key];
                const Icon = network.Icon;
                return (
                  <a key={network.key} href={href} target="_blank" rel="noreferrer" aria-label={network.label} title={network.label}>
                    <Icon aria-hidden="true" size={19} />
                  </a>
                );
              })}
            </nav>
          </div>
          <nav className="footer-link-column" aria-label="Quick links">
            <h2>QUICK LINKS</h2>
            <a href="#overview">Home</a>
            <a href="#services">Services</a>
            <a href="#calculators">Calculators</a>
            <a href="#resources">Statutory library</a>
            <a href="#resources">Bulletins &amp; circulars</a>
          </nav>
          <nav className="footer-link-column" aria-label="Our services">
            <h2>OUR SERVICES</h2>
            {services.length
              ? services.slice(0, 5).map((service) => <a href="#services" key={service.id}>{service.title}</a>)
              : <a href="#services">Explore our services</a>}
          </nav>
          <div className="footer-contact-column">
            <h2>CONTACT US</h2>
            <div className="footer-contact-item">
              <span className="footer-detail-label"><MapPin size={14} /> OFFICE ADDRESS</span>
              <strong>{contactDetails.officeName}</strong>
              <span>{contactDetails.officeAddress}</span>
              {contactDetails.officeCityRegion && <span>{contactDetails.officeCityRegion}</span>}
              {contactDetails.mapUrl && <a className="footer-map-link" href={contactDetails.mapUrl} target="_blank" rel="noreferrer">View map <ArrowUpRight size={13} /></a>}
            </div>
            <div className="footer-contact-item">
              <span className="footer-detail-label"><Phone size={14} /> PHONE</span>
              {contactDetails.phone
                ? <a className="footer-contact-value" href={`tel:${contactDetails.phone.replace(/[^\d+*#;]/g, "")}`}>{contactDetails.phone}</a>
                : <span>Phone number available on request.</span>}
            </div>
            <div className="footer-contact-item">
              <span className="footer-detail-label"><Mail size={14} /> EMAIL</span>
              {contactDetails.email
                ? <a className="footer-contact-value" href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
                : <span>Email address available on request.</span>}
            </div>
            {contactConfigUnavailable && (
              <p className="footer-config-note" role="status">
                Contact configuration is temporarily unavailable. Use the secure inquiry form to reach the team.
              </p>
            )}
          </div>
          <div className="footer-bottom">
            <span>© 2026 RMV Audits. All rights reserved.</span>
            <span className="footer-legal">Privacy Policy <span aria-hidden="true">|</span> Terms of Service</span>
          </div>
        </div>
      </motion.footer>

      <AnimatePresence>
        {inquiryOpen && (
          <motion.div
            className="modal-backdrop"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24 }}
            onMouseDown={(event) => { if (event.target === event.currentTarget) { setInquiryOpen(false); setInquiryStatus(""); } }}
          >
            <motion.div
              className="inquiry-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="inquiry-title"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="modal-head"><div><span className="eyebrow"><span className="eyebrow-line" /> CONFIDENTIAL INQUIRY</span><h2 id="inquiry-title">Start a conversation.</h2><p>Tell us what you need support with. Please do not include sensitive financial or identity details.</p></div><button className="modal-close" aria-label="Close inquiry form" onClick={() => { setInquiryOpen(false); setInquiryStatus(""); }}><X size={19} /></button></div>
              <form className="inquiry-form" onSubmit={submitInquiry}>
                <div className="form-grid">
                  <label className="field"><span>Name</span><input name="name" required maxLength={120} autoComplete="name" placeholder="Your name" /></label>
                  <label className="field"><span>Work email</span><input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@company.com" /></label>
                  <label className="field"><span>Organisation <small>Optional</small></span><input name="organisation" maxLength={160} autoComplete="organization" placeholder="Organisation name" /></label>
                  <label className="field">
                    <span>Area of support</span>
                    <InquiryServiceSelect
                      services={services}
                      value={selectedInquiryService}
                      onChange={setSelectedInquiryService}
                      disabled={servicesLoading || services.length === 0}
                      placeholder={servicesLoading ? "Loading services..." : services.length ? "Select a service" : "Service catalog unavailable"}
                    />
                  </label>
                  <label className="field form-full"><span>How can we help?</span><textarea name="message" required minLength={10} maxLength={2000} rows={4} placeholder="A brief outline of the matter (please avoid confidential numbers or personal identifiers)" /></label>
                </div>
                {inquiryStatus && <p className={inquiryStatus.startsWith("Your") ? "form-status success" : "form-status error"} role="status">{inquiryStatus}</p>}
                <div className="form-submit-row"><span><ShieldCheck size={14} /> Your inquiry is handled confidentially.</span><button className="button" disabled={inquiryBusy}>{inquiryBusy ? "Submitting..." : "Submit inquiry"} <ArrowRight size={15} /></button></div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function ResourceRow({ item }: { item: ResourceItem }) {
  const resourceMeta = [
    item.code,
    item.jurisdiction,
    item.effectiveDate ? `Effective ${item.effectiveDate}` : null
  ].filter(Boolean).join(" · ");
  const content = (
    <>
      <span className={`resource-icon ${item.category === "GST" ? "gst" : item.category === "Corporate" ? "corp" : item.category === "Labour" ? "labour" : item.category === "RERA & IBC" ? "rera" : ""}`}><FileSearch size={16} /></span>
      <div className="resource-copy"><div><h3>{item.title}</h3><span className="resource-code">{resourceMeta}</span></div><p>{item.summary}</p></div>
      <span className="resource-category">{item.category}</span>
      {item.downloadUrl ? <ArrowUpRight className="resource-arrow" size={15} /> : null}
    </>
  );
  return (
    item.downloadUrl ? (
      <a className="resource-row" href={item.downloadUrl} target="_blank" rel="noreferrer">
        {content}
      </a>
    ) : (
      <article className="resource-row">{content}</article>
    )
  );
}

type InquiryServiceSelectProps = {
  services: ServiceOffering[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  placeholder: string;
};

type InquiryMenuPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

function InquiryServiceSelect({
  services,
  value,
  onChange,
  disabled,
  placeholder
}: InquiryServiceSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<InquiryMenuPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selectedIndex = services.findIndex((service) => service.title === value);
  const menuId = "inquiry-service-options";

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const gap = 8;
      const viewportPadding = 12;
      const desiredHeight = Math.min(240, services.length * 44 + 8);
      const spaceBelow = Math.max(0, window.innerHeight - rect.bottom - viewportPadding);
      const modalHeaderBottom = document.querySelector(".modal-head")?.getBoundingClientRect().bottom ?? 0;
      const safeTop = Math.max(viewportPadding, modalHeaderBottom + gap);
      const spaceAbove = Math.max(0, rect.top - safeTop - gap);
      const usableSpaceBelow = Math.max(0, spaceBelow - gap);
      const openAbove = usableSpaceBelow < desiredHeight && spaceAbove > usableSpaceBelow;
      const availableSpace = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.min(240, Math.max(0, openAbove ? availableSpace : availableSpace - gap));
      const menuHeight = Math.min(desiredHeight, maxHeight);
      const width = Math.min(rect.width, window.innerWidth - viewportPadding * 2);
      const left = Math.min(
        Math.max(viewportPadding, rect.left),
        window.innerWidth - width - viewportPadding
      );

      const nextPosition = {
        top: openAbove ? Math.max(safeTop, rect.top - menuHeight - gap) : rect.bottom + gap,
        left,
        width,
        maxHeight
      };
      setPosition((current) => (
        current &&
        current.top === nextPosition.top &&
        current.left === nextPosition.left &&
        current.width === nextPosition.width &&
        current.maxHeight === nextPosition.maxHeight
          ? current
          : nextPosition
      ));
    };

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setPosition(null);
      }
    };

    const updatePositionOnScroll = (event: Event) => {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) return;
      updatePosition();
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePositionOnScroll, true);
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePositionOnScroll, true);
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [open, services.length]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`inquiry-service-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeIndex, open]);

  function showMenu() {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setPosition(null);
    setOpen(true);
  }

  function chooseService(service: ServiceOffering) {
    onChange(service.title);
    setOpen(false);
    setPosition(null);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
        setPosition(null);
      }
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      setPosition(null);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        showMenu();
        return;
      }
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) => Math.min(services.length - 1, Math.max(0, current + direction)));
      return;
    }

    if (open && (event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : services.length - 1);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open && services[activeIndex]) chooseService(services[activeIndex]);
      else showMenu();
    }
  }

  return (
    <div className="select-wrap inquiry-service-select" ref={rootRef}>
      <input type="hidden" name="service" value={value} />
      <button
        role="combobox"
        aria-activedescendant={open && activeIndex >= 0 ? `inquiry-service-option-${activeIndex}` : undefined}
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-required="true"
        className="inquiry-service-trigger"
        disabled={disabled}
        onClick={() => {
          if (open) {
            setOpen(false);
            setPosition(null);
          } else {
            showMenu();
          }
        }}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        type="button"
      >
        <span>{value || placeholder}</span>
        <ChevronDown aria-hidden="true" size={14} />
      </button>
      {open && position && typeof document !== "undefined" && createPortal(
        <div
          aria-label="Area of support options"
          className="inquiry-service-menu"
          id={menuId}
          ref={menuRef}
          role="listbox"
          style={{
            top: position.top,
            left: position.left,
            width: position.width,
            maxHeight: position.maxHeight
          }}
        >
          {services.map((service, index) => (
            <div
              aria-selected={value === service.title}
              className="inquiry-service-option"
              data-active={activeIndex === index}
              id={`inquiry-service-option-${index}`}
              key={service.id}
              onClick={() => chooseService(service)}
              onPointerMove={() => setActiveIndex(index)}
              role="option"
            >
              {service.title}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
