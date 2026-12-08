import { Star, Trash2 } from "lucide-react";

import { Button } from "../../common/ui/Button";

import type { AdminReview } from "../../../types/review";

interface AdminReviewTableProps {
  reviews: AdminReview[];

  deletingReviewId: string | null;

  onDelete: (review: AdminReview) => void;
}

export default function AdminReviewTable({
  reviews,
  deletingReviewId,
  onDelete,
}: AdminReviewTableProps) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
        <Star size={32} className="mx-auto mb-4 text-slate-500" />

        <h3 className="text-lg font-semibold text-white">No reviews found</h3>

        <p className="mt-2 text-sm text-slate-400">Learner reviews will appear here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
      <table className="w-full min-w-225 text-left">
        <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-5 py-4">Reviewer</th>
            <th className="px-5 py-4">Course</th>
            <th className="px-5 py-4">Rating</th>
            <th className="px-5 py-4">Comment</th>
            <th className="px-5 py-4">Date</th>
            <th className="px-5 py-4">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
          {reviews.map((review) => (
            <tr key={review.reviewId} className="align-top transition hover:bg-slate-800/30">
              {/* Reviewer */}
              <td className="px-5 py-4">
                <p className="font-medium text-white">
                  {review.reviewer.firstName} {review.reviewer.lastName}
                </p>
              </td>

              {/* Course */}
              <td className="px-5 py-4">
                <p className="max-w-50 wrap-break-word text-sm font-medium text-slate-200">
                  {review.course.title}
                </p>
              </td>

              {/* Rating */}
              <td className="px-5 py-4">
                <div className="flex items-center gap-2">
                  <Star size={17} className="fill-amber-400 text-amber-400" />

                  <span className="whitespace-nowrap text-sm font-semibold text-white">
                    {review.rating}/5
                  </span>
                </div>
              </td>

              {/* Comment */}
              <td className="px-5 py-4">
                <p className="max-w-xs whitespace-pre-wrap wrap-break-word text-sm leading-6 text-slate-300">
                  {review.comment?.trim() || "No comment provided"}
                </p>
              </td>

              {/* Date */}
              <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-400">
                {new Date(review.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>

              {/* Action */}
              <td className="px-5 py-4">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={Boolean(deletingReviewId)}
                  onClick={() => onDelete(review)}
                >
                  <Trash2 size={15} />
                  Remove
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
