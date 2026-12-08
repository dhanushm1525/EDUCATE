import { useCallback, useState } from "react";

import type { Course } from "../../types/course";

import { useAuthStore } from "../../store/authStore";

import CourseOverview from "./CourseOverview";
import CourseLearningContent from "./CourseLearningContent";
import CoursePurchaseCard from "./CoursePurchaseCard";

import CourseReviews from "../review/CourseReviews";

interface CourseDetailsContentProps {
  course: Course;
  isOwnCourse: boolean;
  onEnroll: () => void;
  onGoToLearning: () => void;
  isEnrolled: boolean;
  enrolling: boolean;
  checkingEnrollment: boolean;
}

interface ReviewStatistics {
  averageRating: number;
  totalReviews: number;
}

export default function CourseDetailsContent({
  course,
  isOwnCourse,
  onEnroll,
  onGoToLearning,
  isEnrolled,
  enrolling,
  checkingEnrollment,
}: CourseDetailsContentProps) {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [reviewStatistics, setReviewStatistics] = useState<ReviewStatistics | null>(null);

  // ============================================
  // REVIEW ELIGIBILITY
  // ============================================

  const isLearner = user?.role === "student" || user?.role === "teacher";

  const canReview = Boolean(
    isAuthenticated && user?.id && isLearner && isEnrolled && !isOwnCourse && !checkingEnrollment,
  );

  // ============================================
  // REVIEW STATISTICS SYNCHRONIZATION
  // ============================================

  const handleStatisticsChange = useCallback(
    (averageRating: number, totalReviews: number): void => {
      setReviewStatistics((previous) => {
        if (previous?.averageRating === averageRating && previous?.totalReviews === totalReviews) {
          return previous;
        }

        return {
          averageRating,
          totalReviews,
        };
      });
    },
    [],
  );

  const displayCourse: Course = {
    ...course,

    averageRating: reviewStatistics?.averageRating ?? course.averageRating ?? 0,

    totalReviews: reviewStatistics?.totalReviews ?? course.totalReviews ?? 0,
  };

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8">
      {/* Main course information */}
      <div className="min-w-0 space-y-8">
        {/* Course overview */}
        <CourseOverview course={displayCourse} />

        {/* Course curriculum */}
        <CourseLearningContent course={course} />

        {/* Course ratings and reviews */}
        <CourseReviews
          key={`${course.courseId}:${user?.id ?? "guest"}`}
          courseId={course.courseId}
          userId={user?.id}
          canReview={canReview}
          checkingEnrollment={checkingEnrollment}
          isOwnCourse={isOwnCourse}
          onStatisticsChange={handleStatisticsChange}
        />
      </div>

      {/* Pricing and enrollment information */}
      <div className="lg:sticky lg:top-6">
        <CoursePurchaseCard
          course={displayCourse}
          isOwnCourse={isOwnCourse}
          onEnroll={onEnroll}
          onGoToLearning={onGoToLearning}
          isEnrolled={isEnrolled}
          enrolling={enrolling}
          checkingEnrollment={checkingEnrollment}
        />
      </div>
    </div>
  );
}
