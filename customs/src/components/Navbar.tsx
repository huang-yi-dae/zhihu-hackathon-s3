"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";

const NAV = [
  { href: "/", label: "首页" },
  { href: "/inspect", label: "过关台" },
  { href: "/templates", label: "场景模板" },
  { href: "/mine", label: "我的关册" },
];

function BrandMark() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-ink text-white shadow-sm">
      <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="h-6 w-6">
        <path d="M8 7.5h10.5A5.5 5.5 0 0 1 24 13v11.5H13.5A5.5 5.5 0 0 1 8 19V7.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 12h8M12 16h8M12 20h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="m20.5 19.5 2 2 3.5-4" stroke="#7DD3C7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function AuthControl() {
  const { user, loading, loggingOut, logout } = useAuth();

  if (loading) {
    return <span className="inline-flex min-h-11 items-center px-2 text-xs text-muted-foreground">身份读取…</span>;
  }

  if (!user) {
    return (
      <a href="/api/auth/login" className="btn btn-secondary btn-sm">
        知乎登录
      </a>
    );
  }

  return (
    <div
      role="group"
      aria-label={`已登录：${user.name}`}
      className="flex items-center gap-2 md:border-l md:border-border md:pl-3"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-dark" aria-hidden="true">
        {user.name.trim().slice(0, 1) || "知"}
      </span>
      <span className="hidden max-w-28 truncate text-xs font-semibold text-ink sm:block" title={user.name}>
        {user.name}
      </span>
      <button
        type="button"
        onClick={() => void logout()}
        disabled={loggingOut}
        className="inline-flex min-h-11 items-center rounded-control px-2 text-xs font-semibold text-muted-foreground transition hover:bg-white hover:text-ink disabled:cursor-wait disabled:opacity-50"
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
    <header className="site-header sticky top-0 z-40 border-b border-border bg-paper print:hidden">
      <div className="container-shell">
        <div className="flex min-h-[72px] flex-wrap items-center gap-3 py-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-control" aria-label="过海关 首页">
            <BrandMark />
            <span className="leading-none">
              <span className="block font-display text-sm font-extrabold tracking-[0.08em] text-ink">过海关</span>
              <span className="mt-1 hidden font-mono text-[9px] font-medium tracking-[0.16em] text-muted-foreground sm:block">COPY CUSTOMS</span>
            </span>
          </Link>

          <nav
            className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-border pt-2 md:order-2 md:ml-auto md:w-auto md:border-0 md:pt-0"
            aria-label="主导航"
          >
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-control px-3 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-ink text-white"
                      : "text-muted-foreground hover:bg-white hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="order-2 ml-auto md:order-3 md:ml-2">
            <AuthControl />
          </div>
        </div>

        {notice && (
          <div className="pb-3">
            <p role="status" className="rounded-control border border-border bg-white px-3 py-2 text-xs leading-5 text-desk-700">
              {notice}
            </p>
          </div>
        )}
      </div>
    </header>
  );
}
