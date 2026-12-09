import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "../../common/ui/Button";

import type { CouponPagination as Pagination } from "../../../types/coupon";

interface CouponPaginationProps {
  pagination: Pagination;

  disabled?: boolean;

  itemLabel?: string;

  onPageChange: (page: number) => void;
}

export default function CouponPagination({
  pagination,
  disabled = false,
  itemLabel = "coupons",
  onPageChange,
}: CouponPaginationProps) {
  const { page, limit, total, totalPages } = pagination;

  if (total === 0) {
    return null;
  }

  const start = (page - 1) * limit + 1;

  const end = Math.min(page * limit, total);

  return (
    <nav
      aria-label={`${itemLabel} pagination`}
      className="
        flex flex-wrap items-center
        justify-between gap-4 rounded-xl
        border border-slate-800
        bg-slate-900 p-4
      "
    >
      <p className="text-sm text-slate-400">
        Showing {start} - {end} of {total} {itemLabel}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Previous page"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={16} />
          </Button>

          <span className="text-sm text-slate-300">
            {page} / {totalPages}
          </span>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Next page"
            disabled={disabled || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      )}
    </nav>
  );
}
