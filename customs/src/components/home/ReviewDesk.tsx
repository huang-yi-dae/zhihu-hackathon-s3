import Link from "next/link";
import { MARKET_LABEL, PLATFORM_LABEL, VERDICT_LABEL, type Verdict } from "@/lib/analysis/types";
import { defaultSample } from "@/lib/data/samples";

const VERDICT_STYLE: Record<Verdict, { text: string; ring: string }> = {
  clear: { text: "text-pass", ring: "border-pass" },
  recheck: { text: "text-amber", ring: "border-amber" },
  hold: { text: "text-redline", ring: "border-redline" },
};

/** 从规则理由开头的「[类别]」取出类别短标签。 */
function categoryOf(reason: string): string | null {
  return reason.match(/^\[([^\]]+)\]/)?.[1] ?? null;
}

/** 把原文里的高危片段用朱红审校线标出来；按出现顺序，最多 3 段。 */
function RedlinedText({ text, quotes }: { text: string; quotes: string[] }) {
  if (!quotes.length) return <>{text}</>;
  const pattern = quotes.map((quote) => quote.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const parts = text.split(new RegExp(`(${pattern})`, "g"));
  const quoted = new Set(quotes);
  return (
    <>
      {parts.map((part, index) =>
        quoted.has(part) ? (
          <span key={index} className="redline text-redline">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * 首屏「审校台」示例卡：内容直接取自默认演示样本，判定与报告永远一致，不手抄。
 */
export function ReviewDesk() {
  const sample = defaultSample();
  const report = sample.bakedReport;
  const style = VERDICT_STYLE[report.verdict];
  const highQuotes = report.risks
    .filter((risk) => risk.severity === "high")
    .map((risk) => risk.quote)
    .slice(0, 3);
  const shownRisks = report.risks.slice(0, 2);
  const firstRewriteLine = report.rewrite.split("\n")[0];

  return (
    <div className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-900 px-4 py-3">
        <p className="font-mono text-xs tracking-[0.1em] text-desk-500">REVIEW DESK / 示例</p>
        <span className={`border px-2 py-0.5 text-xs font-semibold ${style.ring} ${style.text}`}>
          {VERDICT_LABEL[report.verdict]}
        </span>
      </div>
      <div className="grid md:grid-cols-2">
        <div className="border-b border-desk-300 p-4 md:border-b-0 md:border-r">
          <p className="text-xs text-desk-500">送检原文</p>
          <p className="mt-3 text-sm leading-7 text-desk-900">
            <RedlinedText text={sample.text} quotes={highQuotes} />
          </p>
          <ul className="mt-5 space-y-1 border-l-2 border-redline pl-3 text-xs leading-6 text-desk-700">
            {shownRisks.map((risk, index) => (
              <li key={risk.id}>
                高危 {String(index + 1).padStart(2, "0")}
                {categoryOf(risk.reason) ? ` · ${categoryOf(risk.reason)}` : ""}
              </li>
            ))}
            {report.risks.length > shownRisks.length && (
              <li className="text-desk-500">另有 {report.risks.length - shownRisks.length} 条，见完整报告</li>
            )}
          </ul>
        </div>
        <div className="p-4">
          <p className="text-xs text-pass">审校定稿</p>
          <p className="mt-3 text-sm leading-7 text-desk-900">{firstRewriteLine}</p>
          <div className="mt-5 border-t border-desk-300 pt-3 text-xs leading-6 text-desk-500">
            {MARKET_LABEL[sample.defaultMarket]} · {PLATFORM_LABEL[sample.defaultPlatform]} · 共 {report.risks.length} 条雷点
          </div>
        </div>
      </div>
      <Link
        href={`/inspect?sample=${sample.id}`}
        className="block border-t border-desk-900 px-4 py-2.5 text-center text-xs font-semibold text-desk-900 transition hover:bg-desk-900 hover:text-white"
      >
        查看这条的完整报告 →
      </Link>
    </div>
  );
}
