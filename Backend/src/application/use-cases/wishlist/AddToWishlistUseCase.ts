import { IWishlistRepository } from "../../../domain/repositories/courseRepositories/IWishlistRepository";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { IEnrollmentRepository } from "../../../domain/repositories/courseRepositories/IEnrollmentRepository";

import { EnrollmentStatus } from "../../../domain/entities/Enrollment";

import { IAddToWishlistUseCase } from "../../interfaces/wishlist/IAddToWishlistUseCase";

import { WishlistResponseDTO } from "../../dtos/wishlist/WishlistResponseDTO";

import { WishlistCreationMapper } from "../../mappers/WishlistCreationMapper";

import { WishlistResponseMapper } from "../../mappers/WishlistResponseMapper";

import { AppError } from "../../../shared/errors/AppError";
import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class AddToWishlistUseCase
    implements IAddToWishlistUseCase {

    constructor(
        private readonly _wishlistRepository: IWishlistRepository,
        private readonly _courseRepository: ICourseRepository,
        private readonly _enrollmentRepository: IEnrollmentRepository,
    ) { }

    async execute(
        userId: string,
        courseId: string,
    ): Promise<WishlistResponseDTO> {

        const course =
            await this._courseRepository.findPublishedById(
                courseId,
            );

        if (!course) {
            throw new AppError(
                "Course not found or unavailable",
                HttpStatusCode.NOT_FOUND,
            );
        }

        if (course.teacherId === userId) {
            throw new AppError(
                "You cannot add your own course to wishlist",
                HttpStatusCode.FORBIDDEN,
            );
        }

        const enrollment =
            await this._enrollmentRepository.findByUserAndCourse(
                userId,
                courseId,
            );

        if (enrollment?.status === EnrollmentStatus.ACTIVE) {
            throw new AppError(
                "You are already enrolled in this course",
                HttpStatusCode.CONFLICT,
            );
        }

        const existingWishlist =
            await this._wishlistRepository.findByUserAndCourse(
                userId,
                courseId,
            );

        if (existingWishlist) {
            throw new AppError(
                "Course is already in your wishlist",
                HttpStatusCode.CONFLICT,
            );
        }

        const wishlist = WishlistCreationMapper.toEntity(
            userId,
            courseId,
        );

        const createdWishlist =
            await this._wishlistRepository.create(wishlist);

        return WishlistResponseMapper.toDTO(
            createdWishlist,
        );
    }
}