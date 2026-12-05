import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AuthProvider } from "@/lib/auth/AuthProvider";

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

        </AuthProvider>
      </body>
    </html>
  );
}
