import type { MouseEvent } from "react";

import { Heart, Loader2 } from "lucide-react";

import { useNavigate } from "react-router-dom";

import type { Course } from "../../types/course";

import { useAuthStore } from "../../store/authStore";
import { useWishlistStore } from "../../store/wishlistStore";

import { useWishlist } from "../../hooks/useWishlist";

interface WishlistButtonProps {
  course: Course;

  isEnrolled?: boolean;

  variant?: "icon" | "full";

  className?: string;
}

export default function WishlistButton({
  course,
  isEnrolled = false,
  variant = "icon",
  className = "",
}: WishlistButtonProps) {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isWishlisted = useWishlistStore((state) =>
    state.items.some((item) => item.course.courseId === course.courseId),
  );

  const isPending = useWishlistStore((state) => state.pendingCourseIds.includes(course.courseId));

  const isLoading = useWishlistStore((state) => state.isLoading);

  const isInitialized = useWishlistStore((state) => state.isInitialized);

  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  const fetchWishlist = useWishlistStore((state) => state.fetchWishlist);

  useWishlist();

  const isOwnCourse = user?.id === course.teacherId;

  const isLearner = user?.role === "student" || user?.role === "teacher";

  if (isOwnCourse || isEnrolled || (isAuthenticated && !isLearner)) {
    return null;
  }

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (isPending || isLoading) {
      return;
    }

    if (!isInitialized) {
      await fetchWishlist();

      if (!useWishlistStore.getState().isInitialized) {
        return;
      }
    }

    await toggleWishlist(course);
  };

  const label = isWishlisted ? "Remove from wishlist" : "Add to wishlist";

  const baseStyles =
    "inline-flex items-center justify-center gap-2 " +
    "border transition-colors disabled:cursor-not-allowed " +
    "disabled:opacity-50 focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-indigo-500";

  const variantStyles =
    variant === "icon"
      ? "h-10 w-10 rounded-full bg-white shadow-sm"
      : "w-full rounded-lg px-4 py-3 text-sm font-medium";

  const activeStyles = isWishlisted
    ? "border-red-200 text-red-500 hover:bg-red-50"
    : "border-gray-200 text-gray-600 hover:text-red-500";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending || isLoading}
      aria-label={label}
      aria-pressed={isWishlisted}
      title={label}
      className={`
                ${baseStyles}
                ${variantStyles}
                ${activeStyles}
                ${className}
            `}
    >
      {isPending ? (
        <Loader2 size={20} className="animate-spin" />
      ) : (
        <Heart size={20} className={isWishlisted ? "fill-red-500 text-red-500" : ""} />
      )}

      {variant === "full" && <span>{label}</span>}
    </button>
  );
}
