import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ArrowRight, RotateCcw } from "lucide-react";
import DrugProductDetail from "../components/DrugProductDetail.jsx";
import { DrugSearchHeader, DrugSearchSteps, OfficialDrugLookup } from "../components/DrugSearchGuide.jsx";
import { createDrugSearchClient } from "../services/drugSearch.js";
import { DRUG_RULE_YEARS, matchDrugIngredient } from "../utils/drugAssessment.js";

function MatchSummary({ product }) {
  const matches = product.ingredientNames.map((name) => matchDrugIngredient(name));
  const codes = [...new Set(matches.map((m) => m?.rule.wadaCode).filter((code) => code && code !== "none"))];
  const unknown = matches.filter((m) => !m).length;
  return <p className="mt-3 flex flex-wrap gap-2 text-xs">
    {codes.map((code) => <span key={code} className="rounded bg-amber-50 px-2 py-1 font-medium text-amber-900">{code} · 須核對條件</span>)}
    <span className="rounded bg-gray-100 px-2 py-1 text-gray-600">{!matches.length ? "來源缺少成分" : unknown ? `${unknown} 個成分名稱待確認` : "已對應列名成分，請查看判讀"}</span>
  </p>;
}

export default function DrugSearch() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get("id") || "";
  const [query, setQuery] = useState(params.get("q") || "");
  const [status, setStatus] = useState("all");
  const [manifest, setManifest] = useState(null);
  const [results, setResults] = useState(null);
  const [submitted, setSubmitted] = useState("");
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const client = useRef(null);
  const generation = useRef(0);
  const headingRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    let searchClient;
    async function initialize() {
      try {
        searchClient = createDrugSearchClient();
        client.current = searchClient;
        const data = await searchClient.request("init");
        if (active) setManifest(data);
      } catch (e) {
        if (active) setError(searchClient ? e.message : "查詢程式無法載入，請重新載入頁面。");
      }
    }
    initialize();
    return () => { active = false; client.current = null; searchClient?.close(); };
  }, [attempt]);

  useEffect(() => {
    if (!selectedId || !manifest || !client.current) return;
    let active = true;
    setDetailLoading(true);
    setProduct(null);
    client.current.request("detail", selectedId).then((data) => {
      if (active) { setProduct(data); setError(""); }
    }).catch((e) => { if (active) setError(e.message); }).finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [selectedId, manifest]);

  useEffect(() => {
    if (product && selectedId) {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [product, selectedId]);

  async function search(page = 1, value = query) {
    if (!client.current || !manifest) return;
    const activeClient = client.current;
    const requestId = ++generation.current;
    setError(""); setBusy(true);
    setParams({ q: value }, { replace: true });
    setProduct(null);
    try {
      const data = await client.current.request("search", { query: value, status, page, limit: 20 });
      if (client.current === activeClient && requestId === generation.current) { setResults(data); setSubmitted(value); }
    } catch (e) {
      if (client.current === activeClient && requestId === generation.current) { setError(e.message); setResults(null); }
    } finally { if (client.current === activeClient && requestId === generation.current) setBusy(false); }
  }
  function clear() {
    generation.current++; setQuery(""); setStatus("all"); setSubmitted(""); setResults(null); setProduct(null); setError(""); setBusy(false);
    setParams({}, { replace: true }); inputRef.current?.focus();
  }
  function closeDetail() { setParams(submitted ? { q: submitted } : {}, { replace: true }); setProduct(null); inputRef.current?.focus(); }

  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
    <DrugSearchHeader />

    <form onSubmit={(e) => { e.preventDefault(); search(); }} className="mb-6 rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
      <label htmlFor="drug-query" className="block text-sm font-semibold text-gray-900">商品名、成分或許可證字號</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input id="drug-query" ref={inputRef} type="search" autoComplete="off" minLength={2} maxLength={100} required value={query} onChange={(e) => setQuery(e.target.value)} placeholder="例如：普拿疼、tramadol、衛署藥製字第036167號" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200" />
        <button type="submit" disabled={!manifest || busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-7 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-50"><Search size={18} />{busy ? "查詢中" : "查詢"}</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="drug-status" className="text-sm text-gray-600">許可證範圍</label>
        <select id="drug-status" value={status} disabled={busy} onChange={(e) => { setStatus(e.target.value); setResults(null); }} className="max-w-full rounded-lg border border-gray-300 bg-white p-2 text-sm disabled:opacity-50"><option value="all">全部（含已註銷／已廢止）</option><option value="uncancelled">來源未標示註銷</option><option value="current">未註銷且來源有效日期未過</option></select>
        <button type="button" onClick={clear} className="ml-auto inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"><RotateCcw size={14} />清除條件</button>
      </div>
      <p className="mt-4 text-xs text-gray-500">搜尋在你的瀏覽器中執行。首次使用會下載資料索引；不會將輸入的關鍵字送往 TADA。</p>
    </form>

    {!manifest && !error && <p role="status" className="my-6 text-sm text-gray-600">正在載入並驗證 TFDA 查詢索引，首次下載需要稍候……</p>}
    {error && <div role="alert" className="my-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}{!manifest && <button type="button" className="ml-4 underline" onClick={() => { setError(""); setAttempt((n) => n + 1); }}>重新載入資料</button>}</div>}

    {detailLoading && selectedId && <p role="status" className="py-6 text-sm text-gray-600">正在讀取藥品詳細資料……</p>}
    {selectedId && product?.id === selectedId && <DrugProductDetail key={product.id} product={product} manifest={manifest} onClose={closeDetail} headingRef={headingRef} />}

    {!selectedId && results && <section aria-label="藥品搜尋結果" aria-busy={busy}>
      <p role="status" className="mb-4 text-sm text-gray-700">「{submitted}」找到 <strong>{results.total.toLocaleString()}</strong> 筆許可證</p>
      {results.total === 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950"><p className="font-semibold">沒有找到符合的藥品</p><p className="mt-2 text-sm">請嘗試成分英文名、完整商品名或許可證字號。查無資料不代表不含禁用物質，請向藥師或 TADA 核對。</p></div>}
      <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
        {results.results.map((row) => <article key={row.id} className="p-5 sm:p-6">
          <div className="mb-2 flex flex-wrap gap-2 text-xs text-gray-500"><span>{row.license}</span><span>· {row.dosageForm || "劑型未提供"}</span>{row.cancellation && <span className="rounded bg-gray-100 px-2 text-gray-700">{row.cancellation}</span>}</div>
          <button type="button" className="flex w-full items-start justify-between gap-3 text-left text-lg font-bold text-emerald-900 hover:underline" onClick={() => setParams({ q: submitted, id: row.id })}><span className="break-words">{row.nameZh || row.nameEn}</span><ArrowRight size={20} className="mt-1 shrink-0" aria-hidden="true" /></button>
          <p className="mt-1 break-words text-sm text-gray-500">{row.nameEn}</p>
          <p className="mt-3 line-clamp-2 break-words text-sm text-gray-700"><span className="text-gray-500">成分：</span>{row.ingredientNames.join("；") || "來源未提供"}</p>
          <MatchSummary product={row} />
        </article>)}
      </div>
      {results.totalPages > 1 && <nav aria-label="查詢結果分頁" className="mt-5 flex items-center justify-between text-sm">
        <button type="button" disabled={busy || results.currentPage <= 1} onClick={() => search(results.currentPage - 1, submitted)} className="rounded-lg border border-gray-300 bg-white px-4 py-2 disabled:opacity-40">上一頁</button>
        <span>第 {results.currentPage} / {results.totalPages} 頁</span>
        <button type="button" disabled={busy || results.currentPage >= results.totalPages} onClick={() => search(results.currentPage + 1, submitted)} className="rounded-lg border border-gray-300 bg-white px-4 py-2 disabled:opacity-40">下一頁</button>
      </nav>}
    </section>}

    {(!manifest || (!results && !selectedId)) && <DrugSearchSteps />}
    {!manifest && <OfficialDrugLookup />}

    {manifest && <details className="mt-8 border-t border-gray-200 pt-5 text-sm text-gray-600"><summary className="cursor-pointer font-medium text-gray-800">資料來源、更新與涵蓋範圍</summary><div className="mt-3 space-y-3 leading-relaxed">
      <p>{manifest.attribution} <a className="text-emerald-800 underline" href={manifest.licenseUrl} target="_blank" rel="noopener noreferrer">授權條款</a></p>
      <p>資料為下載時的快照，不代表即時藥證狀態；請至原始來源核對最新資料。</p>
      <p>部分來源缺少成分，規則尚未涵蓋所有同類藥理作用物質；尚無逐商品的專業核准。</p>
      <p>判讀依使用日期選擇當年度規則：{DRUG_RULE_YEARS.map((rule) => `WADA ${rule.year}（${rule.effectiveFrom} 至 ${rule.effectiveThrough}，核對日期 ${rule.checkedAt}）`).join("；")}。產品許可證與禁用判讀屬不同資料層。</p>
      <OfficialDrugLookup />
    </div></details>}
  </div>;
}
