
import { WrittenAssignmentSubmission } from "../../domain/entities/WrittenAssignmentSubmission";
import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";
import { User } from "../../domain/entities/User";

import { TeacherWrittenAssignmentSubmissionDTO } from "../dtos/writtenAssignment/TeacherWrittenAssignmentSubmissionDTO";

export class TeacherWrittenAssignmentSubmissionMapper {
    static toDTO(
        submission: WrittenAssignmentSubmission,
        assignment: WrittenAssignment,
        student: User,
    ): TeacherWrittenAssignmentSubmissionDTO {

        if (!submission.submissionId) {
            throw new Error("Written assignment submission ID is missing");
        }

        return {
            submissionId: submission.submissionId,
            writtenAssignmentId: submission.writtenAssignmentId,

            student: {
                userId: submission.userId,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email,
                avatar: student.avatar,
            },

            status: submission.status,

            submittedAt: submission.submittedAt,
            reviewedAt: submission.reviewedAt,

            marksAwarded: submission.marksAwarded,
            maxMarks: assignment.maxMarks,

            teacherFeedback: submission.teacherFeedback,
        };
    }
}
