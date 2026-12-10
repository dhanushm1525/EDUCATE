import { ChevronLeft, ChevronRight } from "lucide-react";

import type { FinancePagination as PaginationData } from "../../../types/finance";

interface FinancePaginationProps {
  pagination: PaginationData;

  onPageChange: (page: number) => void;

  disabled?: boolean;
}

export default function FinancePagination({
  pagination,
  onPageChange,
  disabled = false,
}: FinancePaginationProps) {
  const { page, limit, total, totalPages } = pagination;

  if (total === 0) {
    return null;
  }

  const start = (page - 1) * limit + 1;

  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-4 py-4">
      <p className="text-sm text-gray-500">
        {start <= end ? `Showing ${start}–${end} of ${total} records` : `${total} records`}
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"

          aria-label="Previous page"

          disabled={disabled || page <= 1}

          onClick={() => onPageChange(page - 1)}

          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="text-sm font-medium text-gray-700">
          {page} / {totalPages}
        </span>

        <button
          type="button"

          aria-label="Next page"

          disabled={disabled || page >= totalPages}

          onClick={() => onPageChange(page + 1)}

          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
