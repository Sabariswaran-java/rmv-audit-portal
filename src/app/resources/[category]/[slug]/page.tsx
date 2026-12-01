import Link from "next/link";
import { ArrowUpRight, FileSearch, ShieldCheck } from "lucide-react";
import SiteHeader from "@/app/SiteHeader";

type ResourceDetail = {
  code: string;
  title: string;
  category: string;
  summary: string;
  jurisdiction: string;
  section: string | null;
  effectiveDate: string | null;
  downloadUrl: string | null;
  route: string;
  relatedResources: Array<{
    code: string;
    title: string;
    category: string;
    summary: string;
  }>;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export const dynamic = "force-dynamic";

export default async function ResourceDetailPage({
  params
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const search = new URLSearchParams({ category, slug });
  let resource: ResourceDetail | null = null;
  let error = "";

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/resources/detail?${search}`, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (response.status === 404) {
      error = "This item is not available in the active statutory directory.";
    } else if (!response.ok) {
      throw new Error(`The resource service returned ${response.status}.`);
    } else {
      resource = await response.json() as ResourceDetail;
    }
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "The resource service could not be reached.";
  }

  return (
    <main className="resource-detail-page">
      <SiteHeader />
      <section className="resource-detail section-shell">
        {resource ? (
          <>
            <div className="eyebrow"><span className="eyebrow-line" /> {resource.category.toUpperCase()} · {resource.jurisdiction.toUpperCase()}</div>
            <span className="detail-code">{resource.code}</span>
            <h1>{resource.title}</h1>
            <p className="detail-summary">{resource.summary}</p>
            <div className="detail-meta">
              {resource.section && <div><span>SECTION / REFERENCE</span><strong>{resource.section}</strong></div>}
              <div><span>JURISDICTION</span><strong>{resource.jurisdiction}</strong></div>
              {resource.effectiveDate && <div><span>EFFECTIVE DATE</span><strong>{resource.effectiveDate}</strong></div>}
            </div>
            {resource.downloadUrl && (
              <a className="button detail-download" href={resource.downloadUrl} target="_blank" rel="noreferrer">
                Open official reference <ArrowUpRight size={15} />
              </a>
            )}
            {resource.relatedResources.length > 0 && (
              <section className="related-resources">
                <h2>Related references</h2>
                <div>
                  {resource.relatedResources.map((item) => (
                    <article key={item.code}>
                      <FileSearch size={16} />
                      <span><strong>{item.title}</strong><small>{item.summary}</small></span>
                    </article>
                  ))}
                </div>
              </section>
            )}
            <aside className="detail-disclaimer"><ShieldCheck size={16} /> Verify current law, notifications, effective dates, and applicability before relying on this informational reference.</aside>
          </>
        ) : (
          <div className="detail-error">
            <FileSearch size={22} />
            <div><h1>Reference unavailable</h1><p>{error}</p></div>
            <Link className="button" href="/#resources">Return to resource library</Link>
          </div>
        )}
      </section>
    </main>
  );
}
