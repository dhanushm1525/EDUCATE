export interface GetPublishedLiveSessionsDTO {

    page: number;

    limit: number;

    search?: string;

    categoryId?: string;

    language?: string;

    minPrice?: number;

    maxPrice?: number;

    scheduledFrom?: string;

    scheduledTo?: string;

    availableSeatsOnly?: boolean;

    sortBy?:
        | "upcoming"
        | "price_asc"
        | "price_desc";
}