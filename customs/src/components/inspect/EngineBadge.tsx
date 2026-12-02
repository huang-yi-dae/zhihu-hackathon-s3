import type { Engine } from "@/lib/analysis/types";
import { ENGINE_LABEL } from "@/lib/analysis/types";

const ENGINE_NOTE: Record<Engine, string> = {
  live: "由已配置的 LLM 实时生成",
  demo: "预置样本的演示报告，非实时生成",
  rules: "无 LLM key，由本地规则引擎生成",
};

const ENGINE_STYLE: Record<Engine, string> = {
  live: "border-pass-600 text-pass-600",
  demo: "border-check-600 text-check-600",
  rules: "border-ink-700 text-ink-700",
};

export function EngineBadge({ engine }: { engine: Engine }) {
  return (
    <span
      title={ENGINE_NOTE[engine]}
      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] ${ENGINE_STYLE[engine]}`}
    >
      <span className="font-medium">{ENGINE_LABEL[engine]}</span>
      <span className="opacity-70">engine={engine}</span>
    </span>
  );
}

export function EngineNote({ engine }: { engine: Engine }) {
  return <p className="text-xs text-ink-500">{ENGINE_NOTE[engine]}</p>;
}
