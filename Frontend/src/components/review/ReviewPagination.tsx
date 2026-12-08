import { ChevronLeft, ChevronRight } from "lucide-react";

import type { ReviewPagination as Pagination } from "../../types/review";

interface ReviewPaginationProps {
  pagination: Pagination;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export default function ReviewPagination({
  pagination,
  isLoading,
  onPageChange,
}: ReviewPaginationProps) {
  const { page, totalPages, total, limit } = pagination;

  if (totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <nav
      aria-label="Review pagination"
      className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"
    >
      <p className="text-sm text-slate-500">
        Showing {start}–{end} of {total} reviews
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={18} />
        </button>

        <span className="text-sm font-medium text-slate-700">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  );
}
