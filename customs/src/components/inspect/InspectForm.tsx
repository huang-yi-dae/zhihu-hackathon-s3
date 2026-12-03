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
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.1em] text-redline">INPUT / 送检文案</p>
            <h1 className="mt-1 text-2xl font-bold text-desk-900">过关台</h1>
          </div>
          <span className="text-xs text-desk-500">
            L0 免登录{anonymousId ? ` / 关员 ${anonymousId.slice(0, 13)}` : ""}
          </span>
        </div>

        <label htmlFor="copy-text" className="mt-5 block text-sm text-desk-700">
          送检文案
        </label>
        <textarea
          id="copy-text"
          value={text}
          maxLength={MAX_LENGTH}
          onChange={(event) => handleTextChange(event.target.value)}
          rows={7}
          placeholder="粘贴要投放的推广文案或对外话术，例如：这瓶精华100%治愈痘痘肌，七天见效…"
          className="mt-2 w-full resize-y border border-desk-300 bg-desk-50 px-3 py-3 text-base leading-7 text-desk-900 outline-none transition focus:border-redline"
        />
        <div className="mt-1 flex justify-between text-xs text-desk-500">
          <span>{sampleId ? "当前为演示样本，修改后将按规则引擎重新判定" : " "}</span>
          <span className="mono-num">{text.length}/{MAX_LENGTH}</span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-desk-700">目标市场</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="目标市场">
              {MARKETS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={market === item}
                  onClick={() => setMarket(item)}
                  className={`min-h-10 border px-3 text-sm transition ${
                    market === item
                      ? "border-desk-900 bg-desk-900 text-white"
                      : "border-desk-300 text-desk-700 hover:border-desk-900 hover:text-desk-900"
                  }`}
                >
                  {MARKET_LABEL[item]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm text-desk-700">平台调性</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="平台调性">
              {PLATFORMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={platform === item}
                  onClick={() => setPlatform(item)}
                  className={`min-h-10 border px-3 text-sm transition ${
                    platform === item
                      ? "border-redline bg-redline text-white"
                      : "border-desk-300 text-desk-700 hover:border-desk-900 hover:text-desk-900"
                  }`}
                >
                  {PLATFORM_LABEL[item]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center bg-desk-900 px-5 text-sm font-bold text-white transition hover:bg-redline disabled:opacity-50"
          >
            {loading ? "查验中…" : "开始查验"}
          </button>
          <button
            type="button"
            onClick={() => {
              setText("");
              setReport(null);
              setSampleId(undefined);
              setError("");
            }}
            className="inline-flex min-h-11 items-center justify-center border border-desk-900 px-4 text-sm text-desk-900 transition hover:bg-desk-200"
          >
            清空
          </button>
          <span className="text-xs text-desk-500">实时 / 演示 / 规则 以报告标注为准</span>
          {error && <span className="text-sm text-redline">{error}</span>}
        </div>
      </form>

      {report && <ReportView report={report} original={submitted} />}
    </div>
  );
}
