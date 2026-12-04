
import { CreateWrittenAssignmentUseCase } from "../../application/use-cases/writtenAssignment/CreateWrittenAssignmentUseCase";
import { CreateWrittenAssignmentController } from "../../presentation/controllers/writtenAssignment/CreateWrittenAssignmentController";

import { DefaultCourseStatusPolicy } from "../../domain/policies/CourseStatusPolicy";

import {
    writtenAssignmentRepository,
    writtenAssignmentSubmissionRepository,
    lessonRepository,
    chapterRepository,
    courseRepository,
    enrollmentRepository,
    courseProgressRepository,
    userRepository,
} from "./repositoryDependencies";

import { GetWrittenAssignmentsByLessonUseCase } from "../../application/use-cases/writtenAssignment/GetWrittenAssignmentsByLessonUseCase";
import { GetWrittenAssignmentsByLessonController } from "../../presentation/controllers/writtenAssignment/GetWrittenAssignmentsByLessonController";

import { MongoObjectIdValidator } from "../services/MongoObjectIdValidator";

import { GetStudentCourseWrittenAssignmentsUseCase } from "../../application/use-cases/writtenAssignment/GetStudentCourseWrittenAssignmentsUseCase";
import { GetStudentCourseWrittenAssignmentsController } from "../../presentation/controllers/writtenAssignment/GetStudentCourseWrittenAssignmentsController";

import { StudentCourseAccessService } from "../../application/services/StudentCourseAccessService";

import { GenerateWrittenAssignmentUploadUrlUseCase } from "../../application/use-cases/writtenAssignment/GenerateWrittenAssignmentUploadUrlUseCase";
import { GenerateWrittenAssignmentUploadUrlController } from "../../presentation/controllers/writtenAssignment/GenerateWrittenAssignmentUploadUrlController";

import { S3WrittenAssignmentFileKeyPolicy } from "../services/WrittenAssignmentFileKeyPolicy";
import { s3StorageService } from "./storageDependencies";

import { ConfirmWrittenAssignmentSubmissionUseCase } from "../../application/use-cases/writtenAssignment/ConfirmWrittenAssignmentSubmissionUseCase";
import { ConfirmWrittenAssignmentSubmissionController } from "../../presentation/controllers/writtenAssignment/ConfirmWrittenAssignmentSubmissionController";

import { ReviewWrittenAssignmentSubmissionUseCase } from "../../application/use-cases/writtenAssignment/ReviewWrittenAssignmentSubmissionUseCase";
import { ReviewWrittenAssignmentSubmissionController } from "../../presentation/controllers/writtenAssignment/ReviewWrittenAssignmentSubmissionController";

import { GetTeacherWrittenAssignmentSubmissionsUseCase } from "../../application/use-cases/writtenAssignment/GetTeacherWrittenAssignmentSubmissionsUseCase";
import { GetTeacherWrittenAssignmentSubmissionsController } from "../../presentation/controllers/writtenAssignment/GetTeacherWrittenAssignmentSubmissionsController";

import { GenerateTeacherWrittenAssignmentDownloadUrlUseCase } from "../../application/use-cases/writtenAssignment/GenerateTeacherWrittenAssignmentDownloadUrlUseCase";
import { GenerateTeacherWrittenAssignmentDownloadUrlController } from "../../presentation/controllers/writtenAssignment/GenerateTeacherWrittenAssignmentDownloadUrlController";

import { GetTeacherWrittenAssignmentsUseCase } from "../../application/use-cases/writtenAssignment/GetTeacherWrittenAssignmentsUseCase";
import { GetTeacherWrittenAssignmentsController } from "../../presentation/controllers/writtenAssignment/GetTeacherWrittenAssignmentsController";

// ============================================
// SERVICES
// ============================================

const studentCourseAccessService = new StudentCourseAccessService(
    courseRepository,
    enrollmentRepository,
);

// ============================================
// POLICIES
// ============================================

const courseStatusPolicy = new DefaultCourseStatusPolicy();
const writtenAssignmentFileKeyPolicy = new S3WrittenAssignmentFileKeyPolicy();
const identifierValidator = new MongoObjectIdValidator();

// ============================================
// USE CASES
// ============================================

const createWrittenAssignmentUseCase = new CreateWrittenAssignmentUseCase(
    writtenAssignmentRepository,
    lessonRepository,
    chapterRepository,
    courseRepository,
    courseStatusPolicy,
);

const getWrittenAssignmentsByLessonUseCase =
    new GetWrittenAssignmentsByLessonUseCase(
        writtenAssignmentRepository,
        lessonRepository,
        chapterRepository,
        courseRepository,
    );

const getStudentCourseWrittenAssignmentsUseCase =
    new GetStudentCourseWrittenAssignmentsUseCase(
        studentCourseAccessService,
        chapterRepository,
        lessonRepository,
        writtenAssignmentRepository,
        writtenAssignmentSubmissionRepository,
    );

const generateWrittenAssignmentUploadUrlUseCase =
    new GenerateWrittenAssignmentUploadUrlUseCase(
        writtenAssignmentRepository,
        writtenAssignmentSubmissionRepository,
        lessonRepository,
        chapterRepository,
        studentCourseAccessService,
        s3StorageService,
        writtenAssignmentFileKeyPolicy,
    );

const confirmWrittenAssignmentSubmissionUseCase =
    new ConfirmWrittenAssignmentSubmissionUseCase(
        writtenAssignmentRepository,
        lessonRepository,
        chapterRepository,
        writtenAssignmentSubmissionRepository,
        studentCourseAccessService,
        s3StorageService,
        writtenAssignmentFileKeyPolicy,
    );

const reviewWrittenAssignmentSubmissionUseCase =
    new ReviewWrittenAssignmentSubmissionUseCase(
        writtenAssignmentSubmissionRepository,
        writtenAssignmentRepository,
        lessonRepository,
        chapterRepository,
        courseRepository,
        enrollmentRepository,
        courseProgressRepository,
    );

const getTeacherWrittenAssignmentSubmissionsUseCase =
    new GetTeacherWrittenAssignmentSubmissionsUseCase(
        writtenAssignmentRepository,
        writtenAssignmentSubmissionRepository,
        lessonRepository,
        chapterRepository,
        courseRepository,
        userRepository,
    );

const generateTeacherWrittenAssignmentDownloadUrlUseCase =
    new GenerateTeacherWrittenAssignmentDownloadUrlUseCase(
        writtenAssignmentSubmissionRepository,
        writtenAssignmentRepository,
        lessonRepository,
        chapterRepository,
        courseRepository,
        s3StorageService,
    );

const getTeacherWrittenAssignmentsUseCase =
    new GetTeacherWrittenAssignmentsUseCase(
        courseRepository,
        chapterRepository,
        lessonRepository,
        writtenAssignmentRepository,
        writtenAssignmentSubmissionRepository,
    );

// ============================================
// CONTROLLERS
// ============================================

export const createWrittenAssignmentController =
    new CreateWrittenAssignmentController(
        createWrittenAssignmentUseCase,
        identifierValidator,
    );

export const getWrittenAssignmentsByLessonController =
    new GetWrittenAssignmentsByLessonController(
        getWrittenAssignmentsByLessonUseCase,
        identifierValidator,
    );

export const getStudentCourseWrittenAssignmentsController =
    new GetStudentCourseWrittenAssignmentsController(
        getStudentCourseWrittenAssignmentsUseCase,
        identifierValidator,
    );

export const generateWrittenAssignmentUploadUrlController =
    new GenerateWrittenAssignmentUploadUrlController(
        generateWrittenAssignmentUploadUrlUseCase,
        identifierValidator,
    );

export const confirmWrittenAssignmentSubmissionController =
    new ConfirmWrittenAssignmentSubmissionController(
        confirmWrittenAssignmentSubmissionUseCase,
        identifierValidator,
    );

export const reviewWrittenAssignmentSubmissionController =
    new ReviewWrittenAssignmentSubmissionController(
        reviewWrittenAssignmentSubmissionUseCase,
        identifierValidator,
    );

export const getTeacherWrittenAssignmentSubmissionsController =
    new GetTeacherWrittenAssignmentSubmissionsController(
        getTeacherWrittenAssignmentSubmissionsUseCase,
        identifierValidator,
    );

export const generateTeacherWrittenAssignmentDownloadUrlController =
    new GenerateTeacherWrittenAssignmentDownloadUrlController(
        generateTeacherWrittenAssignmentDownloadUrlUseCase,
        identifierValidator,
    );


export const getTeacherWrittenAssignmentsController =
    new GetTeacherWrittenAssignmentsController(
        getTeacherWrittenAssignmentsUseCase,
    );