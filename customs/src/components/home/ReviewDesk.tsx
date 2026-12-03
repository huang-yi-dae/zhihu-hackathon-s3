export function ReviewDesk() {
  return (
    <div className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-900 px-4 py-3">
        <p className="font-mono text-xs tracking-[0.1em] text-desk-500">REVIEW DESK / SAMPLE 01</p>
        <span className="border border-redline px-2 py-0.5 text-xs font-semibold text-redline">补检</span>
      </div>
      <div className="grid md:grid-cols-2">
        <div className="border-b border-desk-300 p-4 md:border-b-0 md:border-r">
          <p className="text-xs text-desk-500">送检原文</p>
          <p className="mt-3 text-sm leading-7 text-desk-900">
            这瓶精华<span className="redline text-redline">100% 治愈痘痘肌</span>，
            <span className="redline text-redline">七天见效</span>。
          </p>
          <div className="mt-5 border-l-2 border-redline pl-3 text-xs leading-6 text-desk-700">
            高危 01：绝对化与医疗功效承诺<br />
            高危 02：具体见效周期缺少依据
          </div>
        </div>
        <div className="p-4">
          <p className="text-xs text-pass">审校定稿</p>
          <p className="mt-3 text-sm leading-7 text-desk-900">
            轻盈质地精华，帮助肌肤维持水润状态。效果因人而异，建议先做局部测试。
          </p>
          <div className="mt-5 border-t border-desk-300 pt-3 text-xs leading-6 text-desk-500">
            保留卖点：质地与护理场景<br />
            删除风险：治愈、100%、七天见效
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 border-t border-desk-300 text-center text-xs">
        <div className="border-r border-desk-300 px-2 py-2 text-desk-500">日本</div>
        <div className="border-r border-desk-300 px-2 py-2 text-desk-500">TikTok</div>
        <div className="px-2 py-2 text-desk-500">engine=demo</div>
      </div>
    </div>
  );
}
