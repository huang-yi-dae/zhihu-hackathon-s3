import type { Engine } from "@/lib/analysis/types";
import { ENGINE_LABEL, ENGINE_NOTE } from "@/lib/analysis/types";

/** 三态是「数据来源」不是风险等级，配色统一中性灰，靠文字区分。 */
const ENGINE_STYLE: Record<Engine, string> = {
  live: "border-desk-300 bg-desk-100/80 text-desk-700",
  demo: "border-desk-300 bg-desk-100/80 text-desk-700",
  rules: "border-desk-300 bg-desk-100/80 text-desk-700",
};

export function EngineBadge({ engine }: { engine: Engine }) {
  return (
    <span
      title={ENGINE_NOTE[engine]}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${ENGINE_STYLE[engine]}`}
    >
      <span className="signal-dot" aria-hidden="true" />
      <span className="font-medium">{ENGINE_LABEL[engine]}</span>
    </span>
  );
}

export function EngineNote({ engine }: { engine: Engine }) {
  return <p className="text-sm leading-6 text-desk-500">{ENGINE_NOTE[engine]}</p>;
}
