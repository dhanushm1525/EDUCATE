import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../shared/enums/LiveSessionCompletionStatus";

import { CreateLiveSessionDTO } from "../dtos/liveSessions/CreateLiveSessionDTO";

export class LiveSessionCreationMapper {
    static toEntity(
        teacherId: string,
        dto: CreateLiveSessionDTO,
        scheduledStartAt: Date,
        scheduledEndAt: Date,
        now: Date,
    ): LiveSession {
        return {
            teacherId,

            categoryId: dto.categoryId.toLowerCase(),

            title: dto.title.trim(),

            description: dto.description.trim(),

            language: dto.language.trim(),

            objectives:
                (dto.objectives ?? []).map(
                    (objective) => objective.trim(),
                ),

            requirements:
                (dto.requirements ?? []).map(
                    (requirement) => requirement.trim(),
                ),

            price: dto.price,

            currency: "INR",

            scheduledStartAt,

            scheduledEndAt,

            durationMinutes: dto.durationMinutes,

            maxParticipants: dto.maxParticipants,

            reservedSeats: 0,

            confirmedSeats: 0,

            status: LiveSessionStatus.DRAFT,

            completionStatus:
                LiveSessionCompletionStatus.NOT_EVALUATED,

            createdAt: now,

            updatedAt: now,
        };
    }
}