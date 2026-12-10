import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../../shared/enums/EarningStatus";

import {
    FinancePaginationDTO,
    FinancePaginationInput,
} from "./FinancePaginationDTO";

export interface TeacherEarningsInput
    extends FinancePaginationInput {

    sourceType?: RevenueSourceType;
    status?: EarningStatus;
}

export interface AdminEarningsInput
    extends TeacherEarningsInput {

    teacherId?: string;
}

export interface TeacherEarningResponseDTO {
    earningId: string;

    paymentId: string;

    sourceType: RevenueSourceType;
    sourceId: string;

    teacherId: string;
    learnerId: string;

    grossAmount: number;

    commissionPercentage: number;
    commissionAmount: number;

    teacherAmount: number;

    currency: "INR";

    status: EarningStatus;

    availableAt?: string;
    reversedAt?: string;

    createdAt: string;
    updatedAt: string;
}

export interface TeacherEarningsResponseDTO {
    earnings: TeacherEarningResponseDTO[];

    pagination: FinancePaginationDTO;
}