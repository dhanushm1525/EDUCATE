import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionDocument } from "../database/models/LiveSessionModel";

import { LiveSessionEditableFields } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

export class LiveSessionPersistenceMapper {
    static toDomain(
        document: LiveSessionDocument,
    ): LiveSession {
        return {
            liveSessionId: document._id.toString(),

            teacherId: document.teacherId.toString(),

            categoryId: document.categoryId.toString(),

            title: document.title,

            description: document.description,

            thumbnailKey: document.thumbnailKey,

            language: document.language,

            objectives: [...(document.objectives ?? [])],

            requirements: [...(document.requirements ?? [])],

            price: document.price,

            currency: document.currency,

            scheduledStartAt: document.scheduledStartAt,

            scheduledEndAt: document.scheduledEndAt,

            durationMinutes: document.durationMinutes,

            maxParticipants: document.maxParticipants,

            reservedSeats: document.reservedSeats,

            confirmedSeats: document.confirmedSeats,

            status: document.status,

            roomName: document.roomName,

            publishedAt: document.publishedAt,

            startedAt: document.startedAt,

            endedAt: document.endedAt,

            completionStatus: document.completionStatus,

            completionReason: document.completionReason,

            completionValidatedAt:
                document.completionValidatedAt,

            completionReviewedBy:
                document.completionReviewedBy?.toString(),

            earningsReleasedAt:
                document.earningsReleasedAt,

            cancellationReason:
                document.cancellationReason,

            cancelledAt: document.cancelledAt,

            cancelledBy:
                document.cancelledBy?.toString(),

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(session: LiveSession) {
        return {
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

            scheduledStartAt: session.scheduledStartAt,

            scheduledEndAt: session.scheduledEndAt,

            durationMinutes: session.durationMinutes,

            maxParticipants: session.maxParticipants,

            reservedSeats: session.reservedSeats,

            confirmedSeats: session.confirmedSeats,

            status: session.status,

            roomName: session.roomName,

            publishedAt: session.publishedAt,

            startedAt: session.startedAt,

            endedAt: session.endedAt,

            completionStatus: session.completionStatus,

            completionReason: session.completionReason,

            completionValidatedAt:
                session.completionValidatedAt,

            completionReviewedBy:
                session.completionReviewedBy,

            earningsReleasedAt:
                session.earningsReleasedAt,

            cancellationReason:
                session.cancellationReason,

            cancelledAt: session.cancelledAt,

            cancelledBy: session.cancelledBy,
        };
    }

    static toPersistenceUpdate(
        updates: LiveSessionEditableFields,
    ): LiveSessionEditableFields {
        const updateData: LiveSessionEditableFields = {};

        if (updates.categoryId !== undefined) {
            updateData.categoryId = updates.categoryId;
        }

        if (updates.title !== undefined) {
            updateData.title = updates.title;
        }

        if (updates.description !== undefined) {
            updateData.description = updates.description;
        }

        if (updates.thumbnailKey !== undefined) {
            updateData.thumbnailKey = updates.thumbnailKey;
        }

        if (updates.language !== undefined) {
            updateData.language = updates.language;
        }

        if (updates.objectives !== undefined) {
            updateData.objectives = [...updates.objectives];
        }

        if (updates.requirements !== undefined) {
            updateData.requirements = [...updates.requirements];
        }

        if (updates.price !== undefined) {
            updateData.price = updates.price;
        }

        if (updates.scheduledStartAt !== undefined) {
            updateData.scheduledStartAt =
                updates.scheduledStartAt;
        }

        if (updates.scheduledEndAt !== undefined) {
            updateData.scheduledEndAt =
                updates.scheduledEndAt;
        }

        if (updates.durationMinutes !== undefined) {
            updateData.durationMinutes =
                updates.durationMinutes;
        }

        if (updates.maxParticipants !== undefined) {
            updateData.maxParticipants =
                updates.maxParticipants;
        }

        return updateData;
    }
}