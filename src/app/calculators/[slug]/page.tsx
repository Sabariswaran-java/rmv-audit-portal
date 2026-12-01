import CalculatorExperience from "@/app/CalculatorExperience";

export default async function CalculatorPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CalculatorExperience slug={slug} />;
}
