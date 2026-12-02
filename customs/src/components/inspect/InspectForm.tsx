"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ReportView } from "./ReportView";
import { appendGateBook } from "@/lib/auth/anonymous";
import { useGateBook } from "@/lib/auth/useGateBook";
import { samples } from "@/lib/data/samples";
import {
  MARKETS,
  MARKET_LABEL,
  PLATFORMS,
  PLATFORM_LABEL,
  type InspectReport,
  type Market,
  type Platform,
} from "@/lib/analysis/types";

const MAX_LENGTH = 2000;

export interface InspectFormProps {
  initialText: string;
  initialMarket: Market;
  initialPlatform: Platform;
  initialSampleId?: string;
}

export function InspectForm({
  initialText,
  initialMarket,
  initialPlatform,
  initialSampleId,
}: InspectFormProps) {
  const router = useRouter();
  const { anonymousId } = useGateBook();

  const [text, setText] = useState(initialText);
  const [market, setMarket] = useState<Market>(initialMarket);
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const [sampleId, setSampleId] = useState<string | undefined>(initialSampleId);
  const [report, setReport] = useState<InspectReport | null>(null);
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runInspect = useCallback(
    async (payload: {
      text: string;
      market: Market;
      platform: Platform;
      sampleId?: string;
    }) => {
      const trimmed = payload.text.trim();
      if (!trimmed) {
        setError("请先粘贴要送检的文案，或从首页选一条演示样本。");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/inspect", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...payload, text: trimmed }),
        });
        const data = (await response.json()) as InspectReport & { error?: string };
        if (!response.ok || data.error) {
          setError(`送检失败：${data.error ?? response.status}`);
          setReport(null);
          return;
        }
        setReport(data);
        setSubmitted(trimmed);
        appendGateBook({
          id: `${Date.now()}`,
          at: Date.now(),
          title:
            samples.find((item) => item.id === payload.sampleId)?.title ??
            `${MARKET_LABEL[payload.market]} · ${PLATFORM_LABEL[payload.platform]}`,
          market: payload.market,
          platform: payload.platform,
          verdict: data.verdict,
          engine: data.engine,
          riskCount: data.risks.length,
          excerpt: trimmed.slice(0, 40),
        });
      } catch {
        setError("网络异常，请重试。");
        setReport(null);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void runInspect({ text, market, platform, sampleId });
  }

  function handleTextChange(value: string) {
    setText(value);
    // 手改文案后不再按样本走预烘焙，避免结果与输入不符
    if (sampleId) {
      setSampleId(undefined);
      router.replace("/inspect");
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="paper-card px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-lg font-semibold text-ink-900">过关台</h1>
          <span className="text-xs text-ink-500">
            免登录可用{anonymousId ? ` · 关员 ${anonymousId.slice(0, 13)}` : ""}
          </span>
        </div>

        <label htmlFor="copy-text" className="mt-4 block text-xs text-ink-500">
          送检文案
        </label>
        <textarea
          id="copy-text"
          value={text}
          maxLength={MAX_LENGTH}
          onChange={(event) => handleTextChange(event.target.value)}
          rows={7}
          placeholder="粘贴要投放的推广文案或对外话术，例如：这瓶精华100%治愈痘痘肌，七天见效…"
          className="mt-1.5 w-full resize-y border hairline bg-paper-50/60 px-3 py-2.5 text-sm leading-6 text-ink-900 outline-none focus:border-ink-700"
        />
        <div className="mt-1 flex justify-between text-[11px] text-ink-500">
          <span>
            {sampleId ? "当前为演示样本，修改后将按规则引擎重新判定" : "　"}
          </span>
          <span className="mono-num">
            {text.length}/{MAX_LENGTH}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="market" className="block text-xs text-ink-500">
              目标市场
            </label>
            <select
              id="market"
              value={market}
              onChange={(event) => setMarket(event.target.value as Market)}
              className="mt-1.5 w-full border hairline bg-paper-50/60 px-3 py-2 text-sm text-ink-900 outline-none focus:border-ink-700"
            >
              {MARKETS.map((item) => (
                <option key={item} value={item}>
                  {MARKET_LABEL[item]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="platform" className="block text-xs text-ink-500">
              平台调性
            </label>
            <select
              id="platform"
              value={platform}
              onChange={(event) => setPlatform(event.target.value as Platform)}
              className="mt-1.5 w-full border hairline bg-paper-50/60 px-3 py-2 text-sm text-ink-900 outline-none focus:border-ink-700"
            >
              {PLATFORMS.map((item) => (
                <option key={item} value={item}>
                  {PLATFORM_LABEL[item]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="border border-stamp-600 bg-stamp-600 px-5 py-2 text-sm text-paper-50 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "查验中" : "送检"}
          </button>
          <button
            type="button"
            onClick={() => {
              setText("");
              setReport(null);
              setSampleId(undefined);
              setError("");
            }}
            className="border hairline px-4 py-2 text-sm text-ink-700 transition-colors hover:bg-paper-100"
          >
            清空
          </button>
          {error && <span className="text-sm text-hold-600">{error}</span>}
        </div>
      </form>

      {report && <ReportView report={report} original={submitted} />}
    </div>
  );
}
