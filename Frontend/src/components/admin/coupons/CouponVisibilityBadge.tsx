import { Globe, Lock } from "lucide-react";

import type { CouponVisibility } from "../../../types/coupon";

interface CouponVisibilityBadgeProps {
  visibility: CouponVisibility;
}

export default function CouponVisibilityBadge({ visibility }: CouponVisibilityBadgeProps) {
  const isPublic = visibility === "public";

  const Icon = isPublic ? Globe : Lock;

  return (
    <span
      className={`
                inline-flex items-center gap-1.5
                whitespace-nowrap rounded-full
                border px-2.5 py-1
                text-xs font-medium
                ${
                  isPublic
                    ? "border-indigo-500/20 bg-indigo-500/10 text-indigo-400"
                    : "border-slate-700 bg-slate-800 text-slate-400"
                }
            `}
      title={isPublic ? "Discoverable by eligible learners" : "Manual coupon code entry required"}
    >
      <Icon size={12} aria-hidden="true" />

      {isPublic ? "Public" : "Private"}
    </span>
  );
}
