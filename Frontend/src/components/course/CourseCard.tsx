import { Link } from "react-router-dom";

import { BookOpen, Clock3, Users } from "lucide-react";

import type { Course } from "../../types/course";

import WishlistButton from "../wishlist/WishlistButton";

interface CourseCardProps {
  course: Course;
  isEnrolled?: boolean;
}

export default function CourseCard({ course, isEnrolled = false }: CourseCardProps) {
  return (
    <article className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition-colors hover:border-indigo-500">
      {/* Course navigation */}
      <Link
        to={`/courses/${course.courseId}`}
        className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
      >
        <div className="relative h-44 bg-slate-800">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <BookOpen size={36} className="text-slate-600" />
            </div>
          )}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <h3 className="line-clamp-2 font-semibold text-white">{course.title}</h3>

            <p className="mt-1 line-clamp-2 text-sm text-slate-400">{course.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <BookOpen size={14} />
              {course.level}
            </span>

            <span className="flex items-center gap-1.5">
              <Clock3 size={14} />
              {course.duration} min
            </span>

            <span className="flex items-center gap-1.5">
              <Users size={14} />
              {course.totalStudents ?? 0} students
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <span className="font-semibold text-white">
              {course.finalPrice === 0 ? "Free" : `₹${course.finalPrice}`}
            </span>

            <span className="flex items-center gap-2 text-sm font-semibold text-indigo-400">
              View Details
              <BookOpen size={14} />
            </span>
          </div>
        </div>
      </Link>

      {/* Independent wishlist action */}
      <div className="absolute right-3 top-3 z-10">
        <WishlistButton course={course} isEnrolled={isEnrolled} />
      </div>
    </article>
  );
}
