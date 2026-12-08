import { Link } from "react-router-dom";

import { Heart, Loader2, RefreshCw } from "lucide-react";

import { useWishlistStore } from "../../store/wishlistStore";

import { useWishlist } from "../../hooks/useWishlist";

import CourseCard from "../course/CourseCard";

interface WishlistContentProps {
  explorePath: string;
}

export default function WishlistContent({ explorePath }: WishlistContentProps) {
  const items = useWishlistStore((state) => state.items);

  const isLoading = useWishlistStore((state) => state.isLoading);

  const isInitialized = useWishlistStore((state) => state.isInitialized);

  const error = useWishlistStore((state) => state.error);

  const fetchWishlist = useWishlistStore((state) => state.fetchWishlist);

  useWishlist();

  return (
    <section className="mx-auto max-w-7xl px-6 py-8">
      {/* Page header */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold text-indigo-600">
            <Heart size={28} />
            My Wishlist
          </h1>

          <p className="mt-2 text-sm text-slate-500">Save courses you want to learn later.</p>

          {isInitialized && (
            <p className="mt-2 text-sm font-medium text-slate-500">
              {items.length} saved {items.length === 1 ? "course" : "courses"}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void fetchWishlist(true)}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-500 transition hover:border-indigo-500 hover:text-indigo-500 disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {isLoading && !isInitialized ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
          <Loader2 size={24} className="animate-spin" />
          Loading your wishlist...
        </div>
      ) : error ? (
        /* Error state */
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <p className="font-medium text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => void fetchWishlist(true)}
            className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      ) : !isInitialized ? (
        <div className="flex min-h-64 items-center justify-center text-slate-500">
          Preparing your wishlist...
        </div>
      ) : items.length === 0 ? (
        /* Empty state */
        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
          <div className="mb-5 rounded-full bg-indigo-50 p-6">
            <Heart size={44} className="text-indigo-500" />
          </div>

          <h2 className="text-xl font-semibold text-slate-500">Your wishlist is empty</h2>

          <p className="mt-2 max-w-md text-sm text-slate-500">
            Explore courses and tap the heart icon to save your favourites here.
          </p>

          <Link
            to={explorePath}
            className="mt-6 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Explore Courses
          </Link>
        </div>
      ) : (
        /* Wishlist course grid */
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <CourseCard key={item.wishlistId} course={item.course} />
          ))}
        </div>
      )}
    </section>
  );
}
