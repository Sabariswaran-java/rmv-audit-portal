import DirectoryExplorer from "@/app/DirectoryExplorer";

export default async function ServicePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DirectoryExplorer category="services" slug={slug} />;
}
