import {
  ExternalLink,
  Link2,
  Search,
  BookOpen,
  Users,
  Globe,
  MapPin,
  Info,
} from "lucide-react";

const resources = [
  {
    category: "藥物查詢",
    icon: Search,
    items: [
      {
        name: "TADA 藥物查詢系統",
        desc: "查詢藥物是否含禁用成分（24 小時服務）",
        url: "https://www.check-antidoping.org.tw/",
      },
      {
        name: "Global DRO 全球藥物查詢",
        desc: "查詢藥品在各運動的賽內外禁用狀態；只涵蓋美、加、英、瑞士、澳、紐、日 7 國購得的藥品，不含台灣，也不查營養補充品",
        url: "https://www.globaldro.com/",
      },
      {
        name: "WADA 禁用清單（官方各年度版本）",
        desc: "官方完整禁用物質與方法清單；每年 1 月 1 日換版，請確認適用年度",
        url: "https://www.wada-ama.org/en/prohibited-list",
      },
    ],
  },
  {
    category: "教育學習",
    icon: BookOpen,
    items: [
      {
        name: "CTADA 學習與測驗公告",
        desc: "台灣賽會報名與測驗要求，以官方最新公告為準",
        url: "https://www.antidoping.org.tw/news/測驗平台公告/",
      },
      {
        name: "WADA ADEL 學習平台",
        desc: "國際運動禁藥防制教育課程（多語言）",
        url: "https://adel.wada-ama.org/learn",
      },
      {
        name: "CTADA 官方網站",
        desc: "最新公告、禁用清單、藥檢資訊",
        url: "https://www.antidoping.org.tw/",
      },
    ],
  },
  {
    category: "社群資源",
    icon: Users,
    items: [
      {
        name: "CTADA Facebook",
        desc: "追蹤最新運動禁藥防制教育資訊",
        url: "https://www.facebook.com/CTADA.org.tw/",
      },
      {
        name: "CTADA Instagram",
        desc: "運動禁藥防制教育圖文",
        url: "https://www.instagram.com/ctada.org.tw/",
      },
      {
        name: "WADA Play True Day",
        desc: "每年 4/11 全球運動禁藥防制宣導日",
        url: "https://www.wada-ama.org/en/play-true-day",
      },
    ],
  },
  {
    category: "國際組織",
    icon: Globe,
    items: [
      {
        name: "WADA 世界運動禁藥管制組織",
        desc: "全球運動禁藥防制規範制定機構",
        url: "https://www.wada-ama.org/",
      },
      {
        name: "ITA 國際檢測機構",
        desc: "獨立藥檢執行機構",
        url: "https://ita.sport/",
      },
    ],
  },
];

function Resources() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-blue-100 rounded-xl">
          <Link2 className="h-6 w-6 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            實用連結
          </h1>
          <p className="text-gray-500 text-sm">運動禁藥相關資源一站式彙整</p>
        </div>
      </div>

      <div className="mb-8 flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4">
        <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-800 leading-relaxed">
          本站清單與查詢工具僅供教育參考，實際禁用狀態請以 WADA 官方清單與 TADA
          / Global DRO 即時查詢結果為準。
        </p>
      </div>

      <div className="space-y-8">
        {resources.map((group) => {
          const CategoryIcon = group.icon;
          return (
            <section key={group.category}>
              <div className="flex items-center gap-2 mb-3">
                <CategoryIcon className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {group.category}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {group.items.map((item) => (
                  <a
                    key={item.name}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-5 bg-white rounded-2xl border border-gray-100 hover:shadow-lg hover:border-emerald-200 transition-all duration-200 group"
                  >
                    <h3 className="font-bold text-gray-900 mb-1 group-hover:text-emerald-700 transition-colors flex items-center gap-1">
                      {item.name}
                      <ExternalLink className="h-3.5 w-3.5 opacity-30 group-hover:opacity-70 transition-opacity" />
                    </h3>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-10">
        <div className="flex items-center gap-2 mb-3">
          <MapPin className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-gray-900">台灣在地指南</h2>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <div>
            <h3 className="font-bold text-gray-900 mb-1">
              國家運動禁藥管制組織（NADO）
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              CTADA（中華運動禁藥防制基金會）是台灣唯一經 WADA
              承認的國家運動禁藥管制組織（NADO），負責藥檢、教育與 TUE
              審核等業務。
            </p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1">法源依據</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              依《國民體育法》第 24
              條授權訂定《運動禁藥管制辦法》，作為我國運動禁藥管制的法律基礎。
            </p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1">主管機關沿革</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              運動禁藥管制原屬教育部體育署業務；於 2025 年 9 月 9
              日「運動部」正式成立後，相關業務改隸運動部主政。
            </p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1">送件與查詢</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              藥物成分可透過 TADA
              藥物查詢系統（check-antidoping.org.tw）查詢；TUE（治療用途豁免）申請依選手層級向適用的運動禁藥管制組織提出，國家層級由
              CTADA 受理審核。
            </p>
          </div>
          <div className="flex items-start gap-2 pt-1 border-t border-gray-100">
            <Info className="h-4 w-4 text-gray-400 shrink-0 mt-1" />
            <p className="text-xs text-gray-500 leading-relaxed">
              本站清單與查詢工具僅供教育參考，實際禁用狀態請以 WADA 官方清單與
              TADA / Global DRO 即時查詢結果為準。
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Resources;
