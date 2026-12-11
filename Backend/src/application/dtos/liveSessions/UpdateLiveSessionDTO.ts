export interface UpdateLiveSessionDTO {
    categoryId?: string;

    title?: string;

    description?: string;

    language?: string;

    objectives?: string[];

    requirements?: string[];

    price?: number;

    scheduledStartAt?: string;

    durationMinutes?: number;

    maxParticipants?: number;
}