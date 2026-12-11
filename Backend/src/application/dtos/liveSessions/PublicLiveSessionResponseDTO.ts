import { LiveSessionPaginationDTO } from "./LiveSessionListDTO";

export interface PublicLiveSessionTeacherDTO {

    teacherId: string;

    firstName: string;

    lastName: string;

    profileImageUrl: string | null;
}

export interface PublicLiveSessionCategoryDTO {

    categoryId: string;

    name: string;
}

export interface PublicLiveSessionResponseDTO {

    liveSessionId: string;

    teacherId: string;

    categoryId: string;

    teacher: PublicLiveSessionTeacherDTO | null;

    category: PublicLiveSessionCategoryDTO | null;

    title: string;

    description: string;

    thumbnailUrl: string | null;

    language: string;

    objectives: string[];

    requirements: string[];

    price: number;

    currency: "INR";

    scheduledStartAt: string;

    scheduledEndAt: string;

    durationMinutes: number;

    maxParticipants: number;

    availableSeats: number;

    isSoldOut: boolean;
}

export interface PublicLiveSessionListResponseDTO {

    sessions: PublicLiveSessionResponseDTO[];

    pagination: LiveSessionPaginationDTO;
}