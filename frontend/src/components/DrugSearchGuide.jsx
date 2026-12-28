import { Database, ExternalLink } from "lucide-react";
import CatalogNavigation from "./CatalogNavigation";

export function DrugSearchHeader() {
  return (
    <div className="mb-8 border-b border-gray-200 pb-7">
      <p className="mb-3 flex items-center gap-2 text-sm font-medium tracking-wide text-emerald-800"><Database size={17} aria-hidden="true" />台灣藥品開放資料</p>
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">西藥商品與禁用成分查詢</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-gray-600">輸入藥袋上的商品名、英文成分或許可證字號，核對完整配方，再確認比賽期間與使用條件。</p>
      <p className="mt-3 text-sm font-medium text-amber-900">查無資料不代表可用。禁用判讀為初步對照，請以最新官方資訊與專業確認為準。</p>
      <CatalogNavigation />
    </div>
  );
}

export function DrugSearchSteps() {
  return (
    <div className="my-7 grid gap-5 text-sm text-gray-600 sm:grid-cols-3">
      <div><h2 className="font-semibold text-gray-900">1. 找到正確商品</h2><p className="mt-2">確認品牌、劑型與許可證。相近商品名可能有不同配方。</p></div>
      <div><h2 className="font-semibold text-gray-900">2. 確認每個成分</h2><p className="mt-2">配方中任何未對應的成分都會保留「待確認」，不推定可用。</p></div>
      <div><h2 className="font-semibold text-gray-900">3. 核對使用條件</h2><p className="mt-2">給藥途徑、使用時段、運動項目與併用藥物都可能影響判讀。</p></div>
    </div>
  );
}

export function OfficialDrugLookup() {
  return <a className="inline-flex items-center gap-1 text-emerald-800 underline" href="https://www.check-antidoping.org.tw/inquiry.php?category=2" target="_blank" rel="noopener noreferrer">到 TADA 官方系統核對<ExternalLink size={14} /></a>;
}

// Available before the app starts and while the lazy search module loads.
// The data-dependent form is rendered only by the interactive page.
export default function DrugSearchGuide() {
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
    <DrugSearchHeader />
    <DrugSearchSteps />
    <OfficialDrugLookup />
  </div>;
}
