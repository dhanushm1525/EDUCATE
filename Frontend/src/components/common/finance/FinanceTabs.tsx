interface FinanceTab<T extends string> {
  label: string;

  value: T;
}

interface FinanceTabsProps<T extends string> {
  tabs: FinanceTab<T>[];

  activeTab: T;

  onTabChange: (tab: T) => void;
}

export default function FinanceTabs<T extends string>({
  tabs,
  activeTab,
  onTabChange,
}: FinanceTabsProps<T>) {
  return (
    <nav aria-label="Finance sections" className="overflow-x-auto border-b border-gray-200">
      <div className="flex min-w-max items-center gap-6">
        {tabs.map((tab) => (
          <button
            key={tab.value}

            type="button"

            aria-current={activeTab === tab.value ? "page" : undefined}

            onClick={() => onTabChange(tab.value)}

            className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
              activeTab === tab.value
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
