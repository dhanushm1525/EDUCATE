import { useEffect } from "react";
import { MessageSquare } from "lucide-react";

import { useCourseReviews } from "../../hooks/useCourseReviews";

import StarRating from "./StarRating";
import ReviewForm from "./ReviewForm";
import ReviewCard from "./ReviewCard";
import MyReview from "./MyReview";
import ReviewPagination from "./ReviewPagination";

interface CourseReviewsProps {
  courseId: string;
  userId?: string;
  canReview: boolean;
  checkingEnrollment: boolean;
  isOwnCourse: boolean;
  onStatisticsChange: (averageRating: number, totalReviews: number) => void;
}

export default function CourseReviews({
  courseId,
  userId,
  canReview,
  checkingEnrollment,
  isOwnCourse,
  onStatisticsChange,
}: CourseReviewsProps) {
  const {
    reviews,
    averageRating,
    totalReviews,
    pagination,
    myReview,
    isLoading,
    isMyReviewLoading,
    isSubmitting,
    errorMessage,
    myReviewError,
    mutationError,
    createReview,
    updateReview,
    deleteReview,
    changePage,
    refreshReviews,
  } = useCourseReviews({
    courseId,
    userId,
    canReview,
  });

  useEffect(() => {
    if (!isLoading && !errorMessage && pagination) {
      onStatisticsChange(averageRating, totalReviews);
    }
  }, [averageRating, totalReviews, isLoading, errorMessage, pagination, onStatisticsChange]);

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      {/* Section heading */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Ratings & Reviews</h2>

        <p className="mt-1 text-sm text-slate-500">
          Feedback from learners who enrolled in this course.
        </p>
      </div>

      {/* Rating summary */}
      <div className="flex flex-wrap items-center gap-5 rounded-xl bg-slate-50 p-5">
        <span className="text-4xl font-bold text-slate-900">{averageRating.toFixed(1)}</span>

        <div>
          <StarRating rating={averageRating} size={22} />

          <p className="mt-1 text-sm text-slate-500">
            Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>

      {/* Learner review management */}
      {checkingEnrollment ? (
        <p className="text-sm text-slate-500">Checking review eligibility...</p>
      ) : canReview ? (
        isMyReviewLoading ? (
          <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
        ) : myReviewError ? (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            <p>{myReviewError}</p>

            <button type="button" onClick={refreshReviews} className="mt-2 font-semibold underline">
              Try again
            </button>
          </div>
        ) : myReview ? (
          <MyReview
            key={myReview.reviewId}
            review={myReview}
            isSubmitting={isSubmitting}
            errorMessage={mutationError}
            onUpdate={updateReview}
            onDelete={deleteReview}
          />
        ) : (
          <ReviewForm
            isSubmitting={isSubmitting}
            errorMessage={mutationError}
            onSubmit={createReview}
          />
        )
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">
            {isOwnCourse
              ? "You cannot review your own course."
              : "Only enrolled learners can write a review."}
          </p>
        </div>
      )}

      {/* Public reviews */}
      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Learner reviews</h3>

        {isLoading ? (
          <div className="space-y-4 py-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : errorMessage ? (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            <p>{errorMessage}</p>

            <button type="button" onClick={refreshReviews} className="mt-2 font-semibold underline">
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
            <MessageSquare size={32} className="mb-3 text-slate-300" />

            <p className="font-medium text-slate-700">No reviews yet</p>

            <p className="mt-1 text-sm text-slate-500">
              Be the first learner to review this course.
            </p>
          </div>
        ) : (
          reviews.map((review) => <ReviewCard key={review.reviewId} review={review} />)
        )}
      </div>

      {!errorMessage && pagination && (
        <ReviewPagination pagination={pagination} isLoading={isLoading} onPageChange={changePage} />
      )}
    </section>
  );
}
