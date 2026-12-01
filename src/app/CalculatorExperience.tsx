"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Calculator, ChevronDown } from "lucide-react";
import SiteHeader from "@/app/SiteHeader";

type TaxRate = {
  code: string;
  rateType: string;
  description: string;
  rate: number;
  effectiveFrom: string;
};

type NavigationNode = {
  category: string;
  label: string;
  slug: string;
  children: NavigationNode[];
};

type CalculatorKind = "gst" | "tds" | "tax" | "profit" | "net-worth" | "capital" | "hra" | "nsc" | "emi" | "installments" | "rera";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const INITIAL_VALUES: Record<CalculatorKind, Record<string, number>> = {
  gst: { amount: 100000, rate: 0 },
  tds: { amount: 100000, rate: 0 },
  tax: { income: 1000000, rate: 0 },
  profit: { revenue: 1000000, expenses: 750000 },
  "net-worth": { assets: 5000000, liabilities: 1750000 },
  capital: { assets: 5000000, liabilities: 1750000, longTermCapital: 1000000 },
  hra: { salary: 60000, hraReceived: 25000, rent: 30000, exemptionPercent: 50 },
  nsc: { principal: 100000, rate: 0, years: 5 },
  emi: { principal: 2500000, rate: 8.5, years: 20 },
  installments: { total: 1000000, installment: 100000 },
  rera: { propertyValue: 5000000, rate: 0 }
};

function getCalculatorKind(slug: string): CalculatorKind {
  if (slug.includes("gst")) return "gst";
  if (slug.includes("tds")) return "tds";
  if (slug.includes("profit")) return "profit";
  if (slug.includes("net-worth")) return "net-worth";
  if (slug.includes("capital")) return "capital";
  if (slug.includes("hra")) return "hra";
  if (slug.includes("nsc")) return "nsc";
  if (slug.includes("installment")) return "installments";
  if (slug.includes("rera")) return "rera";
  if (slug.includes("emi") || slug.includes("loan")) return "emi";
  return "tax";
}

function displaySlug(slug: string) {
  return slug.split("-").map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
}

export default function CalculatorExperience({ slug }: { slug: string }) {
  const prefersReducedMotion = useReducedMotion();
  const kind = getCalculatorKind(slug);
  const [title, setTitle] = useState(displaySlug(slug));
  const [values, setValues] = useState(INITIAL_VALUES[kind]);
  const [rates, setRates] = useState<TaxRate[]>([]);
  const [selectedRateCode, setSelectedRateCode] = useState("");
  const [gstMode, setGstMode] = useState<"exclusive" | "inclusive">("exclusive");
  const [loading, setLoading] = useState(kind === "gst" || kind === "tds");
  const [error, setError] = useState("");
  const [offlineNotice, setOfflineNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/api/v1/navigation/tree`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store"
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Navigation service returned ${response.status}.`);
      const tree = await response.json() as NavigationNode[];
      const nodes = tree.flatMap(function flatten(node): NavigationNode[] {
        return [node, ...node.children.flatMap(flatten)];
      });
      const item = nodes.find((node) => node.category === "CALCULATORS" && node.slug === slug);
      if (item) setTitle(item.label);
    }).catch((cause: unknown) => {
      if (cause instanceof Error && cause.name === "AbortError") return;
      try {
        const cached = localStorage.getItem("rmv-audits-navigation-tree");
        if (cached) {
          const tree = JSON.parse(cached) as NavigationNode[];
          const nodes = tree.flatMap(function flatten(node): NavigationNode[] {
            return [node, ...node.children.flatMap(flatten)];
          });
          const item = nodes.find((node) => node.category === "CALCULATORS" && node.slug === slug);
          if (item) {
            setTitle(item.label);
            setOfflineNotice("Using the last database-backed calculator menu saved on this device.");
            return;
          }
        }
      } catch {
        localStorage.removeItem("rmv-audits-navigation-tree");
      }
      setError(cause instanceof Error ? cause.message : "Could not load the calculator directory.");
    });
    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    if (kind !== "gst" && kind !== "tds") return;
    const controller = new AbortController();
    const endpoint = kind === "gst" ? "/api/v1/rates/gst" : "/api/v1/rates/tds";
    fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store"
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Rate service returned ${response.status}.`);
      const records = await response.json() as TaxRate[];
      setRates(records);
      localStorage.setItem(`rmv-audits-rates:${kind}`, JSON.stringify(records));
      const initial = records.find((rate) => rate.rate === (kind === "gst" ? 18 : 0)) ?? records[0];
      if (initial) {
        setSelectedRateCode(initial.code);
        setValues((current) => ({ ...current, rate: initial.rate }));
      }
      setError("");
    }).catch((cause: unknown) => {
      if (cause instanceof Error && cause.name === "AbortError") return;
      try {
        const cached = localStorage.getItem(`rmv-audits-rates:${kind}`);
        const records = cached ? JSON.parse(cached) as TaxRate[] : [];
        if (records.length) {
          setRates(records);
          const initial = records[0];
          setSelectedRateCode(initial.code);
          setValues((current) => ({ ...current, rate: initial.rate }));
          setOfflineNotice("Live rates are unavailable; using the last database-backed rates saved on this device.");
          return;
        }
      } catch {
        localStorage.removeItem(`rmv-audits-rates:${kind}`);
      }
      setError(cause instanceof Error ? cause.message : "Could not load live rates.");
    }).finally(() => setLoading(false));
    return () => controller.abort();
  }, [kind]);

  const selectedRate = rates.find((rate) => rate.code === selectedRateCode) ?? rates.find((rate) => rate.rate === values.rate);
  const result = useMemo(() => {
    const amount = (name: string) => {
      const value = values[name] ?? 0;
      return Number.isFinite(value) ? Math.max(0, value) : 0;
    };
    switch (kind) {
      case "gst": {
        const taxable = gstMode === "exclusive" ? amount("amount") : amount("amount") / (1 + amount("rate") / 100);
        const tax = gstMode === "exclusive" ? taxable * amount("rate") / 100 : amount("amount") - taxable;
        const total = gstMode === "exclusive" ? taxable + tax : amount("amount");
        return [["Taxable value", currency.format(taxable)], ["GST", currency.format(tax)], ["Invoice total", currency.format(total)]];
      }
      case "tds": {
        const tax = amount("amount") * amount("rate") / 100;
        return [["Payment amount", currency.format(amount("amount"))], ["Database rate", `${amount("rate")}%`], ["Indicative TDS", currency.format(tax)], ["Net payable", currency.format(amount("amount") - tax)]];
      }
      case "tax": {
        const tax = amount("income") * amount("rate") / 100;
        return [["Taxable income", currency.format(amount("income"))], ["User-entered rate", `${amount("rate")}%`], ["Indicative tax", currency.format(tax)], ["Income after estimate", currency.format(amount("income") - tax)]];
      }
      case "profit":
        return [["Revenue", currency.format(amount("revenue"))], ["Expenses", currency.format(amount("expenses"))], ["Net profit", currency.format(amount("revenue") - amount("expenses"))]];
      case "net-worth":
        return [["Assets", currency.format(amount("assets"))], ["Liabilities", currency.format(amount("liabilities"))], ["Net worth", currency.format(amount("assets") - amount("liabilities"))]];
      case "capital": {
        const netWorth = amount("assets") - amount("liabilities");
        return [["Net worth", currency.format(netWorth)], ["Eligible long-term capital", currency.format(amount("longTermCapital"))], ["Indicative effective capital", currency.format(netWorth + amount("longTermCapital"))]];
      }
      case "hra": {
        const salary = amount("salary");
        const exemption = Math.max(0, Math.min(
          amount("hraReceived"),
          amount("rent") - salary * 0.1,
          salary * amount("exemptionPercent") / 100
        ));
        return [["Monthly salary (basic)", currency.format(salary)], ["HRA received", currency.format(amount("hraReceived"))], ["Rent paid", currency.format(amount("rent"))], ["Indicative monthly exemption", currency.format(exemption)]];
      }
      case "nsc": {
        const maturity = amount("principal") * (1 + amount("rate") / 100) ** amount("years");
        return [["Principal", currency.format(amount("principal"))], ["User-entered annual rate", `${amount("rate")}%`], ["Tenure", `${amount("years")} years`], ["Estimated maturity", currency.format(maturity)]];
      }
      case "emi": {
        const months = amount("years") * 12;
        const monthlyRate = amount("rate") / 1200;
        const installment = months === 0
          ? 0
          : monthlyRate === 0
            ? amount("principal") / months
            : amount("principal") * monthlyRate * (1 + monthlyRate) ** months / ((1 + monthlyRate) ** months - 1);
        return [["Principal", currency.format(amount("principal"))], ["Monthly installment", currency.format(installment)], ["Total repayment", currency.format(installment * months)], ["Total interest", currency.format(Math.max(0, installment * months - amount("principal")))]];
      }
      case "installments": {
        const count = amount("installment") > 0 ? Math.ceil(amount("total") / amount("installment")) : 0;
        return [["Total amount", currency.format(amount("total"))], ["Amount per installment", currency.format(amount("installment"))], ["Installments required", String(count)]];
      }
      case "rera": {
        const charge = amount("propertyValue") * amount("rate") / 100;
        return [["Property value", currency.format(amount("propertyValue"))], ["User-entered rate", `${amount("rate")}%`], ["Indicative amount", currency.format(charge)]];
      }
    }
  }, [gstMode, kind, values]);

  const fields: Record<CalculatorKind, Array<[string, string, string]>> = {
    gst: [["amount", "Taxable amount (INR)", "1000"]],
    tds: [["amount", "Payment amount (INR)", "1000"]],
    tax: [["income", "Taxable income (INR)", "1000"], ["rate", "Tax rate (%) — enter applicable rate", "0.1"]],
    profit: [["revenue", "Revenue (INR)", "1000"], ["expenses", "Expenses (INR)", "1000"]],
    "net-worth": [["assets", "Total assets (INR)", "1000"], ["liabilities", "Total liabilities (INR)", "1000"]],
    capital: [["assets", "Total assets (INR)", "1000"], ["liabilities", "Total liabilities (INR)", "1000"], ["longTermCapital", "Eligible long-term capital (INR)", "1000"]],
    hra: [["salary", "Monthly basic salary (INR)", "1000"], ["hraReceived", "Monthly HRA received (INR)", "1000"], ["rent", "Monthly rent paid (INR)", "1000"]],
    nsc: [["principal", "Investment amount (INR)", "1000"], ["rate", "Annual rate (%) — enter applicable rate", "0.1"], ["years", "Tenure (years)", "1"]],
    emi: [["principal", "Loan principal (INR)", "1000"], ["rate", "Annual interest rate (%)", "0.1"], ["years", "Tenure (years)", "1"]],
    installments: [["total", "Total amount (INR)", "1000"], ["installment", "Amount per installment (INR)", "1000"]],
    rera: [["propertyValue", "Property value (INR)", "1000"], ["rate", "Applicable rate (%) — enter verified rate", "0.1"]]
  };

  function updateValue(field: string, value: string) {
    setValues((current) => ({ ...current, [field]: Math.max(0, Number(value) || 0) }));
  }

  return (
    <main className="calculator-page">
      <SiteHeader />
      <section className="calculator-experience section-shell">
        <div className="eyebrow"><span className="eyebrow-line" /> LIVE INTERACTIVE WORKSHEET</div>
        <div className="calculator-experience-heading">
          <div><h1>{title}</h1><p>Enter assumptions to see an immediate calculation. Rates are loaded from the active database when available.</p></div>
          <span className="calc-icon"><Calculator size={20} /></span>
        </div>
        {error && <p className="directory-state api-error" role="alert">{error}</p>}
        {offlineNotice && <p className="directory-state" role="status">{offlineNotice}</p>}
        <div className="calculator-experience-grid">
          <section className="calculator-form-card" aria-label={`${title} inputs`}>
            {fields[kind].map(([key, label, step]) => (
              <label className="field" key={key}>
                <span>{kind === "gst" ? gstMode === "exclusive" ? "Taxable amount (INR)" : "Invoice amount including GST (INR)" : label}</span>
                <input
                  min="0"
                  onChange={(event) => updateValue(key, event.target.value)}
                  step={step}
                  type="number"
                  value={values[key] ?? 0}
                />
              </label>
            ))}
            {kind === "gst" && (
              <div className="toggle-row">
                <span>Entered amount includes GST</span>
                <button
                  aria-pressed={gstMode === "inclusive"}
                  className={`toggle-control ${gstMode === "inclusive" ? "on" : ""}`}
                  onClick={() => setGstMode((current) => current === "exclusive" ? "inclusive" : "exclusive")}
                  type="button"
                >
                  {gstMode === "inclusive" ? "Inclusive" : "Exclusive"}
                </button>
              </div>
            )}
            {(kind === "gst" || kind === "tds") && (
              <label className="field">
                <span>{kind === "gst" ? "GST rate · live database" : "TDS provision · live database rate"}</span>
                <div className="select-wrap">
                  <select
                    disabled={loading || rates.length === 0}
                    value={selectedRateCode}
                    onChange={(event) => {
                      const record = rates.find((rate) => rate.code === event.target.value);
                      setSelectedRateCode(event.target.value);
                      if (record) setValues((current) => ({ ...current, rate: record.rate }));
                    }}
                  >
                    {rates.map((rate) => <option key={rate.code} value={rate.code}>{rate.code} · {rate.rate}%</option>)}
                    {!rates.length && <option value="">Rates unavailable</option>}
                  </select>
                  <ChevronDown size={14} />
                </div>
              </label>
            )}
            {kind === "hra" && (
              <label className="field">
                <span>Applicable salary cap (%)</span>
                <div className="select-wrap">
                  <select value={values.exemptionPercent} onChange={(event) => updateValue("exemptionPercent", event.target.value)}>
                    <option value={40}>40% — non-metro assumption</option>
                    <option value={50}>50% — metro assumption</option>
                  </select>
                  <ChevronDown size={14} />
                </div>
              </label>
            )}
            {selectedRate && <p className="calc-hint">Rate record: {selectedRate.description} · effective {selectedRate.effectiveFrom}</p>}
            {loading && <p className="directory-state">Loading live rates...</p>}
          </section>
          <section className="calculator-result-card" aria-live="polite">
            <span className="calc-overline">CALCULATION BREAKDOWN</span>
            <AnimatePresence initial={false}>
              {result.map(([label, value], index) => (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className={index === result.length - 1 ? "experience-result-total" : "experience-result-row"}
                  exit={{ opacity: 0, y: -4 }}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                  key={label}
                  layout={!prefersReducedMotion}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span>{label}</span><strong>{value}</strong>
                </motion.div>
              ))}
            </AnimatePresence>
            <p className="directory-note">
              Indicative only. Tax, RERA, investment, HRA, and financing treatment depends on current rules,
              jurisdiction, eligibility, and the applicable year. Verify inputs and rates independently.
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
