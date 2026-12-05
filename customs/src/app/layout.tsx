import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { SkipLink } from "@/components/SkipLink";
import { AuthProvider } from "@/lib/auth/AuthProvider";

export const metadata: Metadata = {
  title: "过海关 Copy Customs · 文案文化海关",
  description:
    "把推广文案与对外话术送进日本 / 韩国 / 东南亚文化海关：标出雷点、给出依据，并生成可直接发布的本地化定稿。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <AuthProvider>
          <SkipLink />
          <Navbar />
          <main id="main-content" tabIndex={-1} className="site-main">
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
