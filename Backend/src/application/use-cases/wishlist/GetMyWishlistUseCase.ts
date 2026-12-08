import { IWishlistRepository } from "../../../domain/repositories/courseRepositories/IWishlistRepository";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";

import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { CourseStatus } from "../../../shared/enums/CourseStatus";

import { IGetMyWishlistUseCase } from "../../interfaces/wishlist/IGetMyWishlistUseCase";

import { ICourseResponseService } from "../../interfaces/course/ICourseResponseService";

import { WishlistItemDTO } from "../../dtos/wishlist/WishlistItemDTO";

import { WishlistItemMapper } from "../../mappers/WishlistItemMapper";

export class GetMyWishlistUseCase
    implements IGetMyWishlistUseCase {

    constructor(
        private readonly _wishlistRepository: IWishlistRepository,

        private readonly _courseRepository: ICourseRepository,

        private readonly _enrollmentRepository: IEnrollmentRepository,

        private readonly _courseResponseService: ICourseResponseService,
    ) { }

    async execute(
        userId: string,
    ): Promise<WishlistItemDTO[]> {

        // ============================================
        // FETCH WISHLIST ENTRIES
        // ============================================

        const wishlistEntries =
            await this._wishlistRepository.findByUserId(
                userId,
            );

        if (wishlistEntries.length === 0) {
            return [];
        }

        // ============================================
        // EXTRACT UNIQUE COURSE IDS
        // ============================================

        const courseIds = [
            ...new Set(
                wishlistEntries.map(
                    (entry) => entry.courseId,
                ),
            ),
        ];

        // ============================================
        // FETCH COURSES AND ENROLLMENTS
        // ============================================

        const [courses, enrollments] = await Promise.all([
            this._courseRepository.findByIds(courseIds),

            this._enrollmentRepository.findByUserId(userId),
        ]);

        // ============================================
        // ACTIVE ENROLLMENT LOOKUP
        // ============================================

        const enrolledCourseIds = new Set(
            enrollments
                .filter(
                    (enrollment) =>
                        enrollment.status ===
                        EnrollmentStatus.ACTIVE,
                )
                .map(
                    (enrollment) => enrollment.courseId,
                ),
        );

        // ============================================
        // COURSE LOOKUP MAP
        // ============================================

        const courseMap = new Map(
            courses.map(
                (course) => [course.courseId, course],
            ),
        );

        // ============================================
        // FILTER ELIGIBLE WISHLIST COURSES
        // ============================================

        const eligibleEntries = wishlistEntries.flatMap(
            (entry) => {

                const course = courseMap.get(
                    entry.courseId,
                );

                if (!course) {
                    return [];
                }

                if (
                    course.status !== CourseStatus.PUBLISHED
                ) {
                    return [];
                }

                if (course.teacherId === userId) {
                    return [];
                }

                if (
                    enrolledCourseIds.has(entry.courseId)
                ) {
                    return [];
                }

                return [
                    {
                        entry,
                        course,
                    },
                ];
            },
        );

        // ============================================
        // GENERATE COURSE RESPONSE WITH SIGNED URL
        // ============================================

        return Promise.all(
            eligibleEntries.map(
                async ({ entry, course }) => {

                    const courseResponse =
                        await this._courseResponseService.toDTO(
                            course,
                        );

                    return WishlistItemMapper.toDTO(
                        entry,
                        courseResponse,
                    );
                },
            ),
        );
    }
}