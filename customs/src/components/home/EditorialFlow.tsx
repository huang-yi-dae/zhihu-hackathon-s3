const STEPS = [
  { no: "01", title: "原文", note: "送进来的文案原样保留，每条判断都回指原文片段。" },
  { no: "02", title: "雷点", note: "先过安全合规与文化礼仪，高危直接扣关。" },
  { no: "03", title: "口径", note: "按目标市场与平台调性校准语气。" },
  { no: "04", title: "改稿", note: "给出可直接发布的本地化版本；实时审校不可用时提供可执行修改清单。" },
];

/** 「原文 → 雷点 → 口径 → 定稿」四道关：用 HTML 栅格而非 SVG，保证 375 宽度也能读。 */
export function EditorialFlow() {
  return (
    <ol className="grid grid-cols-2 gap-px border border-desk-300 bg-desk-300 lg:grid-cols-4">
      {STEPS.map((step, index) => {
        const last = index === STEPS.length - 1;
        return (
          <li key={step.no} className={`bg-white p-4 sm:p-5 ${last ? "text-pass" : "text-desk-900"}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className={`font-mono text-xs ${last ? "text-pass" : "text-redline"}`}>{step.no}</span>
              <span className="font-mono text-xs text-desk-500">{last ? "CLEARED" : "CHECK"}</span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-[0.12em]">{step.title}</p>
            <p className="mt-2 text-xs leading-6 text-desk-500">{step.note}</p>
          </li>
        );
      })}
    </ol>
  );
}
