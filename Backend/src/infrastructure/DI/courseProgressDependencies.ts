import { RecordLessonAccessUseCase } from "../../application/use-cases/courseProgress/RecordLessonAccessUseCase";

import { CompleteLessonUseCase } from "../../application/use-cases/courseProgress/CompleteLessonUseCase";

import { GetMyCourseProgressUseCase } from "../../application/use-cases/courseProgress/GetMyCourseProgressUseCase";

import { SaveVideoProgressUseCase } from "../../application/use-cases/courseProgress/SaveVideoProgressUseCase";

import { RecordLessonAccessController } from "../../presentation/controllers/courseProgress/RecordLessonAccessController";

import { CompleteLessonController } from "../../presentation/controllers/courseProgress/CompleteLessonController";

import { GetMyCourseProgressController } from "../../presentation/controllers/courseProgress/GetMyCourseProgressController";

import { SaveVideoProgressController } from "../../presentation/controllers/courseProgress/SaveVideoProgressController";

import { CertificateIssuanceService } from "../../application/services/CertificateIssuanceService";

import { logger } from "../services/logger";

import {
  courseProgressRepository,
  enrollmentRepository,
  courseRepository,
  chapterRepository,
  lessonRepository,
  assignmentRepository,
  writtenAssignmentRepository,
  assignmentSubmissionRepository,
  certificateRepository,
  userRepository,
} from "./repositoryDependencies";

// ============================================
// GET COURSE PROGRESS USE CASE
// ============================================

export const getMyCourseProgressUseCase =
  new GetMyCourseProgressUseCase(
    courseProgressRepository,

    enrollmentRepository,

    courseRepository,

    chapterRepository,

    lessonRepository,

    assignmentRepository,

    writtenAssignmentRepository,

    assignmentSubmissionRepository,
  );

// ============================================
// CERTIFICATE ISSUANCE SERVICE
// ============================================

export const certificateIssuanceService =
  new CertificateIssuanceService(
    certificateRepository,

    userRepository,

    getMyCourseProgressUseCase,

    logger,
  );

// ============================================
// RECORD LESSON ACCESS USE CASE
// ============================================

const recordLessonAccessUseCase =
  new RecordLessonAccessUseCase(
    courseProgressRepository,

    enrollmentRepository,

    chapterRepository,

    lessonRepository,
  );

// ============================================
// COMPLETE LESSON USE CASE
// ============================================

const completeLessonUseCase =
  new CompleteLessonUseCase(
    courseProgressRepository,

    enrollmentRepository,

    chapterRepository,

    lessonRepository,

    certificateIssuanceService,
  );

// ============================================
// SAVE VIDEO PROGRESS USE CASE
// ============================================

const saveVideoProgressUseCase =
  new SaveVideoProgressUseCase(
    courseProgressRepository,

    enrollmentRepository,

    chapterRepository,

    lessonRepository,
  );

// ============================================
// COURSE PROGRESS CONTROLLERS
// ============================================

export const courseProgressControllers = {
  recordAccess:
    new RecordLessonAccessController(
      recordLessonAccessUseCase,
    ),

  completeLesson:
    new CompleteLessonController(
      completeLessonUseCase,
    ),

  getMine:
    new GetMyCourseProgressController(
      getMyCourseProgressUseCase,
    ),

  saveVideoProgress:
    new SaveVideoProgressController(
      saveVideoProgressUseCase,
    ),
};