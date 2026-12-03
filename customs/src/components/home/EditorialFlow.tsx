export function EditorialFlow() {
  return (
    <div className="panel p-4 sm:p-5">
      <svg viewBox="0 0 1200 240" role="img" aria-label="文案审校从原文、规则、文化到定稿的四步流程" className="block h-auto w-full">
        <path d="M80 120 H1120" fill="none" stroke="#d9d9d2" strokeWidth="2" />
        <path d="M80 120 H650" fill="none" stroke="#c43d32" strokeWidth="3" />
        <g fill="#ffffff" stroke="#111111" strokeWidth="2">
          <rect x="48" y="88" width="64" height="64" />
          <rect x="382" y="88" width="64" height="64" />
          <rect x="716" y="88" width="64" height="64" />
        </g>
        <g fill="#111111" fontFamily="sans-serif" fontSize="24" textAnchor="middle">
          <text x="80" y="129">文</text>
          <text x="414" y="129">规</text>
          <text x="748" y="129">文</text>
        </g>
        <g transform="translate(1010 76)">
          <rect x="0" y="0" width="150" height="88" fill="#ffffff" stroke="#2f6b4f" strokeWidth="3" />
          <text x="75" y="34" fill="#2f6b4f" fontFamily="sans-serif" fontSize="14" textAnchor="middle">CLEARED</text>
          <text x="75" y="66" fill="#2f6b4f" fontFamily="sans-serif" fontSize="26" fontWeight="700" textAnchor="middle">定稿</text>
        </g>
        <g fill="#c43d32">
          <rect x="220" y="112" width="16" height="16" />
          <rect x="554" y="112" width="16" height="16" />
          <rect x="888" y="112" width="16" height="16" />
        </g>
        <g fill="#6b6b66" fontFamily="sans-serif" fontSize="14" textAnchor="middle">
          <text x="80" y="184">保留原文片段</text>
          <text x="414" y="184">标出高风险表述</text>
          <text x="748" y="184">校准市场与平台</text>
          <text x="1085" y="184">复制即可发布</text>
        </g>
      </svg>
    </div>
  );
}
