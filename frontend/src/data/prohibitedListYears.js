import { listLabelGuide, prohibitedList } from "./prohibitedList.js";

// 各年度清單以 2026 版為基準，只寫有異動的分類；未列出的分類已逐頁對照 2027 修訂追蹤版，內容相同。
// 來源與異動清單：backend/data/wada-2027-changes.json。
const LIST_CHANGES_2027 = {
  s0: {
    description:
      "未列於其他禁用分類，且未經任何政府衛生機關核准用於人體治療的藥理性物質；2027 年例示增列胜肽（peptides）。許多未經核准的胜肽屬本分類，或屬 S2、S4，未逐一列名不代表允許。",
    keySubstances: ["BPC-157", "2,4-dinitrophenol (DNP)", "Troponin activators", "未核准的胜肽（2027 明列）"],
  },
  s4: {
    description: "芳香環轉化酶抑制劑、抗雌激素物質（含 SERM 與 2027 年明列的 SERD）、代謝調節劑等",
    keySubstances: [
      "Tamoxifen",
      "Clomifene",
      "Imlunestrant（2027 明列）",
      "Letrozole",
      "Anastrozole",
      "Seladelpar（2027 明列）",
      "SLU-PP-332、SLU-PP-915（2027 明列）",
      "Insulin",
    ],
  },
  s5: {
    keySubstances: [
      "Furosemide（呋塞米）",
      "Hydrochlorothiazide",
      "Canrenone",
      "Eplerenone（2027 明列）",
      "Finerenone（2027 明列）",
      "Probenecid",
      "Desmopressin",
    ],
  },
  s8: {
    description:
      "僅賽內禁用。四氫大麻酚（THC），以及能模擬 Δ9-THC 作用的半合成與合成大麻素。大麻二酚（CBD）不禁用，但從大麻植物萃取的 CBD 產品可能含 THC，仍有驗出風險。",
    keySubstances: [
      "Δ9-THC（大麻、hashish；濫用物質）",
      "Δ8-THC、Δ10-THC",
      "HHC（六氫大麻酚）",
      "合成大麻素（如 AB-FUBINACA、5F-ADB）",
    ],
  },
  s9: {
    description:
      "賽內口服、直腸及所有注射途徑（含關節內、肌腱周圍、肌肉、靜脈）禁用；吸入、鼻、眼、耳、皮膚、肛周與陰道（2027 年增列）等途徑，依製造商核准的劑量與適應症使用時允許。賽外使用不禁，但賽內檢體仍可能有殘留，必要時須申請回溯 TUE。清除期從最後一劑算至賽內期間開始：例如口服 prednisolone 至少 3 天、肌注 triamcinolone acetonide 至少 60 天；緩釋製劑可能更久，並非保證不會驗出。",
  },
};

const LABEL_CHANGES_2027 = {
  specified: {
    body: "標籤只影響「罰多重」，兩者都是禁用。首次違規的標準禁賽：非特定物質 4 年，能證明物質來源且非故意時為 2 年；不能證明非故意，但能證明來源且與運動表現無關時為 3 年。特定物質 2 年，運動禁藥管制組織證明故意時為 4 年，運動員能證明與運動表現無關時為 3 年。無過失或無重大過失等減免仍須符合各條要件。",
    source: "WADA Code 2027 第 10.2.1、10.2.2 條",
  },
  abuse: {
    body: "古柯鹼、海洛因（diamorphine）、MDMA 與 THC。若能證明於賽外使用且與運動表現無關，首次禁賽 2 個月，不以完成戒治計畫為條件；再次違規 4 個月，參加核准的戒治計畫可減為 2 個月。賽內使用但能證明與運動表現無關時，為 6 個月至 2 年。都無法證明時依一般規定處分。",
    source: "WADA Code 2027 第 10.2.3 條",
  },
  monitoring: {
    body: "監控計畫的物質不在禁用清單上，使用不算違規；WADA 蒐集使用型態，作為日後是否列禁的依據。tramadol 就是先經監控，2024 年起列入 S7 賽內禁用。2027 年例：dihydrocodeine、tapentadol（賽內），以及 semaglutide、tirzepatide（賽內外）。codeine、hydrocodone 自 2027 年起移出監控，仍未列入禁用清單。",
    source: "WADA 2027 監控計畫",
  },
};

const patch = (items, changes) => {
  const unknown = Object.keys(changes).filter((id) => !items.some((item) => item.id === id));
  if (unknown.length) throw new Error(`Unknown prohibited-list ids: ${unknown.join(", ")}`);
  return items.map((item) => ({ ...item, ...changes[item.id] }));
};

const EDITIONS = {
  2026: { list: prohibitedList, labels: listLabelGuide },
  2027: { list: patch(prohibitedList, LIST_CHANGES_2027), labels: patch(listLabelGuide, LABEL_CHANGES_2027) },
};

function editionFor(year) {
  const edition = EDITIONS[year];
  if (!edition) throw new Error(`No prohibited list for ${year}`);
  return edition;
}

export const prohibitedListFor = (year) => editionFor(year).list;
export const listLabelGuideFor = (year) => editionFor(year).labels;
