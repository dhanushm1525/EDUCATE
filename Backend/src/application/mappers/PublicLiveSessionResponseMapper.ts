import { LiveSession } from "../../domain/entities/LiveSession";

import { User } from "../../domain/entities/User";

import { Category } from "../../domain/entities/Category";

import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import {
    PublicLiveSessionResponseDTO,
    PublicLiveSessionTeacherDTO,
    PublicLiveSessionCategoryDTO,
} from "../dtos/liveSessions/PublicLiveSessionResponseDTO";

export interface PublicLiveSessionResponseContext {

    teacher?: User;

    category?: Category;

    thumbnailUrl: string | null;

    teacherProfileImageUrl: string | null;
}

export class PublicLiveSessionResponseMapper {

    static toDTO(
        session: LiveSession,
        context: PublicLiveSessionResponseContext,
    ): PublicLiveSessionResponseDTO {

        if (!session.liveSessionId) {
            throw new Error(
                "Cannot map a live session without an ID",
            );
        }

        const availableSeats =
            LiveSessionPolicy.getAvailableSeats(
                session,
            );

        return {
            liveSessionId:
                session.liveSessionId,

            teacherId:
                session.teacherId,

            categoryId:
                session.categoryId,

            teacher:
                this.toTeacherDTO(
                    context.teacher,
                    context.teacherProfileImageUrl,
                ),

            category:
                this.toCategoryDTO(
                    context.category,
                ),

            title:
                session.title,

            description:
                session.description,

            thumbnailUrl:
                context.thumbnailUrl,

            language:
                session.language,

            objectives:
                [...(session.objectives ?? [])],

            requirements:
                [...(session.requirements ?? [])],

            price:
                session.price,

            currency:
                session.currency,

            scheduledStartAt:
                session.scheduledStartAt.toISOString(),

            scheduledEndAt:
                session.scheduledEndAt.toISOString(),

            durationMinutes:
                session.durationMinutes,

            maxParticipants:
                session.maxParticipants,

            availableSeats,

            isSoldOut:
                availableSeats === 0,
        };
    }

    private static toTeacherDTO(
        teacher: User | undefined,
        profileImageUrl: string | null,
    ): PublicLiveSessionTeacherDTO | null {

        if (!teacher?.id) {
            return null;
        }

        return {
            teacherId: teacher.id,

            firstName: teacher.firstName,

            lastName: teacher.lastName,

            profileImageUrl,
        };
    }

    private static toCategoryDTO(
        category: Category | undefined,
    ): PublicLiveSessionCategoryDTO | null {

        if (!category?.categoryId) {
            return null;
        }

        return {
            categoryId: category.categoryId,

            name: category.name,
        };
    }
}