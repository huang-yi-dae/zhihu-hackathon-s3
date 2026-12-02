import type { Metadata } from "next";
import { InspectForm } from "@/components/inspect/InspectForm";
import { getSample } from "@/lib/data/samples";

export const metadata: Metadata = {
  title: "过关台 · 过海关 Copy Customs",
};

export default async function InspectPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const { sample: sampleParam } = await searchParams;
  const sample = sampleParam ? getSample(sampleParam) : undefined;

  return (
    <InspectForm
      key={sample?.id ?? "blank"}
      initialText={sample?.text ?? ""}
      initialMarket={sample?.defaultMarket ?? "jp"}
      initialPlatform={sample?.defaultPlatform ?? "tiktok"}
      initialSampleId={sample?.id}
    />
  );
}
