import { Search, X } from "lucide-react";

import { Input } from "../../../common/ui/Input";
import { Button } from "../../../common/ui/Button";
import { LoadingState } from "../../../common/ui/LoadingState";
import { ErrorState } from "../../../common/ui/ErrorState";

import { useCouponCourses } from "../../../../hooks/useCouponCourses";

import type {
  CouponFormValues,
  CouponFormErrors,
  CouponFormFieldChange,
} from "../../../../types/couponForm";

interface CouponCourseSelectorProps {
  values: CouponFormValues;

  errors: CouponFormErrors;

  disabled: boolean;

  onChange: CouponFormFieldChange;

  onToggleCourse: (courseId: string) => void;
}

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function CouponCourseSelector({
  values,
  errors,
  disabled,
  onChange,
  onToggleCourse,
}: CouponCourseSelectorProps) {
  const isSpecific = values.scope === "specific";

  const {
    courses,
    totalEligibleCourses,
    unavailableSelectedCourseIds,
    search,
    setSearch,
    isLoading,
    errorMessage,
    refresh,
  } = useCouponCourses({
    enabled: isSpecific,
    selectedCourseIds: values.applicableCourseIds,
  });

  const selectedCount = values.applicableCourseIds.length;

  return (
    <section className="space-y-4 border-t border-slate-800 pt-5">
      <div>
        <h3 className="font-semibold text-white">Applicable Courses</h3>

        <p className="mt-1 text-sm text-slate-400">Choose where this coupon can be applied.</p>
      </div>

      {/* PLATFORM-WIDE */}

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
          !isSpecific ? "border-indigo-500 bg-indigo-500/5" : "border-slate-800"
        }`}
      >
        <input
          type="radio"
          name="coupon-scope"
          value="all"
          checked={!isSpecific}
          disabled={disabled}
          className="mt-1 accent-indigo-500"
          onChange={() => onChange("scope", "all")}
        />

        <div>
          <p className="text-sm font-medium text-white">Platform-wide</p>

          <p className="mt-1 text-xs text-slate-400">Applicable to all eligible paid courses.</p>
        </div>
      </label>

      {/* COURSE-SPECIFIC */}

      <label
        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
          isSpecific ? "border-indigo-500 bg-indigo-500/5" : "border-slate-800"
        }`}
      >
        <input
          type="radio"
          name="coupon-scope"
          value="specific"
          checked={isSpecific}
          disabled={disabled}
          className="mt-1 accent-indigo-500"
          onChange={() => onChange("scope", "specific")}
        />

        <div>
          <p className="text-sm font-medium text-white">Specific Courses</p>

          <p className="mt-1 text-xs text-slate-400">Applicable only to selected courses.</p>
        </div>
      </label>

      {/* COURSE SELECTION */}

      {isSpecific && (
        <div className="space-y-3 rounded-lg border border-slate-800 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-300">Select Courses</p>

            <span className="text-xs text-indigo-400">{selectedCount}/100 selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Search size={18} className="shrink-0 text-slate-500" />

            <div className="flex-1">
              <Input
                id="coupon-course-search"
                aria-label="Search courses"
                placeholder="Search courses..."
                value={search}
                disabled={disabled}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {/* LOADING STATE */}

          {isLoading && <LoadingState message="Loading courses..." />}

          {/* ERROR STATE */}

          {!isLoading && errorMessage && (
            <ErrorState message={errorMessage} onRetry={disabled ? undefined : refresh} />
          )}

          {/* COURSE LIST */}

          {!isLoading && !errorMessage && (
            <>
              <p className="text-xs text-slate-500">{totalEligibleCourses} available courses</p>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {courses.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    {search.trim()
                      ? "No matching courses found"
                      : "No eligible paid courses available"}
                  </p>
                ) : (
                  courses.map((course) => {
                    const courseId = course.courseId.toLowerCase();

                    const isSelected = values.applicableCourseIds.includes(courseId);

                    return (
                      <label
                        key={course.courseId}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                          isSelected
                            ? "border-indigo-500/50 bg-indigo-500/5"
                            : "border-slate-800 hover:bg-slate-800/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={disabled || (!isSelected && selectedCount >= 100)}
                          className="h-4 w-4 shrink-0 accent-indigo-500"
                          onChange={() => onToggleCourse(courseId)}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-200">
                            {course.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {course.finalPrice > 0
                              ? priceFormatter.format(course.finalPrice)
                              : "Currently free"}
                          </p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* UNAVAILABLE EXISTING SELECTIONS */}

          {!isLoading && !errorMessage && unavailableSelectedCourseIds.length > 0 && (
            <div className="space-y-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-sm font-medium text-amber-400">Unavailable Selected Courses</p>

              <p className="text-xs text-slate-400">
                These courses are not in the current course listing. They will remain selected
                unless explicitly removed.
              </p>

              {unavailableSelectedCourseIds.map((courseId) => (
                <div
                  key={courseId}
                  className="flex items-center justify-between gap-2 rounded-md bg-slate-900 p-2"
                >
                  <span className="break-all text-xs text-slate-400">{courseId}</span>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    aria-label={`Remove course ${courseId}`}
                    onClick={() => onToggleCourse(courseId)}
                  >
                    <X size={15} />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* CLEAR SELECTION */}

          {selectedCount > 0 && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => onChange("applicableCourseIds", [])}
              >
                Clear Selection
              </Button>
            </div>
          )}

          {errors.applicableCourseIds && (
            <p role="alert" className="text-xs text-red-400">
              {errors.applicableCourseIds}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
