export interface CreateLiveSessionDTO {
    categoryId: string;

    title: string;

    description: string;

    language: string;

    objectives?: string[];

    requirements?: string[];

    // Amount in paise.
    price: number;

    scheduledStartAt: string;

    durationMinutes: number;

    maxParticipants: number;
}