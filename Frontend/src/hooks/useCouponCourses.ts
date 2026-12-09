import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { courseService } from "../services/course.service";

import { getApiErrorMessage } from "../utils/apiError";

import type { Course } from "../types/course";

interface UseCouponCoursesOptions {
    enabled: boolean;
    selectedCourseIds: string[];
}

export function useCouponCourses({
    enabled,
    selectedCourseIds,
}: UseCouponCoursesOptions) {
    const [courses, setCourses] = useState<Course[]>([]);

    const [search, setSearch] = useState("");

    const [isLoading, setIsLoading] = useState(false);

    const [errorMessage, setErrorMessage] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    // ============================================
    // FETCH COURSES
    // ============================================

    useEffect(() => {
        if (!enabled) {
            return;
        }

        let isMounted = true;

        const fetchCourses = async () => {
            setIsLoading(true);
            setErrorMessage("");

            try {
                const result = await courseService.getCourses();

                if (!isMounted) {
                    return;
                }

                setCourses(result);
            } catch (error) {
                if (!isMounted) {
                    return;
                }

                setErrorMessage(
                    getApiErrorMessage(error) ||
                    "Unable to load courses",
                );
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        void fetchCourses();

        return () => {
            isMounted = false;
        };
    }, [enabled, refreshKey]);

    // ============================================
    // SELECTED COURSE IDS
    // ============================================

    const selectedIds = useMemo(
        () =>
            new Set(
                selectedCourseIds.map(
                    (id) => id.toLowerCase(),
                ),
            ),
        [selectedCourseIds],
    );

    // ============================================
    // ELIGIBLE COURSES
    // ============================================

    const eligibleCourses = useMemo(() => {
        return courses.filter(
            (course) =>
                course.finalPrice > 0 ||
                selectedIds.has(
                    course.courseId.toLowerCase(),
                ),
        );
    }, [courses, selectedIds]);

    // ============================================
    // FILTER COURSES
    // ============================================

    const filteredCourses = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) {
            return eligibleCourses;
        }

        return eligibleCourses.filter(
            (course) =>
                course.title.toLowerCase().includes(query) ||
                course.courseId.toLowerCase().includes(query),
        );
    }, [eligibleCourses, search]);

    // ============================================
    // UNAVAILABLE SELECTED COURSES
    // ============================================

    const unavailableSelectedCourseIds = useMemo(() => {
        const availableIds = new Set(
            courses.map(
                (course) => course.courseId.toLowerCase(),
            ),
        );

        return selectedCourseIds.filter(
            (id) => !availableIds.has(id.toLowerCase()),
        );
    }, [courses, selectedCourseIds]);

    // ============================================
    // RETRY
    // ============================================

    const refresh = (): void => {
        setRefreshKey((current) => current + 1);
    };

    return {
        courses: filteredCourses,

        totalEligibleCourses: eligibleCourses.length,

        unavailableSelectedCourseIds,

        search,
        setSearch,

        isLoading,
        errorMessage,

        refresh,
    };
}