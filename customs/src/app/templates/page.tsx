import type { Metadata } from "next";
import { TemplateLibrary } from "@/components/templates/TemplateLibrary";

export const metadata: Metadata = {
  title: "场景模板 · 过海关 Copy Customs",
  description: "按市场与平台筛选出海文案场景模板，一键带入审校台。",
};

export default function TemplatesPage() {
  return <TemplateLibrary />;
}
