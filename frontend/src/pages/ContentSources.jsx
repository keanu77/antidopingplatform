import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Link from '../components/PageLink';
import { registry, assessEvidence, evidenceEdition, resolveRuleVersion } from '../../../shared/content-evidence.mjs';
import { changes2027, ruleYearFor } from '../../../shared/wada-rule-years.mjs';
import EvidenceLinks from '../components/EvidenceLinks';
import { useToday } from '../utils/useContentDate';
import { rulesDateFor } from '../../../shared/content-date.mjs';

const TRANSITION_SOURCES = ['list-2027', 'list-2027-changes', 'list-2027-notes', 'monitoring-2027', 'code-2027', 'ist-2027', 'istue-2027'];

function RegistryEntry({ id, entry, asOf, open }) {
  const current = resolveRuleVersion(id, asOf);
  const evidence = assessEvidence(id, current, asOf);
  const editions = [entry.ruleVersion, ...Object.keys(entry.editions ?? {})].map(version => evidenceEdition(id, version));
  return <details open={open || undefined} className="rounded-lg border border-gray-200 bg-white p-4">
    <summary className="cursor-pointer font-semibold">{entry.title} <span className="font-normal text-sm">（{registry.statusLabels[evidenceEdition(id, current).verificationStatus]}）</span></summary>
    <p className="mt-3 text-sm text-gray-600">識別碼：{id} · 目前採用：{registry.versions[current].label}</p>
    {!evidence.valid && <p className="mt-2 text-amber-800">{evidence.reason}</p>}
    <EvidenceLinks evidenceId={id} />
    <h3 className="font-semibold mt-3">各年度版本</h3>
    <ul className="mt-1 space-y-2 text-sm">{editions.map(edition => {
      const version = registry.versions[edition.ruleVersion];
      return <li key={edition.ruleVersion}><strong>{version.label}</strong>：有效期間 {version.effectiveFrom || '尚未確認'} 起，至 {version.effectiveUntil || '尚未確認'} 前；複核期限 {edition.nextReviewAt}；責任角色 {edition.ownerRole}。{edition.reviewScope}</li>;
    })}</ul>
    <h3 className="font-semibold mt-3">修訂紀錄</h3>
    <ul className="list-disc pl-5 text-sm">{editions.flatMap(edition => edition.history).map((item, index) => <li key={index}>{item.date}：{item.action}（{item.role}）</li>)}</ul>
  </details>;
}

export default function ContentSources() {
  const [params] = useSearchParams();
  const selectedId = params.get('id') || '';
  return <SourceRegistry key={selectedId} selectedId={selectedId} />;
}

function SourceRegistry({ selectedId }) {
  const [query, setQuery] = useState(selectedId);
  const today = useToday();
  const asOf = rulesDateFor(today);
  const currentYear = ruleYearFor(asOf);
  const entries = Object.entries(registry.entries).filter(([id,e]) => `${id} ${e.title}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="max-w-4xl mx-auto space-y-8">
    <header><h1 className="text-3xl font-bold">來源、規則版本與核對紀錄</h1><p className="mt-3 text-gray-700">完整盤點 50 項藥物、16 題正式測驗及 70 題舊題庫。來源核對與臨床簽核是不同程序；尚無逐項具名專業簽核紀錄。</p><Link to="/editorial-policy" className="inline-block mt-3 text-primary-700 underline">編輯政策與內容更正</Link></header>
    <section id="rule-transition" className="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-3">
      <h2 className="text-xl font-bold">2026／2027 規則交接</h2>
      <p>本站自 2026-12-25 起預設以 2027 年規則顯示與判讀。2027 清單與 2027 Code 於 2027-01-01 正式生效；2026-12-31 以前的比賽與用藥仍適用 2026 清單與 2021 Code，請在禁用清單頁切換 2026 年版，或在藥品查詢改選實際使用日期。</p>
      <p>今天是 {today}，本站套用：{currentYear ? `${currentYear} 年規則` : '無已核對的年度規則，停止確定判定'}。</p>
      <h3 className="font-semibold">2027 清單與 2026 清單的差異</h3>
      <ul className="list-disc pl-5 space-y-1 text-sm">{changes2027.changes.map(change => <li key={`${change.section}-${change.page}`}><strong>{change.section}</strong>（第 {change.page} 頁）：{change.summary}</li>)}</ul>
      <p className="text-sm">{changes2027.carryForward.basis}</p>
      <p className="text-sm">平台內容有效期與複核期限統一以臺灣時間（Asia/Taipei，UTC+08:00）為準，於日期邊界重新檢查。這是內容版本的有效期限，不是個別賽會的賽內／賽外時段判定。過期、缺證據或逾複核日會停止確定判定。</p>
      <ul className="space-y-1">{TRANSITION_SOURCES.map(id => <li key={id}><a className="text-primary-700 underline" href={registry.sources[id].url} target="_blank" rel="noopener noreferrer">{registry.sources[id].title}</a><span className="text-sm text-gray-700">（{registry.sources[id].publisher}）</span></li>)}</ul>
      <p className="text-sm">2027 版核對日期：{changes2027.checkedAt}；負責角色：規則內容維護編輯；下次複核：{registry.versions['wada-2027'].nextReviewAt}。這是來源核對，不是專業臨床簽核；糖皮質激素清除期仍依 WADA 2025-09 指引，2027 年版更新（待確認）。</p>
    </section>
    <section className="space-y-3"><h2 className="text-xl font-bold">逐項來源登錄</h2><p className="text-gray-700">44 項藥物已核對所列規則來源；6 項尚缺個別許可證據，工具顯示資料不足，不代表禁用。舊題庫僅第 1 題已核對，另外 69 題暫停答案評分。</p>
      <label className="block font-medium" htmlFor="source-search">搜尋藥物、題目或來源識別碼</label><input id="source-search" value={query} onChange={e=>setQuery(e.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" placeholder="例如 salbutamol、sc4、legacy-quiz" />
      <p role="status" className="text-sm text-gray-600">找到 {entries.length} 項</p>
      {entries.map(([id, entry]) => <RegistryEntry key={id} id={id} entry={entry} asOf={asOf} open={selectedId === id} />)}
      {!entries.length && <p>沒有符合的登錄；查無資料不代表允許。</p>}
    </section>
    <Link to="/case-learning" className="text-primary-700 underline">查看 30 案教學與案例證據待辦</Link>
  </div>;
}
