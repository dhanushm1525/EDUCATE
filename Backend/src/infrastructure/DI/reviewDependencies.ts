// Use cases
import { CreateReviewUseCase } from "../../application/use-cases/review/CreateReviewUseCase";
import { UpdateReviewUseCase } from "../../application/use-cases/review/UpdateReviewUseCase";
import { DeleteReviewUseCase } from "../../application/use-cases/review/DeleteReviewUseCase";
import { GetCourseReviewsUseCase } from "../../application/use-cases/review/GetCourseReviewsUseCase";
import { GetMyCourseReviewUseCase } from "../../application/use-cases/review/GetMyCourseReviewUseCase";
import { GetAllReviewsUseCase } from "../../application/use-cases/review/GetAllReviewsUseCase";
import { AdminDeleteReviewUseCase } from "../../application/use-cases/review/AdminDeleteReviewUseCase";

// Controllers
import { CreateReviewController } from "../../presentation/controllers/review/CreateReviewController";
import { UpdateReviewController } from "../../presentation/controllers/review/UpdateReviewController";
import { DeleteReviewController } from "../../presentation/controllers/review/DeleteReviewController";
import { GetCourseReviewsController } from "../../presentation/controllers/review/GetCourseReviewsController";
import { GetMyCourseReviewController } from "../../presentation/controllers/review/GetMyCourseReviewController";
import { GetAllReviewsController } from "../../presentation/controllers/review/GetAllReviewsController";
import { AdminDeleteReviewController } from "../../presentation/controllers/review/AdminDeleteReviewController";

// Services
import { StudentCourseAccessService } from "../../application/services/StudentCourseAccessService";
import { MongoReviewTransaction } from "../services/MongoReviewTransaction";

// Repositories
import {
    reviewRepository,
    courseRepository,
    enrollmentRepository,
    userRepository,
} from "./repositoryDependencies";

// ============================================
// SERVICES
// ============================================

const studentCourseAccessService =
    new StudentCourseAccessService(
        courseRepository,
        enrollmentRepository,
    );

const reviewTransaction =
    new MongoReviewTransaction();

// ============================================
// LEARNER USE CASES
// ============================================

const createReviewUseCase =
    new CreateReviewUseCase(
        reviewRepository,
        studentCourseAccessService,
        reviewTransaction,
    );

const updateReviewUseCase =
    new UpdateReviewUseCase(
        reviewRepository,
        studentCourseAccessService,
        reviewTransaction,
    );

const deleteReviewUseCase =
    new DeleteReviewUseCase(
        reviewRepository,
        reviewTransaction,
    );

const getCourseReviewsUseCase =
    new GetCourseReviewsUseCase(
        reviewRepository,
        courseRepository,
        userRepository,
    );

const getMyCourseReviewUseCase =
    new GetMyCourseReviewUseCase(
        reviewRepository,
    );

// ============================================
// ADMIN USE CASES
// ============================================

const getAllReviewsUseCase =
  new GetAllReviewsUseCase(
    reviewRepository,
    userRepository,
    courseRepository,
  );

const adminDeleteReviewUseCase =
    new AdminDeleteReviewUseCase(
        reviewTransaction,
    );

// ============================================
// CONTROLLERS
// ============================================

export const reviewControllers = {
    create: new CreateReviewController(
        createReviewUseCase,
    ),

    update: new UpdateReviewController(
        updateReviewUseCase,
    ),

    delete: new DeleteReviewController(
        deleteReviewUseCase,
    ),

    getByCourse: new GetCourseReviewsController(
        getCourseReviewsUseCase,
    ),

    getMine: new GetMyCourseReviewController(
        getMyCourseReviewUseCase,
    ),

    getAll: new GetAllReviewsController(
        getAllReviewsUseCase,
    ),

    adminDelete: new AdminDeleteReviewController(
        adminDeleteReviewUseCase,
    ),
};