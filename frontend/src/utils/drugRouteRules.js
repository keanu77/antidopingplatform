// Route conditions shared by ingredient groups. Wording follows the WADA list; a
// missing route stays undecided instead of borrowing another route's answer.
export const steroidRoutes = {
  oral: { status: "needs-tue", note: "糖皮質激素經口服或口腔黏膜使用，賽內禁用。" },
  injection: { status: "needs-tue", note: "糖皮質激素經任何注射途徑使用，賽內禁用。" },
  rectal: { status: "needs-tue", note: "糖皮質激素經直腸使用，賽內禁用。" },
  inhaled: { status: "conditions-required", note: "僅於核准劑量與治療適應症內可適用吸入例外；本工具未核對個別製劑、劑量與適應症，須由醫師或藥師確認。" },
  topical: { status: "conditions-required", note: "限皮膚、鼻、眼、耳等清單所列局部途徑，以及核准劑量與治療適應症；本工具未核對個別製劑、劑量與適應症。口腔黏膜不屬此例外。" },
};
export const imidazolineRoutes = {
  oral: { status: "needs-tue", note: "S6 興奮劑賽內禁用；口服不屬局部途徑例外。" },
  injection: { status: "needs-tue", note: "S6 興奮劑賽內禁用；注射不屬局部途徑例外。" },
  rectal: { status: "needs-tue", note: "S6 興奮劑賽內禁用；直腸不屬局部途徑例外。" },
  inhaled: { status: "needs-tue", note: "肺部吸入不屬 S6 所列皮膚、鼻、眼、耳例外。" },
  topical: { status: "permitted", note: "僅限皮膚、鼻、眼、耳使用；口腔黏膜不屬例外。" },
  ophthalmic: { status: "permitted", note: "眼部局部使用屬 S6 咪唑啉衍生物例外。" },
};
export const ophthalmicCarbonicRoutes = {
  ...Object.fromEntries(["oral", "injection", "rectal", "inhaled", "dermal"].map((route) => [route, { status: "needs-tue", note: "碳酸酐酶抑制劑的 S5 例外僅限眼部局部使用。" }])),
  topical: { status: "conditions-required", note: "請確認是否為眼部局部使用；皮膚、鼻、耳不適用此例外。" },
  ophthalmic: { status: "permitted", note: "眼部局部使用屬 S5 例外，也不觸發 S5 閾值物質併用限制。" },
};
export const plasmaExpanderRoutes = {
  intravenous: { status: "needs-tue", note: "此血漿增容劑經靜脈使用，賽內、賽外均屬 S5 禁用；M2 的醫院治療等例外不會解除物質本身的 S5 限制。" },
  injection: { status: "conditions-required", note: "請確認注射是否經靜脈；尚未確認時不能套用非靜脈途徑的判定。" },
  ...Object.fromEntries(["oral", "rectal", "inhaled", "topical", "ophthalmic", "non-intravenous-injection"].map((route) => [route, {
    status: "permitted", note: "已選非靜脈途徑，不適用此項 S5 靜脈血漿增容劑限制；這不是用藥途徑建議，仍須核對實際用法與其他成分。",
  }])),
};
export const epinephrineRoutes = {
  ...Object.fromEntries(["oral", "rectal", "inhaled", "injection", "intravenous", "non-intravenous-injection"].map((route) => [route, {
    status: "needs-tue", note: "腎上腺素用於全身給藥，賽內屬 S6 禁用；局部給藥或與局部麻醉藥共同使用的例外須另行確認。",
  }])),
  topical: { status: "permitted", note: "腎上腺素局部給藥（例如鼻用）屬 S6 例外；此處不包含肺部吸入或全身給藥。" },
  ophthalmic: { status: "permitted", note: "腎上腺素眼部局部使用屬 S6 例外。" },
};
export const noradrenalineRoutes = {
  ...Object.fromEntries(["oral", "rectal", "inhaled", "injection"].map((route) => [route, {
    status: "needs-tue", note: "Noradrenaline／norepinephrine 的全身給藥在賽內屬 S6 禁用；靜脈輸注還須另核對 M2 方法限制。",
  }])),
  topical: { status: "conditions-required", note: "此具名來源的局部用法附註仍須專業查核；不可直接套用 adrenaline／epinephrine 的例外。" },
  ophthalmic: { status: "conditions-required", note: "Noradrenaline 的眼部用法仍須專業查核；不能借用另一成分 adrenaline 的例外。" },
};
