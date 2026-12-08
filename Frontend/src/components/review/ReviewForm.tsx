import { useState, type FormEvent } from "react";

import StarRating from "./StarRating";

import type { CreateReviewInput, ReviewRecord } from "../../types/review";

interface ReviewFormProps {
  initialReview?: ReviewRecord;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onSubmit: (input: CreateReviewInput) => Promise<boolean>;
  onCancel?: () => void;
}

const MAX_COMMENT_LENGTH = 1000;

export default function ReviewForm({
  initialReview,
  isSubmitting,
  errorMessage,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialReview?.rating ?? 0);

  const [comment, setComment] = useState(initialReview?.comment ?? "");

  const [validationError, setValidationError] = useState<string | null>(null);

  const isEditing = Boolean(initialReview);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (isSubmitting) return;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setValidationError("Please select a rating.");
      return;
    }

    if (comment.trim().length > MAX_COMMENT_LENGTH) {
      setValidationError("Review cannot exceed 1000 characters.");
      return;
    }

    setValidationError(null);

    const success = await onSubmit({
      rating,
      comment: comment.trim(),
    });

    if (success && !isEditing) {
      setRating(0);
      setComment("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5"
    >
      <div>
        <h3 className="font-semibold text-slate-900">
          {isEditing ? "Edit your review" : "Write a review"}
        </h3>

        <p className="mt-1 text-sm text-slate-500">Share your learning experience.</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Your rating</p>

        <StarRating
          rating={rating}
          onChange={(value) => {
            setRating(value);
            setValidationError(null);
          }}
          size={28}
          disabled={isSubmitting}
        />

        {rating > 0 && <span className="ml-3 text-sm text-slate-600">{rating} out of 5</span>}
      </div>

      <div>
        <label htmlFor="review-comment" className="mb-2 block text-sm font-medium text-slate-700">
          Your review (optional)
        </label>

        <textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={isSubmitting}
          rows={4}
          placeholder="What did you like about this course?"
          className="
                        w-full resize-y rounded-xl
                        border border-slate-300 bg-white
                        p-3 text-sm text-slate-700
                        outline-none focus:border-indigo-500
                        focus:ring-2 focus:ring-indigo-100
                        disabled:opacity-60
                    "
        />

        <p className="mt-1 text-right text-xs text-slate-500">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </p>
      </div>

      {(validationError || errorMessage) && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {validationError || errorMessage}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSubmitting || rating === 0}
          className="
                        rounded-lg bg-indigo-600 px-5 py-2.5
                        text-sm font-semibold text-white
                        hover:bg-indigo-700
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
        >
          {isSubmitting ? "Saving..." : isEditing ? "Update review" : "Submit review"}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="
                            rounded-lg border border-slate-300
                            bg-white px-5 py-2.5
                            text-sm font-medium text-slate-700
                            hover:bg-slate-100
                        "
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
