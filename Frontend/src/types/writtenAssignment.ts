
export type WrittenAssignmentSubmissionStatus =
  | "SUBMITTED"
  | "NEEDS_REVISION"
  | "APPROVED";

// ========================================
// WRITTEN ASSIGNMENT
// ========================================

export interface WrittenAssignment {
  writtenAssignmentId: string;
  lessonId: string;
  title: string;
  description?: string;
  maxMarks: number;
  dueDate?: string | null;
  isRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWrittenAssignmentRequest {
  title: string;
  description?: string;
  maxMarks: number;
  dueDate?: string | null;
  isRequired?: boolean;
}

export interface WrittenAssignmentResponse {
  success: boolean;
  message: string;
  data: WrittenAssignment;
}

export interface WrittenAssignmentsByLessonResponse {
  success: boolean;
  message: string;
  data: WrittenAssignment[];
}

// ========================================
// TEACHER: ALL WRITTEN ASSIGNMENTS
// ========================================

export interface TeacherWrittenAssignmentListItem {
  assignment: WrittenAssignment;
  courseId: string;
  courseTitle: string;
  chapterId: string;
  chapterTitle: string;
  lessonId: string;
  lessonTitle: string;
  totalSubmissions: number;
  pendingSubmissions: number;
  revisionSubmissions: number;
  approvedSubmissions: number;
}

export interface TeacherWrittenAssignmentsResponse {
  success: boolean;
  message: string;
  data: TeacherWrittenAssignmentListItem[];
}

// ========================================
// STUDENT COURSE ASSIGNMENTS
// ========================================

export interface StudentWrittenAssignment {
  writtenAssignmentId: string;
  lessonId: string;
  title: string;
  description?: string;
  maxMarks: number;
  dueDate?: string | null;
  isRequired: boolean;
  submission?: StudentWrittenAssignmentSubmission;
}

export interface StudentLessonWrittenAssignments {
  lessonId: string;
  lessonTitle: string;
  assignments: StudentWrittenAssignment[];
}

export interface StudentChapterWrittenAssignments {
  chapterId: string;
  chapterTitle: string;
  lessons: StudentLessonWrittenAssignments[];
}

export interface StudentCourseWrittenAssignments {
  courseId: string;
  courseTitle: string;
  chapters: StudentChapterWrittenAssignments[];
}

export interface StudentCourseWrittenAssignmentsResponse {
  success: boolean;
  message: string;
  data: StudentCourseWrittenAssignments;
}

// ========================================
// PDF UPLOAD
// ========================================

export interface GenerateWrittenAssignmentUploadUrlRequest {
  fileName: string;
  contentType: "application/pdf";
}

export interface GenerateWrittenAssignmentUploadUrlResponse {
  success: boolean;
  message: string;
  data: {
    uploadUrl: string;
    fileKey: string;
    expiresIn: number;
  };
}

export interface ConfirmWrittenAssignmentSubmissionRequest {
  fileKey: string;
}

export interface WrittenAssignmentSubmission {
  submissionId?: string;
  writtenAssignmentId: string;
  userId: string;
  fileKey: string;
  status: WrittenAssignmentSubmissionStatus;
  marksAwarded?: number;
  teacherFeedback?: string;
  submittedAt: string;
  reviewedAt?: string;
  gradedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConfirmWrittenAssignmentSubmissionResponse {
  success: boolean;
  message: string;
  data: WrittenAssignmentSubmission;
}

// ========================================
// TEACHER SUBMISSIONS
// ========================================

export interface TeacherWrittenAssignmentStudent {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
}

export interface TeacherWrittenAssignmentSubmission {
  submissionId: string;
  writtenAssignmentId: string;
  student: TeacherWrittenAssignmentStudent;
  status: WrittenAssignmentSubmissionStatus;
  submittedAt: string;
  reviewedAt?: string;
  marksAwarded?: number;
  maxMarks: number;
  teacherFeedback?: string;
}

export interface TeacherWrittenAssignmentSubmissionsResponse {
  success: boolean;
  message: string;
  data: TeacherWrittenAssignmentSubmission[];
}

// ========================================
// TEACHER PDF DOWNLOAD
// ========================================

export interface TeacherWrittenAssignmentDownloadUrlResponse {
  success: boolean;
  message: string;
  data: {
    downloadUrl: string;
    expiresIn: number;
  };
}

// ========================================
// TEACHER REVIEW
// ========================================

export interface ReviewWrittenAssignmentSubmissionRequest {
  marksAwarded: number;
  teacherFeedback: string;
  decision: "APPROVED" | "NEEDS_REVISION";
}

export interface ReviewWrittenAssignmentSubmissionResponse {
  success: boolean;
  message: string;
  data: WrittenAssignmentSubmission;
}


export interface StudentWrittenAssignmentSubmission {
  submissionId?: string;
  status: WrittenAssignmentSubmissionStatus;
  submittedAt: string;
  reviewedAt?: string;
  marksAwarded?: number;
  teacherFeedback?: string;
}