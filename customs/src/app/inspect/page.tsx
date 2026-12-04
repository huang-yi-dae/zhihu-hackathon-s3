import type { Metadata } from "next";
import { InspectForm } from "@/components/inspect/InspectForm";
import { defaultSample, getSample } from "@/lib/data/samples";
import { isLlmConfigured } from "@/lib/llm/client";

export const metadata: Metadata = {
  title: "过关台 · 过海关 Copy Customs",
};

export default async function InspectPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string; entry?: string }>;
}) {
  const { sample: sampleParam, entry: entryParam } = await searchParams;
  const entryId = typeof entryParam === "string" && entryParam.trim() ? entryParam.trim() : undefined;
  // 带 ?sample= 时以 query 为准；无 query 时预填默认扣关样本，保证首屏就有可送检内容；
  // query 指向的样本不存在时也回落到默认样本，而不是给一张空表
  const requested = typeof sampleParam === "string" && sampleParam.trim() ? getSample(sampleParam.trim()) : undefined;
  const sample = requested ?? defaultSample();
  const sampleMissing = Boolean(sampleParam) && !requested;
  // 只有从样本链接进来才自动送检；空手进过关台的人多半要粘贴自己的文案
  const autoSampleId = (requested || sampleMissing) && !entryId ? sample.id : undefined;

  return (
    <InspectForm
      key={entryId ? `entry:${entryId}` : (sample.id)}
      initialText={entryId ? "" : sample.text}
      initialMarket={sample.defaultMarket}
      initialPlatform={sample.defaultPlatform}
      initialSampleId={autoSampleId}
      initialEntryId={entryId}
      sampleMissing={sampleMissing}
      liveReady={isLlmConfigured()}
    />
  );
}
