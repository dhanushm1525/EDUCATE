import type { ReactNode } from "react";
import { Info } from "lucide-react";

interface WrittenAssignmentFormSectionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function WrittenAssignmentFormSection({
  title,
  description,
  icon,
  children,
  className = "",
}: WrittenAssignmentFormSectionProps) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-sm ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5 sm:px-7">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          {icon ?? <Info size={20} />}
        </div>

        <div>
          <h3 className="font-bold text-white">{title}</h3>

          {description && <p className="mt-1 text-xs text-slate-400 sm:text-sm">{description}</p>}
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-7">{children}</div>
    </section>
  );
}
