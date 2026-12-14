export enum WrittenAssignmentSubmissionStatus {
  SUBMITTED = "SUBMITTED",
  NEEDS_REVISION = "NEEDS_REVISION",
  APPROVED = "APPROVED",
}

export interface WrittenAssignmentSubmission {
  submissionId?: string;

  writtenAssignmentId: string;
  userId: string;

  // S3 key of the student's current PDF.
  fileKey: string;

  status: WrittenAssignmentSubmissionStatus;

  marksAwarded?: number;
  teacherFeedback?: string;

  submittedAt: Date;
  reviewedAt?: Date;

  gradedBy?: string;

  createdAt: Date;
  updatedAt: Date;
}
