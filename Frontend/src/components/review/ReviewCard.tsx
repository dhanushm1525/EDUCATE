import type { CourseReview } from "../../types/review";

import StarRating from "./StarRating";

interface ReviewCardProps {
  review: CourseReview;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const fullName =
    [review.reviewer.firstName, review.reviewer.lastName].filter(Boolean).join(" ") ||
    "Unknown User";

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  const formattedDate = new Date(review.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const isEdited = review.createdAt !== review.updatedAt;

  return (
    <article className="border-b border-slate-100 py-5 last:border-b-0">
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="
                        flex h-11 w-11 shrink-0
                        items-center justify-center
                        rounded-full bg-indigo-100
                        text-sm font-semibold text-indigo-700
                    "
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">{fullName}</h3>

            <span className="text-xs text-slate-500">
              {formattedDate}

              {isEdited && " · Edited"}
            </span>
          </div>

          <div className="mt-1">
            <StarRating rating={review.rating} size={16} />
          </div>

          {review.comment && (
            <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-slate-600">
              {review.comment}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
