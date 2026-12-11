import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionPolicy } from "../../domain/policies/LiveSessionPolicy";

import { LiveSessionListResult } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { LiveSessionResponseDTO } from "../dtos/liveSessions/LiveSessionResponseDTO";

import { LiveSessionListResponseDTO } from "../dtos/liveSessions/LiveSessionListDTO";

export class LiveSessionResponseMapper {
    static toDTO(
        session: LiveSession,
    ): LiveSessionResponseDTO {
        if (!session.liveSessionId) {
            throw new Error(
                "Persisted live session ID is missing",
            );
        }

        return {
            liveSessionId: session.liveSessionId,

            teacherId: session.teacherId,

            categoryId: session.categoryId,

            title: session.title,

            description: session.description,

            thumbnailKey: session.thumbnailKey,

            language: session.language,

            objectives: [...(session.objectives ?? [])],

            requirements: [...(session.requirements ?? [])],

            price: session.price,

            currency: session.currency,

            scheduledStartAt:
                session.scheduledStartAt.toISOString(),

            scheduledEndAt:
                session.scheduledEndAt.toISOString(),

            durationMinutes: session.durationMinutes,

            maxParticipants: session.maxParticipants,

            reservedSeats: session.reservedSeats,

            confirmedSeats: session.confirmedSeats,

            availableSeats:
                LiveSessionPolicy.getAvailableSeats(
                    session,
                ),

            status: session.status,

            publishedAt:
                session.publishedAt?.toISOString(),

            startedAt:
                session.startedAt?.toISOString(),

            endedAt:
                session.endedAt?.toISOString(),

            completionStatus: session.completionStatus,

            completionReason: session.completionReason,

            completionValidatedAt:
                session.completionValidatedAt?.toISOString(),

            earningsReleasedAt:
                session.earningsReleasedAt?.toISOString(),

            cancellationReason: session.cancellationReason,

            cancelledAt:
                session.cancelledAt?.toISOString(),

            createdAt:
                session.createdAt.toISOString(),

            updatedAt:
                session.updatedAt.toISOString(),
        };
    }

    static toListDTO(
        result: LiveSessionListResult,
        page: number,
        limit: number,
    ): LiveSessionListResponseDTO {
        return {
            sessions: result.sessions.map(
                (session) => this.toDTO(session),
            ),

            pagination: {
                page,

                limit,

                total: result.total,

                totalPages:
                    Math.ceil(result.total / limit),
            },
        };
    }
}