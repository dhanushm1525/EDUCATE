import { LiveSessionStatus } from "../../../shared/enums/LiveSessionStatus";

import { LiveSessionCompletionStatus } from "../../../shared/enums/LiveSessionCompletionStatus";

import { LiveSessionResponseDTO } from "./LiveSessionResponseDTO";

export interface GetTeacherLiveSessionsDTO {
    page: number;

    limit: number;

    search?: string;

    categoryId?: string;

    status?: LiveSessionStatus;

    completionStatus?: LiveSessionCompletionStatus;

    scheduledFrom?: string;

    scheduledTo?: string;
}

export interface LiveSessionPaginationDTO {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
}

export interface LiveSessionListResponseDTO {
    sessions: LiveSessionResponseDTO[];

    pagination: LiveSessionPaginationDTO;
}