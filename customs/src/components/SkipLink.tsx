"use client";

export function focusMainContent(): boolean {
  const main = document.getElementById("main-content");
  if (!main) return false;
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
  return true;
}

export function SkipLink() {
  return (
    <a
      href="#main-content"
      onClick={(event) => {
        event.preventDefault();
        focusMainContent();
      }}
      className="skip-link sr-only z-50 rounded-control bg-ink px-4 py-3 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 print:hidden"
    >
      跳到主要内容
    </a>
  );
}
