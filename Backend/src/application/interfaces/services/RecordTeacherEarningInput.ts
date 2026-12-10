import { RevenueSourceType } from "../../../shared/enums/RevenueSourceType";
import { EarningStatus } from "../../../shared/enums/EarningStatus";

export interface RecordTeacherEarningInput {
    paymentId: string;

    sourceType: RevenueSourceType;
    sourceId: string;

    teacherId: string;
    learnerId: string;

    grossAmount: number;
    currency: string;

    status:
        | EarningStatus.PENDING
        | EarningStatus.AVAILABLE;
}