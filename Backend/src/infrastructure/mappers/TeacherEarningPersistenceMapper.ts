import { TeacherEarning } from "../../domain/entities/TeacherEarning";

import { TeacherEarningDocument } from "../database/models/TeacherEarningModel";

export class TeacherEarningPersistenceMapper {

    static toDomain(
        document: TeacherEarningDocument,
    ): TeacherEarning {
        return {
            earningId: document._id.toString(),

            paymentId: document.paymentId.toString(),

            sourceType: document.sourceType,
            sourceId: document.sourceId.toString(),

            teacherId: document.teacherId.toString(),
            learnerId: document.learnerId.toString(),

            grossAmount: document.grossAmount,

            commissionPercentage:
                document.commissionPercentage,

            commissionAmount:
                document.commissionAmount,

            teacherAmount: document.teacherAmount,

            currency: document.currency,

            status: document.status,

            availableAt: document.availableAt,
            reversedAt: document.reversedAt,

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistence(earning: TeacherEarning) {
        return {
            paymentId: earning.paymentId,

            sourceType: earning.sourceType,
            sourceId: earning.sourceId,

            teacherId: earning.teacherId,
            learnerId: earning.learnerId,

            grossAmount: earning.grossAmount,

            commissionPercentage:
                earning.commissionPercentage,

            commissionAmount:
                earning.commissionAmount,

            teacherAmount: earning.teacherAmount,

            currency: earning.currency,

            status: earning.status,

            availableAt: earning.availableAt,
            reversedAt: earning.reversedAt,
        };
    }
}