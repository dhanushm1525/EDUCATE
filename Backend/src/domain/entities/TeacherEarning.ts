import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../shared/enums/EarningStatus";

export interface TeacherEarning {
    earningId?: string;

    paymentId: string;

    sourceType: RevenueSourceType;
    sourceId: string;

    teacherId: string;
    learnerId: string;

    // All monetary values are stored in paise.
    grossAmount: number;

    commissionPercentage: number;
    commissionAmount: number;

    teacherAmount: number;

    currency: "INR";

    status: EarningStatus;

    availableAt?: Date;
    reversedAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}