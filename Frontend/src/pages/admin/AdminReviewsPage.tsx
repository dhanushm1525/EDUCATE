import { useState } from "react";

import { Star, RefreshCw, MessageSquare, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "../../components/common/ui/Button";

import AdminReviewTable from "../../components/admin/reviews/AdminReviewTable";

import DeleteReviewModal from "../../components/admin/reviews/DeleteReviewModal";

import { useAdminReviews } from "../../hooks/useAdminReviews";

import type { AdminReview } from "../../types/review";

export default function AdminReviewsPage() {
  const {
    reviews,
    pagination,
    isLoading,
    errorMessage,
    deletingReviewId,
    refresh,
    changePage,
    deleteReview,
  } = useAdminReviews();

  const [selectedReview, setSelectedReview] = useState<AdminReview | null>(null);

  const isProcessing = Boolean(deletingReviewId);

  const handleCloseModal = (): void => {
    if (isProcessing) return;

    setSelectedReview(null);
  };

  const handleDelete = async (): Promise<void> => {
    if (!selectedReview || isProcessing) return;

    const deleted = await deleteReview(selectedReview.reviewId);

    if (deleted) {
      setSelectedReview(null);
    }
  };

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;

  const end = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <>
      <div className="space-y-6 text-white">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Star size={28} className="text-indigo-400" />

              <h1 className="text-2xl font-semibold">Review Management</h1>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              Monitor and moderate learner reviews across EDUCATE.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            loading={isLoading}
            disabled={isProcessing}
            onClick={refresh}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Total reviews</p>

              <MessageSquare size={20} className="text-indigo-400" />
            </div>

            <p className="mt-2 text-3xl font-semibold">{pagination.total}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Reviews on this page</p>

              <Star size={20} className="text-amber-400" />
            </div>

            <p className="mt-2 text-3xl font-semibold">{reviews.length}</p>
          </div>
        </div>

        {/* Loading / Error / Table */}
        {isLoading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
            Loading reviews...
          </div>
        ) : errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/5 p-8 text-center"
          >
            <p className="text-sm text-red-400">{errorMessage}</p>

            <Button type="button" variant="secondary" className="mt-4" onClick={refresh}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <AdminReviewTable
              reviews={reviews}
              deletingReviewId={deletingReviewId}
              onDelete={setSelectedReview}
            />

            {/* Pagination */}
            {pagination.total > 0 && (
              <nav
                aria-label="Admin review pagination"
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <p className="text-sm text-slate-400">
                  Showing {start} - {end} of {pagination.total} reviews
                </p>

                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    aria-label="Previous page"
                    disabled={pagination.page <= 1 || isLoading || isProcessing}
                    onClick={() => changePage(pagination.page - 1)}
                  >
                    <ChevronLeft size={16} />
                  </Button>

                  <span className="text-sm text-slate-300">
                    {pagination.page} / {pagination.totalPages}
                  </span>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    aria-label="Next page"
                    disabled={pagination.page >= pagination.totalPages || isLoading || isProcessing}
                    onClick={() => changePage(pagination.page + 1)}
                  >
                    <ChevronRight size={16} />
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>

      {/* Delete confirmation */}
      {selectedReview && (
        <DeleteReviewModal
          review={selectedReview}
          processing={isProcessing}
          onClose={handleCloseModal}
          onConfirm={() => void handleDelete()}
        />
      )}
    </>
  );
}
