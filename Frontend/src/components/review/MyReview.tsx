import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import StarRating from "./StarRating";
import ReviewForm from "./ReviewForm";

import type { ReviewRecord, UpdateReviewInput } from "../../types/review";

interface MyReviewProps {
  review: ReviewRecord;
  isSubmitting: boolean;
  errorMessage: string | null;
  onUpdate: (input: UpdateReviewInput) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

export default function MyReview({
  review,
  isSubmitting,
  errorMessage,
  onUpdate,
  onDelete,
}: MyReviewProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isEditing) {
    return (
      <ReviewForm
        initialReview={review}
        isSubmitting={isSubmitting}
        errorMessage={errorMessage}
        onCancel={() => setIsEditing(false)}
        onSubmit={async (input) => {
          const success = await onUpdate(input);

          if (success) {
            setIsEditing(false);
          }

          return success;
        }}
      />
    );
  }

  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-900">Your review</h3>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              setConfirmDelete(false);
              setIsEditing(true);
            }}
            className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
            aria-label="Edit review"
            title="Edit review"
          >
            <Pencil size={17} />
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setConfirmDelete(true)}
            className="rounded-lg p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
            aria-label="Delete review"
            title="Delete review"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="mt-2">
        <StarRating rating={review.rating} />
      </div>

      {review.comment && (
        <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-slate-700">
          {review.comment}
        </p>
      )}

      <p className="mt-3 text-xs text-slate-500">
        Reviewed on{" "}
        {new Date(review.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>

      {confirmDelete && (
        <div className="mt-4 rounded-lg border border-red-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-800">
            Are you sure you want to delete your review?
          </p>

          <p className="mt-1 text-xs text-slate-500">This action cannot be undone.</p>

          <div className="mt-3 flex gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                const success = await onDelete();

                if (success) {
                  setConfirmDelete(false);
                }
              }}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSubmitting ? "Deleting..." : "Delete review"}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
