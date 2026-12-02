import { WrittenAssignmentSubmission } from "../../domain/entities/WrittenAssignmentSubmission";

import { WrittenAssignmentSubmissionDocument } from "../database/models/WrittenAssignmentSubmissionModel";

export class WrittenAssignmentSubmissionPersistenceMapper {
    static toPersistence(submission: WrittenAssignmentSubmission) {
        return {
            writtenAssignmentId: submission.writtenAssignmentId,
            userId: submission.userId,

            fileKey: submission.fileKey,
            status: submission.status,

            marksAwarded: submission.marksAwarded,
            teacherFeedback: submission.teacherFeedback,

            submittedAt: submission.submittedAt,
            reviewedAt: submission.reviewedAt,

            gradedBy: submission.gradedBy,
        };
    }

    static toDomain(
        document: WrittenAssignmentSubmissionDocument,
    ): WrittenAssignmentSubmission {
        return {
            submissionId: document._id.toString(),

            writtenAssignmentId: document.writtenAssignmentId.toString(),
            userId: document.userId.toString(),

            fileKey: document.fileKey,
            status: document.status,

            marksAwarded: document.marksAwarded,
            teacherFeedback: document.teacherFeedback,

            submittedAt: document.submittedAt,
            reviewedAt: document.reviewedAt,

            gradedBy: document.gradedBy?.toString(),

            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    static toPersistenceUpdate(
        submission: Partial<WrittenAssignmentSubmission>,
    ) {
        return {
            ...(submission.writtenAssignmentId !== undefined && {
                writtenAssignmentId: submission.writtenAssignmentId,
            }),

            ...(submission.userId !== undefined && {
                userId: submission.userId,
            }),

            ...(submission.fileKey !== undefined && {
                fileKey: submission.fileKey,
            }),

            ...(submission.status !== undefined && {
                status: submission.status,
            }),

            ...(submission.marksAwarded !== undefined && {
                marksAwarded: submission.marksAwarded,
            }),

            ...(submission.teacherFeedback !== undefined && {
                teacherFeedback: submission.teacherFeedback,
            }),

            ...(submission.submittedAt !== undefined && {
                submittedAt: submission.submittedAt,
            }),

            ...(submission.reviewedAt !== undefined && {
                reviewedAt: submission.reviewedAt,
            }),

            ...(submission.gradedBy !== undefined && {
                gradedBy: submission.gradedBy,
            }),
        };
    }
}