import { GetPublishedLiveSessionsDTO } from "../dtos/liveSessions/GetPublishedLiveSessionsDTO";

import { PublicLiveSessionQuery } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

export class GetPublishedLiveSessionsMapper {

    static toQuery(
        dto: GetPublishedLiveSessionsDTO,
    ): PublicLiveSessionQuery {

        return {
            page: dto.page,

            limit: dto.limit,

            search:
                dto.search?.trim() || undefined,

            categoryId:
                dto.categoryId?.toLowerCase(),

            language:
                dto.language?.trim() || undefined,

            minPrice: dto.minPrice,

            maxPrice: dto.maxPrice,

            scheduledFrom:
                dto.scheduledFrom
                    ? new Date(dto.scheduledFrom)
                    : undefined,

            scheduledTo:
                dto.scheduledTo
                    ? new Date(dto.scheduledTo)
                    : undefined,

            availableSeatsOnly:
                dto.availableSeatsOnly ?? false,

            sortBy:
                dto.sortBy ?? "upcoming",
        };
    }
}