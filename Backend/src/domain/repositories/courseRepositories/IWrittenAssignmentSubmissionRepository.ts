import { WrittenAssignmentSubmission, WrittenAssignmentSubmissionStatus, } from "../../entities/WrittenAssignmentSubmission";


export interface IWrittenAssignmentSubmissionRepository {
    create(
        submission: WrittenAssignmentSubmission
    ): Promise<WrittenAssignmentSubmission>;

    findById(submissionId: string): Promise<WrittenAssignmentSubmission | null>;

    findByAssignmentAndUser(
        writtenAssignmentId: string,
        userId: string
    ): Promise<WrittenAssignmentSubmission | null>;

    findByAssignmentId(
        writtenAssignmentId: string
    ): Promise<WrittenAssignmentSubmission[]>;

    findByUserId(
        userId: string
    ): Promise<WrittenAssignmentSubmission[]>;

    update(
        submissionId: string,
        submission: Partial<WrittenAssignmentSubmission>
    ): Promise<WrittenAssignmentSubmission | null>;


    review(
        submissionId: string,
        expectedFileKey: string,
        review: {
            marksAwarded: number;
            teacherFeedback: string;
            status: WrittenAssignmentSubmissionStatus;
            reviewedAt: Date;
            gradedBy: string;
        },
    ): Promise<WrittenAssignmentSubmission | null>;


    delete(submissionId: string): Promise<boolean>;

    resubmit(
        submissionId: string,
        fileKey: string,
        submittedAt: Date,
    ): Promise<WrittenAssignmentSubmission | null>;
}