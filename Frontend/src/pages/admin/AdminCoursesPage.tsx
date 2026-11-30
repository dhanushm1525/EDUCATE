import { useEffect, useState } from "react";
import { BookOpen, EyeOff, RefreshCw } from "lucide-react";

import { Button } from "../../components/common/ui/Button";
import { StatusBadge } from "../../components/common/ui/StatusBadge";

import { courseService } from "../../services/course.service";
import { useToastStore } from "../../store/toastStore";
import { getApiErrorMessage } from "../../utils/apiError";

import type { Course } from "../../types/course";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingCourseId, setProcessingCourseId] = useState<string | null>(null);

  const addToast = useToastStore((state) => state.addToast);

  // Initial course loading
  useEffect(() => {
    let cancelled = false;

    courseService
      .getCourses()
      .then((result) => {
        if (!cancelled) {
          setCourses(result);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          addToast(getApiErrorMessage(error), "error");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [addToast]);

  // Manual refresh
  const handleRefresh = async () => {
    if (loading || processingCourseId) {
      return;
    }

    setLoading(true);

    try {
      const result = await courseService.getCourses();
      setCourses(result);
    } catch (error: unknown) {
      addToast(getApiErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  };

  // Unpublish course
  const handleUnpublish = async () => {
    if (!selectedCourse || processingCourseId) {
      return;
    }

    const course = selectedCourse;

    setProcessingCourseId(course.courseId);

    try {
      await courseService.unpublishCourse(course.courseId);

      setCourses((current) => current.filter((item) => item.courseId !== course.courseId));

      setSelectedCourse(null);

      addToast("Course unpublished successfully.", "success");
    } catch (error: unknown) {
      addToast(getApiErrorMessage(error), "error");
    } finally {
      setProcessingCourseId(null);
    }
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(price);

  return (
    <>
      <div className="space-y-6 text-white">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <BookOpen size={28} className="text-indigo-400" />

              <h1 className="text-2xl font-semibold">Course Management</h1>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              View published courses and manage their publication status.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleRefresh()}
            loading={loading}
            disabled={Boolean(processingCourseId)}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Published courses</p>

            <p className="mt-2 text-3xl font-semibold">{courses.length}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Management status</p>

            <p className="mt-2 text-sm font-medium text-emerald-400">
              {loading ? "Loading courses..." : "Published courses"}
            </p>
          </div>
        </div>

        {/* Published Courses */}
        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
            Loading published courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
            <h3 className="text-lg font-semibold text-white">No published courses</h3>

            <p className="mt-2 text-sm text-slate-400">
              Courses will appear here after they are approved and published.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
            <table className="w-full min-w-212.5 text-left">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Level</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Students</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {courses.map((course) => (
                  <tr key={course.courseId}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-white">{course.title}</p>

                      <p className="mt-1 max-w-xs truncate text-sm text-slate-400">
                        {course.subtitle}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-300">{course.level}</td>

                    <td className="px-5 py-4 text-sm text-slate-300">
                      {formatPrice(course.finalPrice)}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-300">
                      {course.totalStudents ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={course.status} />
                    </td>

                    <td className="px-5 py-4">
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => setSelectedCourse(course)}
                        disabled={Boolean(processingCourseId)}
                      >
                        <EyeOff size={15} />
                        Unpublish
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Unpublish Confirmation Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="unpublish-course-title"
            className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-xl"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-red-500/10 p-3 text-red-400">
                <EyeOff size={22} />
              </div>

              <h2 id="unpublish-course-title" className="text-lg font-semibold text-white">
                Unpublish course?
              </h2>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-300">
              Are you sure you want to unpublish{" "}
              <span className="font-semibold text-white">{selectedCourse.title}</span>?
            </p>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              This will hide the course from public discovery and prevent new enrollments. It will
              not delete the course or remove existing learners' access to their learning content
              and progress.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setSelectedCourse(null)}
                disabled={Boolean(processingCourseId)}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="danger"
                onClick={() => void handleUnpublish()}
                loading={processingCourseId === selectedCourse.courseId}
              >
                Confirm Unpublish
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
