"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";

const NAV = [
  { href: "/", label: "今日关口" },
  { href: "/inspect", label: "过关台" },
  { href: "/mine", label: "我的关册" },
];

function AuthControl() {
  const { user, loading, loggingOut, logout } = useAuth();

  if (loading) {
    return <span className="px-2 py-1.5 text-xs text-desk-500">身份读取…</span>;
  }

  if (!user) {
    return (
      <a
        href="/api/auth/login"
        className="inline-flex min-h-9 items-center justify-center border border-desk-900 px-3 text-xs font-semibold text-desk-900 transition hover:bg-desk-900 hover:text-white"
      >
        知乎登录
      </a>
    );
  }

  return (
    <div className="flex items-center gap-2 border-l border-desk-300 pl-3 text-xs">
      <span className="max-w-32 truncate font-semibold text-desk-900" title={user.name}>
        {user.name}
      </span>
      <button
        type="button"
        onClick={() => void logout()}
        disabled={loggingOut}
        className="min-h-9 px-1 text-desk-500 underline decoration-desk-300 underline-offset-4 transition hover:text-redline hover:decoration-redline disabled:cursor-wait disabled:opacity-50"
      >
        {loggingOut ? "退出中…" : "退出"}
      </button>
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { notice } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-desk-900 bg-desk-50/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
        <div className="flex flex-wrap items-center gap-3">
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
          <AuthControl />
        </div>
      </div>
      {notice && (
        <div className="mx-auto w-full max-w-6xl px-4 pb-3 sm:px-6">
          <p role="status" className="border border-desk-300 bg-desk-100 px-3 py-2 text-xs text-desk-700">
            {notice}
          </p>
        </div>
      )}
    </header>
  );
}
