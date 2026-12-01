import DirectoryExplorer from "@/app/DirectoryExplorer";

export default async function DirectoryPage({
  params
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  return <DirectoryExplorer category={category} slug={slug} />;
}
