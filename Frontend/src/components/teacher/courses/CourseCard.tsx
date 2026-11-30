import { useNavigate } from "react-router-dom";

import { BookOpen, Clock3, Users, Pencil, ArrowRight } from "lucide-react";

import CourseStatusBadge from "./CourseStatusBadge";

import type { Course } from "../../../types/course";

interface CourseCardProps {
  course: Course;
}

export default function CourseCard({ course }: CourseCardProps) {
  const navigate = useNavigate();

  const handleOpenCourse = () => {
    navigate(`/teacher/courses/${course.courseId}`);
  };

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`Manage course: ${course.title}`}
      onClick={handleOpenCourse}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleOpenCourse();
        }
      }}
      className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      <div className="relative h-44 bg-slate-100">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen size={36} className="text-slate-400" />
          </div>
        )}
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-semibold text-slate-900">{course.title}</h3>

            <p className="mt-1 line-clamp-2 text-sm text-slate-500">{course.subtitle}</p>
          </div>

          <CourseStatusBadge status={course.status} />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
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

        {course.status === "rejected" && course.rejectionReason && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-xs font-semibold text-red-600">Rejection feedback</p>
            <p className="mt-1 text-sm text-slate-600">{course.rejectionReason}</p>
          </div>
        )}

        {course.status === "unpublished" && (
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            This course is unpublished. Open it to edit and resubmit.
          </p>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="font-semibold text-slate-900">
            {course.finalPrice === 0 ? "Free" : `₹${course.finalPrice}`}
          </span>

          <span className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <Pencil size={14} />
            Manage Course
            <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </article>
  );
}
