
import { CreateWrittenAssignmentUseCase } from "../../application/use-cases/writtenAssignment/CreateWrittenAssignmentUseCase";
import { CreateWrittenAssignmentController } from "../../presentation/controllers/writtenAssignment/CreateWrittenAssignmentController";

import { DefaultCourseStatusPolicy } from "../../domain/policies/CourseStatusPolicy";

import {
    writtenAssignmentRepository,
    lessonRepository,
    chapterRepository,
    courseRepository,
} from "./repositoryDependencies";

import { GetWrittenAssignmentsByLessonUseCase } from "../../application/use-cases/writtenAssignment/GetWrittenAssignmentsByLessonUseCase";
import { GetWrittenAssignmentsByLessonController } from "../../presentation/controllers/writtenAssignment/GetWrittenAssignmentsByLessonController";

import { MongoObjectIdValidator } from "../services/MongoObjectIdValidator";

import { GetStudentCourseWrittenAssignmentsUseCase } from "../../application/use-cases/writtenAssignment/GetStudentCourseWrittenAssignmentsUseCase";

import { GetStudentCourseWrittenAssignmentsController } from "../../presentation/controllers/writtenAssignment/GetStudentCourseWrittenAssignmentsController";

import { StudentCourseAccessService } from "../../application/services/StudentCourseAccessService";

import { enrollmentRepository } from "./repositoryDependencies";

import { GenerateWrittenAssignmentUploadUrlUseCase } from "../../application/use-cases/writtenAssignment/GenerateWrittenAssignmentUploadUrlUseCase";

import { S3WrittenAssignmentFileKeyPolicy } from "../services/WrittenAssignmentFileKeyPolicy";

import { s3StorageService } from "./storageDependencies";

import { GenerateWrittenAssignmentUploadUrlController } from "../../presentation/controllers/writtenAssignment/GenerateWrittenAssignmentUploadUrlController";


// ============================================
// SERVICE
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
    );

const generateWrittenAssignmentUploadUrlUseCase =
    new GenerateWrittenAssignmentUploadUrlUseCase(
        writtenAssignmentRepository,
        lessonRepository,
        chapterRepository,
        studentCourseAccessService,
        s3StorageService,
        writtenAssignmentFileKeyPolicy,
    );

// ============================================
// CONTROLLERS
// ============================================

const identifierValidator = new MongoObjectIdValidator();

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