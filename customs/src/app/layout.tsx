import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { PRODUCT_VERSION } from "@/lib/version";

export const metadata: Metadata = {
  title: "过海关 Copy Customs · 文案文化海关",
  description:
    "把推广文案与对外话术送进日本 / 韩国 / 东南亚文化海关：通关章、雷点、本地化定稿、平台语气与依据。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-6 sm:px-6">
            {children}
          </main>
          <footer className="border-t border-desk-900 bg-desk-50">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-desk-500 sm:px-6">
              <span>过海关 Copy Customs / 知乎黑客松 S3 / AI × 出海</span>
              <span className="mono-num">v{PRODUCT_VERSION} / 免登录主路径可用</span>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
