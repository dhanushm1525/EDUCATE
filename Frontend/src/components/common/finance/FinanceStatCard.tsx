import type { LucideIcon } from "lucide-react";

interface FinanceStatCardProps {
  label: string;

  value: string | number;

  icon: LucideIcon;

  description?: string;

  variant?: "blue" | "green" | "amber" | "slate";
}

const variantClasses = {
  blue: "bg-blue-50 text-blue-600",

  green: "bg-emerald-50 text-emerald-600",

  amber: "bg-amber-50 text-amber-600",

  slate: "bg-slate-100 text-slate-600",
};

export default function FinanceStatCard({
  label,
  value,
  icon: Icon,
  description,
  variant = "blue",
}: FinanceStatCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">{label}</p>

          <p className="mt-2 break-words text-2xl font-bold text-gray-900">{value}</p>
        </div>

        <div className={`shrink-0 rounded-lg p-3 ${variantClasses[variant]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {description && <p className="mt-3 text-xs text-gray-500">{description}</p>}
    </div>
  );
}
