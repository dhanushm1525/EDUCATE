import { LiveSession } from "../../domain/entities/LiveSession";

import { LiveSessionEditableFields } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { UpdateLiveSessionDTO } from "../dtos/liveSessions/UpdateLiveSessionDTO";

export class LiveSessionUpdateMapper {
    static toEntityUpdate(
        dto: UpdateLiveSessionDTO,
    ): LiveSessionEditableFields {
        const updates: LiveSessionEditableFields = {};

        if (dto.categoryId !== undefined) {
            updates.categoryId =
                dto.categoryId.toLowerCase();
        }

        if (dto.title !== undefined) {
            updates.title = dto.title.trim();
        }

        if (dto.description !== undefined) {
            updates.description =
                dto.description.trim();
        }

        if (dto.language !== undefined) {
            updates.language = dto.language.trim();
        }

        if (dto.objectives !== undefined) {
            updates.objectives =
                dto.objectives.map(
                    (objective) => objective.trim(),
                );
        }

        if (dto.requirements !== undefined) {
            updates.requirements =
                dto.requirements.map(
                    (requirement) => requirement.trim(),
                );
        }

        if (dto.price !== undefined) {
            updates.price = dto.price;
        }

        if (dto.durationMinutes !== undefined) {
            updates.durationMinutes =
                dto.durationMinutes;
        }

        if (dto.maxParticipants !== undefined) {
            updates.maxParticipants =
                dto.maxParticipants;
        }

        return updates;
    }

    static toUpdatedEntity(
        session: LiveSession,
        updates: LiveSessionEditableFields,
    ): LiveSession {
        return {
            ...session,
            ...updates,
        };
    }
}