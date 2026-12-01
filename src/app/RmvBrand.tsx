/* eslint-disable @next/next/no-img-element */

export default function RmvBrand({ header = false }: { header?: boolean }) {
  return (
    <img
      alt="RMV Audits — Trust, Assurance, Growth"
      className="brand-logo"
      height={header ? "72" : "96"}
      src={header ? "/images/logo-header.png" : "/images/logo.jpeg"}
      width={header ? "120" : "96"}
    />
  );
}
