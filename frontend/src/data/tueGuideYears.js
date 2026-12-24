import {
  ISTUE_VERSION,
  applicationChecklist,
  applicationSteps,
  approvalCriteria,
  criteriaFootnote,
  lifecycleItems,
  retroactiveFairness,
  retroactiveGrounds,
  retroactiveIntro,
  retroactiveNote,
  timingRules,
} from "./tueGuide.js";

// 2027-01-01 起適用的 TUE 制度內容。只重寫 ISTUE 2027 有更動的部分，其餘沿用 tueGuide.js。
// 依據：WADA ISTUE（2027-01-01 生效版）第 4.1–4.4、5.2–5.6、6.1、6.10–6.11、7.1–7.6 條；
// World Anti-Doping Code 2027「In-Competition」定義（第 118 頁，與 2021 版相同）。
const replaceByTitle = (items, changes) => {
  const unknown = Object.keys(changes).filter((title) => !items.some((item) => item.title === title));
  if (unknown.length) throw new Error(`Unknown TUE guide items: ${unknown.join(", ")}`);
  return items.map((item) => ({ ...item, ...changes[item.title] }));
};

const GUIDE_2026 = {
  version: ISTUE_VERSION,
  approvalCriteria,
  criteriaFootnote,
  timingRules,
  applicationSteps,
  retroactiveIntro,
  retroactiveGrounds,
  retroactiveFairness,
  retroactiveNote,
  lifecycleItems,
  applicationChecklist,
};

const GUIDE_2027 = {
  ...GUIDE_2026,
  version: "ISTUE 2027",
  approvalCriteria: [
    {
      code: "4.2(a)",
      title: "有已診斷的醫療狀況",
      body: "運動員有一項已診斷、且有相關臨床證據支持的醫療狀況。",
      note: "醫療文件要足以讓委員在未見到病人的情況下，做出與主治醫師相同的診斷。",
    },
    {
      code: "4.2(b)",
      title: "是適應症治療，且沒有合理的替代",
      body: "該物質或方法是此病況的適應症治療，且沒有合理、允許的替代治療。",
      note: "可依實證指引、副作用、當地醫療常規與藥物可近性說明；不一定要先試用其他方法並失敗。",
    },
    {
      code: "4.2(c)",
      title: "不超過回復正常健康",
      body: "依蓋然性權衡，治療用途不會產生超出回復正常健康狀態的額外運動表現提升。",
      note: "正常健康狀態依個人判斷，指沒有該疾病時的狀態；例如睪固酮補到超過正常範圍就不符合。",
    },
    {
      code: "4.2(d)",
      title: "不是先前違規使用的後果",
      body: "使用的必要性並非（全部或部分）先前未經 TUE 使用當時禁用的物質或方法所造成。",
      note: "例：濫用外源性睪固酮導致自身分泌被抑制，再以此申請睪固酮 TUE，會被這條擋下。",
    },
  ],
  criteriaFootnote:
    "舉證責任在運動員，標準為蓋然性權衡（balance of probabilities）。2027 年版 ISTUE 仍把四項條件列在第 4.2 條，但重新編排：診斷與治療必要性拆成 (a)、(b)，不超過正常健康改為 (c)。追溯 TUE 改列第 4.3 條。引用舊文件的條號時請先確認版本。",
  timingRules: replaceByTitle(timingRules, {
    "僅賽內禁用物質（S6～S9）": {
      body: "ISTUE 2027 第 6.1 條要求儘速申請，條文未訂固定天數。請依 CTADA、國際總會或賽事主辦單位公告的時點與截止日期辦理，並預留至少 30 天。",
      note: "30 天是預留審查與補件的實務建議，不是 2027 年版條文。賽內期：運動員表定參賽前一日 23:59 起，至比賽與檢體採集流程結束為止；經 WADA 核准的運動項目可另有定義。",
    },
  }),
  retroactiveIntro: "ISTUE 2027 第 4.3 條列出五種可以事後申請的情形：",
  retroactiveGrounds: [
    { code: "4.3(a)", text: "需要緊急或急迫的醫療治療" },
    { code: "4.3(b)", text: "因時間、機會不足或特殊情況，無法在使用或持有前取得 TUE" },
    { code: "4.3(c)", text: "所屬國家運動禁藥管制組織因項目優先順序，不允許或不要求事先申請" },
    { code: "4.3(d)", text: "非國際級或國家級運動員被抽測，而其正因治療使用禁用物質或方法" },
    { code: "4.3(e)", text: "因治療於賽外使用「僅賽內禁用」的物質" },
  ],
  retroactiveFairness: {
    code: "4.4",
    text: "上述情形都不符合、但不核准追溯 TUE 會明顯不公平時，可例外核准。國際級與國家級運動員須先取得 WADA 同意；其他運動員可由管制組織直接核准，WADA 仍可事後審查並推翻。這是極少數的例外。",
  },
  lifecycleItems: replaceByTitle(lifecycleItems, {
    效期: {
      body: "每張 TUE 都有 TUEC 訂定的效期，原則上反映療程長度，最長不超過 10 年，到期自動失效。要繼續使用，應在到期前充分提早提出新申請，建議至少預留 30 天審查時間。",
    },
    跨組織效力: {
      body: "CTADA 核准的 TUE 在國家層級具全球效力。成為國際級運動員或參加國際賽時，已依規定登錄的 TUE 原則上由國際總會或賽事主辦單位自動承認，不必重新申請；經 WADA 核准例外的組織仍可要求送審，請先查該組織公告。被這類國際總會拒絕承認時，可於收到通知後 21 天內送 WADA 覆核。",
    },
  }),
  applicationChecklist: replaceByTitle(applicationChecklist, {
    把握申請時間: {
      body: "確診需要治療就儘速申請；僅賽內禁用物質依受理組織公告的時點辦理，並預留至少 30 天",
    },
  }),
};

const GUIDES = { 2026: GUIDE_2026, 2027: GUIDE_2027 };

export function tueGuideFor(year) {
  const guide = GUIDES[year];
  if (!guide) throw new Error(`No TUE guide for ${year}`);
  return guide;
}
