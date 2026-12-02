import Link from "next/link";

const NAV = [
  { href: "/", label: "今日关口" },
  { href: "/inspect", label: "过关台" },
  { href: "/mine", label: "我的关册" },
];

export function Navbar() {
  return (
    <header className="border-b hairline bg-paper-50/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center border border-stamp-600 text-[11px] font-semibold text-stamp-600">
            关
          </span>
          <span className="text-sm font-semibold tracking-wide text-ink-900">
            过海关
            <span className="ml-1.5 text-xs font-normal text-ink-500">
              Copy Customs
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-xs sm:text-sm">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-sm px-2.5 py-1.5 text-ink-700 transition-colors hover:bg-paper-100 hover:text-ink-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
