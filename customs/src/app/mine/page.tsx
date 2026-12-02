import type { Metadata } from "next";
import { GateBookPanel } from "@/components/mine/GateBookPanel";

export const metadata: Metadata = {
  title: "我的关册 · 过海关 Copy Customs",
};

export default function MinePage() {
  return <GateBookPanel />;
}
