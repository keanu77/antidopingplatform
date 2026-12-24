import { Award, Sparkles } from "lucide-react";

function ValueCard({ value, valueEn, isNew }) {
  return (
    <div className="bg-white rounded-lg shadow p-4 border-l-4 border-primary-200">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center">
          <Award className="h-4 w-4 mr-2 text-primary-600 flex-shrink-0" />
          <span className="font-semibold text-gray-900">{value}</span>
        </div>
        {isNew && (
          <span className="px-2 py-0.5 bg-amber-400 text-amber-900 text-xs font-semibold rounded-full flex-shrink-0">
            2021 新增
          </span>
        )}
      </div>
      <p className="text-xs text-gray-400">{valueEn}</p>
    </div>
  );
}

function Heading({ children }) {
  return (
    <div className="flex items-center mb-4">
      <Sparkles className="h-6 w-6 mr-2 text-primary-600" />
      <h2 className="text-2xl font-bold text-gray-900">{children}</h2>
    </div>
  );
}

const GRID = "grid grid-cols-2 md:grid-cols-3 gap-4";

// 2021 年版為單一清單；2027 年版改成三組價值（edition），由呼叫端依適用年度傳入。
export default function SpiritOfSport({ values, edition }) {
  if (edition) {
    return (
      <section>
        <Heading>運動精神的價值</Heading>
        <p className="text-gray-600 mb-6">
          運動禁藥防制的核心是守護「運動精神」（The Spirit of Sport）。2027
          年版規範把原本的十二項價值改寫為三組。
        </p>
        <div className="space-y-6">
          {edition.groups.map((group) => (
            <div key={group.title}>
              <h3 className="font-semibold text-gray-900 mb-3">{group.title}</h3>
              <div className={GRID}>
                {group.values.map((item) => (
                  <ValueCard key={item.valueEn} value={item.value} valueEn={item.valueEn} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section>
      <Heading>運動精神的十二項價值</Heading>
      <p className="text-gray-600 mb-6">
        運動禁藥防制的核心是守護「運動精神」（The Spirit of Sport）。2021
        年版規範新增「運動員權利」，共十二項價值。
      </p>
      <div className={GRID}>
        {values.map((item) => (
          <ValueCard key={item.valueEn} value={item.value} valueEn={item.valueEn} isNew={item.isNew2021} />
        ))}
      </div>
    </section>
  );
}
