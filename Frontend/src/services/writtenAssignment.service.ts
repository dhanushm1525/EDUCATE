
import axios from "axios";

import { apiClient } from "./apiClient";
import { API_ROUTES } from "../constants/apiRoutes";

import type {
    WrittenAssignment,
    WrittenAssignmentResponse,
    WrittenAssignmentsByLessonResponse,
    CreateWrittenAssignmentRequest,
    StudentCourseWrittenAssignments,
    StudentCourseWrittenAssignmentsResponse,
    GenerateWrittenAssignmentUploadUrlRequest,
    GenerateWrittenAssignmentUploadUrlResponse,
    ConfirmWrittenAssignmentSubmissionRequest,
    ConfirmWrittenAssignmentSubmissionResponse,
    TeacherWrittenAssignmentSubmission,
    TeacherWrittenAssignmentSubmissionsResponse,
    TeacherWrittenAssignmentDownloadUrlResponse,
    ReviewWrittenAssignmentSubmissionRequest,
    ReviewWrittenAssignmentSubmissionResponse,
    TeacherWrittenAssignmentListItem,
    TeacherWrittenAssignmentsResponse,
} from "../types/writtenAssignment";

export const writtenAssignmentService = {
    // ========================================
    // TEACHER: CREATE AND FETCH ASSIGNMENTS
    // ========================================

    create: async (
        lessonId: string,
        payload: CreateWrittenAssignmentRequest,
    ): Promise<WrittenAssignment> => {
        const response = await apiClient.post<WrittenAssignmentResponse>(
            API_ROUTES.writtenAssignments.byLesson(lessonId),
            payload,
        );

        return response.data.data;
    },

    getByLesson: async (lessonId: string): Promise<WrittenAssignment[]> => {
        const response = await apiClient.get<WrittenAssignmentsByLessonResponse>(
            API_ROUTES.writtenAssignments.byLesson(lessonId),
        );

        return response.data.data;
    },

    getTeacherAssignments: async (): Promise<TeacherWrittenAssignmentListItem[]> => {
        const response =
            await apiClient.get<TeacherWrittenAssignmentsResponse>(
                API_ROUTES.writtenAssignments.teacher.all,
            );

        return response.data.data;
    },

    // ========================================
    // STUDENT: COURSE ASSIGNMENTS
    // ========================================

    getStudentCourseAssignments: async (
        courseId: string,
    ): Promise<StudentCourseWrittenAssignments> => {
        const response =
            await apiClient.get<StudentCourseWrittenAssignmentsResponse>(
                API_ROUTES.writtenAssignments.student.byCourse(courseId),
            );

        return response.data.data;
    },

    // ========================================
    // STUDENT: PDF UPLOAD AND SUBMISSION
    // ========================================

    generateUploadUrl: async (
        writtenAssignmentId: string,
        payload: GenerateWrittenAssignmentUploadUrlRequest,
    ): Promise<GenerateWrittenAssignmentUploadUrlResponse["data"]> => {
        const response =
            await apiClient.post<GenerateWrittenAssignmentUploadUrlResponse>(
                API_ROUTES.writtenAssignments.student.uploadUrl(
                    writtenAssignmentId,
                ),
                payload,
            );

        return response.data.data;
    },

    uploadPdf: async (
        uploadUrl: string,
        file: File,
        onProgress?: (percentage: number) => void,
    ): Promise<void> => {
        await axios.put(uploadUrl, file, {
            headers: {
                "Content-Type": file.type,
            },
            onUploadProgress: (event) => {
                if (event.total) {
                    onProgress?.(
                        Math.round((event.loaded / event.total) * 100),
                    );
                }
            },
        });
    },

    confirmSubmission: async (
        writtenAssignmentId: string,
        payload: ConfirmWrittenAssignmentSubmissionRequest,
    ): Promise<ConfirmWrittenAssignmentSubmissionResponse["data"]> => {
        const response =
            await apiClient.post<ConfirmWrittenAssignmentSubmissionResponse>(
                API_ROUTES.writtenAssignments.student.confirmSubmission(
                    writtenAssignmentId,
                ),
                payload,
            );

        return response.data.data;
    },

    // ========================================
    // TEACHER: VIEW SUBMISSIONS
    // ========================================

    getSubmissions: async (
        writtenAssignmentId: string,
    ): Promise<TeacherWrittenAssignmentSubmission[]> => {
        const response =
            await apiClient.get<TeacherWrittenAssignmentSubmissionsResponse>(
                API_ROUTES.writtenAssignments.teacher.submissions(
                    writtenAssignmentId,
                ),
            );

        return response.data.data;
    },

    // ========================================
    // TEACHER: DOWNLOAD STUDENT PDF
    // ========================================

    generateDownloadUrl: async (
        submissionId: string,
    ): Promise<TeacherWrittenAssignmentDownloadUrlResponse["data"]> => {
        const response =
            await apiClient.get<TeacherWrittenAssignmentDownloadUrlResponse>(
                API_ROUTES.writtenAssignments.teacher.downloadUrl(
                    submissionId,
                ),
            );

        return response.data.data;
    },

    // ========================================
    // TEACHER: REVIEW SUBMISSION
    // ========================================

    reviewSubmission: async (
        submissionId: string,
        payload: ReviewWrittenAssignmentSubmissionRequest,
    ): Promise<ReviewWrittenAssignmentSubmissionResponse["data"]> => {
        const response =
            await apiClient.patch<ReviewWrittenAssignmentSubmissionResponse>(
                API_ROUTES.writtenAssignments.teacher.review(submissionId),
                payload,
            );

        return response.data.data;
    },
};
