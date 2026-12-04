"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "今日关口" },
  { href: "/inspect", label: "过关台" },
  { href: "/mine", label: "我的关册" },
];

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-desk-900 bg-desk-50/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="过海关 首页">
          <span className="flex h-8 w-8 items-center justify-center border border-desk-900 text-xs font-bold text-desk-900">
            关
          </span>
          <span className="text-sm font-semibold tracking-wide text-desk-900">
            过海关
            <span className="ml-1.5 hidden text-xs font-normal text-desk-500 lg:inline">
              COPY CUSTOMS / EDITORIAL DESK
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-xs sm:text-sm" aria-label="主导航">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-2.5 py-1.5 transition-colors ${
                  active
                    ? "bg-desk-900 text-white"
                    : "text-desk-700 hover:bg-desk-200 hover:text-redline"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
