import { Trash2, Star } from "lucide-react";

import { Button } from "../../common/ui/Button";

import type { AdminReview } from "../../../types/review";

interface DeleteReviewModalProps {
  review: AdminReview;

  processing: boolean;

  onClose: () => void;

  onConfirm: () => void;
}

export default function DeleteReviewModal({
  review,
  processing,
  onClose,
  onConfirm,
}: DeleteReviewModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-review-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-red-500/10 p-3 text-red-400">
            <Trash2 size={22} />
          </div>

          <h2 id="delete-review-title" className="text-lg font-semibold text-white">
            Remove review?
          </h2>
        </div>

        <p className="mt-4 text-sm leading-6 text-slate-300">
          Are you sure you want to permanently remove this review?
        </p>

        {/* Review preview */}
        <div className="mt-5 space-y-3 rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div>
            <p className="text-xs text-slate-400">Reviewer</p>

            <p className="mt-1 text-sm font-medium text-white">
              {review.reviewer.firstName} {review.reviewer.lastName}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Course</p>

            <p className="mt-1 wrap-break-word text-sm font-medium text-white">
              {review.course.title}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Star size={16} className="fill-amber-400 text-amber-400" />

            <span className="text-sm text-white">{review.rating}/5</span>
          </div>

          {review.comment && (
            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6 text-slate-300">
              {review.comment}
            </p>
          )}
        </div>

        {/* Warning */}
        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
          <p className="text-sm leading-6 text-red-400">
            This action cannot be undone. The course's average rating and review count will be
            recalculated automatically.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="secondary" disabled={processing} onClick={onClose}>
            Cancel
          </Button>

          <Button type="button" variant="danger" loading={processing} onClick={onConfirm}>
            Confirm Remove
          </Button>
        </div>
      </div>
    </div>
  );
}
