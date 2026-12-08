import { EnrollInCourseUseCase } from "../../application/use-cases/enrollment/EnrollInCourseUseCase";

import { EnrollInCourseController } from "../../presentation/controllers/enrollment/EnrollInCourseController";

import {
  enrollmentRepository,
  courseRepository,
} from "./repositoryDependencies";

import { GetMyEnrolledCoursesUseCase } from "../../application/use-cases/enrollment/GetMyEnrolledCoursesUseCase";

import { GetMyEnrolledCoursesController } from "../../presentation/controllers/enrollment/GetMyEnrolledCoursesController";

import { MongoFreeEnrollmentTransaction } from "../services/MongoFreeEnrollmentTransaction";

import { courseResponseService } from "./courseDependencies";

// ============================================
// FREE ENROLLMENT TRANSACTION
// ============================================

export const freeEnrollmentTransaction =
  new MongoFreeEnrollmentTransaction();

// ============================================
// ENROLL IN COURSE
// ============================================

export const enrollInCourseUseCase =
  new EnrollInCourseUseCase(
    enrollmentRepository,
    courseRepository,
    freeEnrollmentTransaction,
  );

export const enrollInCourseController =
  new EnrollInCourseController(
    enrollInCourseUseCase,
  );

// ============================================
// GET MY ENROLLED COURSES
// ============================================

export const getMyEnrolledCoursesUseCase =
  new GetMyEnrolledCoursesUseCase(
    enrollmentRepository,
    courseRepository,
  );

export const getMyEnrolledCoursesController =
  new GetMyEnrolledCoursesController(
    getMyEnrolledCoursesUseCase,
    courseResponseService,
  );