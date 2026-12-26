import {
    liveSessionRepository,
    liveSessionBookingRepository,
    categoryRepository,
    userRepository,
    paymentRepository,
    liveSessionCheckoutIntentRepository,
    liveSessionAttendanceRepository,
} from "./repositoryDependencies";

import { studentWalletMutationTransaction } from "./studentWalletDependencies";

import { s3StorageService } from "./storageDependencies";

import {
    paymentGateway,
    paymentReconciliationGateway,
    paymentRefundGateway,
    teacherEarningTransaction,
} from "./paymentDependencies";

import { env } from "../config/env";

import { logger } from "../services/logger";

// ============================================
// DOMAIN POLICIES
// ============================================

import { DefaultLiveSessionStatusPolicy } from "../../domain/policies/LiveSessionStatusPolicy";

// ============================================
// APPLICATION SERVICES
// ============================================

import { LiveSessionValidationService } from "../../application/services/LiveSessionValidationService";

import { PublicLiveSessionResponseService } from "../../application/services/PublicLiveSessionResponseService";

import { LiveSessionReservationExpirationService } from "../../application/services/LiveSessionReservationExpirationService";

import { LiveSessionCheckoutOrderService } from "../../application/services/LiveSessionCheckoutOrderService";

import { LiveSessionCheckoutRecoveryService } from "../../application/services/LiveSessionCheckoutRecoveryService";

import { LiveSessionCheckoutRecoveryBatchService } from "../../application/services/LiveSessionCheckoutRecoveryBatchService";

import { LiveSessionCheckoutReconciliationService } from "../../application/services/LiveSessionCheckoutReconciliationService";

import { LiveSessionPaymentInvestigationService } from "../../application/services/LiveSessionPaymentInvestigationService";

import { LiveSessionRefundProcessingService } from "../../application/services/LiveSessionRefundProcessingService";

import { LiveSessionBookingResponseService } from "../../application/services/LiveSessionBookingResponseService";

import { LiveSessionSettlementService } from "../../application/services/LiveSessionSettlementService";

// ============================================
// TEACHER USE CASES
// ============================================

import { CreateLiveSessionUseCase } from "../../application/use-cases/liveSession/CreateLiveSessionUseCase";

import { UpdateLiveSessionUseCase } from "../../application/use-cases/liveSession/UpdateLiveSessionUseCase";

import { PublishLiveSessionUseCase } from "../../application/use-cases/liveSession/PublishLiveSessionUseCase";

import { GetTeacherLiveSessionsUseCase } from "../../application/use-cases/liveSession/GetTeacherLiveSessionsUseCase";

import { GetTeacherLiveSessionDetailsUseCase } from "../../application/use-cases/liveSession/GetTeacherLiveSessionDetailsUseCase";

import { CancelLiveSessionUseCase } from "../../application/use-cases/liveSession/CancelLiveSessionUseCase";

import { StartLiveSessionUseCase } from "../../application/use-cases/liveSession/StartLiveSessionUseCase";

import { EndLiveSessionUseCase } from "../../application/use-cases/liveSession/EndLiveSessionUseCase";

import { GetTeacherLiveSessionAttendanceUseCase } from "../../application/use-cases/liveSession/GetTeacherLiveSessionAttendanceUseCase";

import { RequestLiveSessionEarningsReleaseUseCase } from "../../application/use-cases/liveSession/RequestLiveSessionEarningsReleaseUseCase";

// ============================================
// PUBLIC USE CASES
// ============================================

import { GetPublishedLiveSessionsUseCase } from "../../application/use-cases/liveSession/GetPublishedLiveSessionsUseCase";

import { GetPublishedLiveSessionByIdUseCase } from "../../application/use-cases/liveSession/GetPublishedLiveSessionByIdUseCase";

// ============================================
// BOOKING USE CASES
// ============================================

import { ReserveLiveSessionUseCase } from "../../application/use-cases/liveSession/ReserveLiveSessionUseCase";

import { GetMyLiveSessionBookingsUseCase } from "../../application/use-cases/liveSession/GetMyLiveSessionBookingsUseCase";

import { GetMyLiveSessionBookingDetailsUseCase } from "../../application/use-cases/liveSession/GetMyLiveSessionBookingDetailsUseCase";

import { CancelLiveSessionReservationUseCase } from "../../application/use-cases/liveSession/CancelLiveSessionReservationUseCase";

import { CreateLiveSessionCheckoutOrderUseCase } from "../../application/use-cases/liveSession/CreateLiveSessionCheckoutOrderUseCase";

import { VerifyLiveSessionPaymentUseCase } from "../../application/use-cases/liveSession/VerifyLiveSessionPaymentUseCase";

import { CancelLiveSessionBookingUseCase } from "../../application/use-cases/liveSession/CancelLiveSessionBookingUseCase";

import { GetLiveSessionClassroomAccessUseCase } from "../../application/use-cases/liveSession/GetLiveSessionClassroomAccessUseCase";

// ============================================
// TEACHER CONTROLLERS
// ============================================

import { CreateLiveSessionController } from "../../presentation/controllers/liveSession/CreateLiveSessionController";

import { UpdateLiveSessionController } from "../../presentation/controllers/liveSession/UpdateLiveSessionController";

import { PublishLiveSessionController } from "../../presentation/controllers/liveSession/PublishLiveSessionController";

import { GetTeacherLiveSessionsController } from "../../presentation/controllers/liveSession/GetTeacherLiveSessionsController";

import { GetTeacherLiveSessionDetailsController } from "../../presentation/controllers/liveSession/GetTeacherLiveSessionDetailsController";

import { CancelLiveSessionController } from "../../presentation/controllers/liveSession/CancelLiveSessionController";

import { StartLiveSessionController } from "../../presentation/controllers/liveSession/StartLiveSessionController";

import { EndLiveSessionController } from "../../presentation/controllers/liveSession/EndLiveSessionController";

import { GetTeacherLiveSessionAttendanceController } from "../../presentation/controllers/liveSession/GetTeacherLiveSessionAttendanceController";

import { RequestLiveSessionEarningsReleaseController } from "../../presentation/controllers/liveSession/RequestLiveSessionEarningsReleaseController";

// ============================================
// PUBLIC CONTROLLERS
// ============================================

import { GetPublishedLiveSessionsController } from "../../presentation/controllers/liveSession/GetPublishedLiveSessionsController";

import { GetPublishedLiveSessionByIdController } from "../../presentation/controllers/liveSession/GetPublishedLiveSessionByIdController";

// ============================================
// BOOKING CONTROLLERS
// ============================================

import { ReserveLiveSessionController } from "../../presentation/controllers/liveSession/ReserveLiveSessionController";

import { GetMyLiveSessionBookingsController } from "../../presentation/controllers/liveSession/GetMyLiveSessionBookingsController";

import { GetMyLiveSessionBookingDetailsController } from "../../presentation/controllers/liveSession/GetMyLiveSessionBookingDetailsController";

import { CancelLiveSessionReservationController } from "../../presentation/controllers/liveSession/CancelLiveSessionReservationController";

import { CreateLiveSessionCheckoutOrderController } from "../../presentation/controllers/liveSession/CreateLiveSessionCheckoutOrderController";

import { VerifyLiveSessionPaymentController } from "../../presentation/controllers/liveSession/VerifyLiveSessionPaymentController";

import { CancelLiveSessionBookingController } from "../../presentation/controllers/liveSession/CancelLiveSessionBookingController";

import { GetLiveSessionClassroomAccessController } from "../../presentation/controllers/liveSession/GetLiveSessionClassroomAccessController";

// ============================================
// INFRASTRUCTURE TRANSACTIONS
// ============================================

import { MongoLiveSessionReservationExpirationTransaction } from "../services/MongoLiveSessionReservationExpirationTransaction";

import { MongoLiveSessionReservationTransaction } from "../services/MongoLiveSessionReservationTransaction";

import { MongoLiveSessionReservationCancellationTransaction } from "../services/MongoLiveSessionReservationCancellationTransaction";

import { MongoLiveSessionCheckoutClaimTransaction } from "../services/MongoLiveSessionCheckoutClaimTransaction";

import { MongoLiveSessionCheckoutAuthorizationTransaction } from "../services/MongoLiveSessionCheckoutAuthorizationTransaction";

import { MongoLiveSessionCheckoutOrderTransaction } from "../services/MongoLiveSessionCheckoutOrderTransaction";

import { MongoLiveSessionCheckoutRecoveryTransaction } from "../services/MongoLiveSessionCheckoutRecoveryTransaction";

import { MongoLiveSessionPaymentConfirmationTransaction } from "../services/MongoLiveSessionPaymentConfirmationTransaction";

import { MongoLiveSessionRefundFinalizationTransaction } from "../services/MongoLiveSessionRefundFinalizationTransaction";

import { MongoLiveSessionRefundProcessingTransaction } from "../services/MongoLiveSessionRefundProcessingTransaction";

import { MongoLiveSessionBookingCancellationTransaction } from "../services/MongoLiveSessionBookingCancellationTransaction";

import { MongoLiveSessionCancellationTransaction } from "../services/MongoLiveSessionCancellationTransaction";

import { MongoLiveSessionSettlementTransaction } from "../services/MongoLiveSessionSettlementTransaction";

// ============================================
// BACKGROUND WORKERS
// ============================================

import { LiveSessionReservationExpirationWorker } from "../workers/LiveSessionReservationExpirationWorker";

import { LiveSessionCheckoutRecoveryWorker } from "../workers/LiveSessionCheckoutRecoveryWorker";

// ============================================
// CLASSROOM LIFECYCLE DEPENDENCIES
// ============================================

import { liveSessionClassroomNotifier } from "./classroomLifecycleDependencies";

// ============================================
// POLICIES & VALIDATION SERVICES
// ============================================

const liveSessionStatusPolicy =
    new DefaultLiveSessionStatusPolicy();

const liveSessionValidationService =
    new LiveSessionValidationService(
        liveSessionRepository,

        categoryRepository,
    );

export const publicLiveSessionResponseService =
    new PublicLiveSessionResponseService(
        userRepository,

        categoryRepository,

        s3StorageService,
    );

// ============================================
// TEACHER LIVE SESSION USE CASES
// ============================================

export const createLiveSessionUseCase =
    new CreateLiveSessionUseCase(
        liveSessionRepository,

        liveSessionValidationService,
    );

export const updateLiveSessionUseCase =
    new UpdateLiveSessionUseCase(
        liveSessionRepository,

        liveSessionBookingRepository,

        liveSessionStatusPolicy,

        liveSessionValidationService,
    );

export const publishLiveSessionUseCase =
    new PublishLiveSessionUseCase(
        liveSessionRepository,

        liveSessionStatusPolicy,

        liveSessionValidationService,
    );

export const getTeacherLiveSessionsUseCase =
    new GetTeacherLiveSessionsUseCase(
        liveSessionRepository,

        liveSessionValidationService,
    );

export const getTeacherLiveSessionDetailsUseCase =
    new GetTeacherLiveSessionDetailsUseCase(
        liveSessionValidationService,
    );

// ============================================
// TEACHER LIVE SESSION CONTROLLERS
// ============================================

export const createLiveSessionController =
    new CreateLiveSessionController(
        createLiveSessionUseCase,
    );

export const updateLiveSessionController =
    new UpdateLiveSessionController(
        updateLiveSessionUseCase,
    );

export const publishLiveSessionController =
    new PublishLiveSessionController(
        publishLiveSessionUseCase,
    );

export const getTeacherLiveSessionsController =
    new GetTeacherLiveSessionsController(
        getTeacherLiveSessionsUseCase,
    );

export const getTeacherLiveSessionDetailsController =
    new GetTeacherLiveSessionDetailsController(
        getTeacherLiveSessionDetailsUseCase,
    );

// ============================================
// PUBLIC LIVE SESSION USE CASES
// ============================================

export const getPublishedLiveSessionsUseCase =
    new GetPublishedLiveSessionsUseCase(
        liveSessionRepository,

        publicLiveSessionResponseService,

        liveSessionValidationService,
    );

export const getPublishedLiveSessionByIdUseCase =
    new GetPublishedLiveSessionByIdUseCase(
        liveSessionRepository,

        publicLiveSessionResponseService,

        liveSessionValidationService,
    );

// ============================================
// PUBLIC LIVE SESSION CONTROLLERS
// ============================================

export const getPublishedLiveSessionsController =
    new GetPublishedLiveSessionsController(
        getPublishedLiveSessionsUseCase,
    );

export const getPublishedLiveSessionByIdController =
    new GetPublishedLiveSessionByIdController(
        getPublishedLiveSessionByIdUseCase,
    );

// ============================================
// RESERVATION TRANSACTIONS
// ============================================

export const liveSessionReservationExpirationTransaction =
    new MongoLiveSessionReservationExpirationTransaction();

export const liveSessionReservationTransaction =
    new MongoLiveSessionReservationTransaction(
        liveSessionReservationExpirationTransaction,
    );

export const liveSessionReservationCancellationTransaction =
    new MongoLiveSessionReservationCancellationTransaction(
        liveSessionReservationExpirationTransaction,
    );

// ============================================
// RESERVATION USE CASES
// ============================================

export const reserveLiveSessionUseCase =
    new ReserveLiveSessionUseCase(
        liveSessionReservationTransaction,

        userRepository,

        liveSessionValidationService,
    );

export const cancelLiveSessionReservationUseCase =
    new CancelLiveSessionReservationUseCase(
        liveSessionReservationCancellationTransaction,

        liveSessionValidationService,
    );

// ============================================
// RESERVATION EXPIRATION SERVICE
// ============================================

export const liveSessionReservationExpirationService =
    new LiveSessionReservationExpirationService(
        liveSessionBookingRepository,

        liveSessionReservationExpirationTransaction,
    );

// ============================================
// RESERVATION EXPIRATION WORKER
// ============================================

export const liveSessionReservationExpirationWorker =
    new LiveSessionReservationExpirationWorker(
        liveSessionReservationExpirationService,

        logger,

        {
            intervalMs: 30_000,

            batchSize: 50,
        },
    );

// ============================================
// LIVE SESSION BOOKING RESPONSE SERVICE
// ============================================

export const liveSessionBookingResponseService =
    new LiveSessionBookingResponseService(
        liveSessionRepository,

        userRepository,
    );

// ============================================
// MY LIVE SESSION BOOKINGS
// ============================================

export const getMyLiveSessionBookingsUseCase =
    new GetMyLiveSessionBookingsUseCase(
        liveSessionBookingRepository,

        liveSessionValidationService,

        liveSessionBookingResponseService,
    );

// ============================================
// MY LIVE SESSION BOOKING DETAILS
// ============================================

export const getMyLiveSessionBookingDetailsUseCase =
    new GetMyLiveSessionBookingDetailsUseCase(
        liveSessionBookingRepository,

        liveSessionValidationService,

        liveSessionBookingResponseService,
    );

// ============================================
// LEARNER BOOKING CONTROLLERS
// ============================================

export const reserveLiveSessionController =
    new ReserveLiveSessionController(
        reserveLiveSessionUseCase,
    );

export const getMyLiveSessionBookingsController =
    new GetMyLiveSessionBookingsController(
        getMyLiveSessionBookingsUseCase,
    );

export const getMyLiveSessionBookingDetailsController =
    new GetMyLiveSessionBookingDetailsController(
        getMyLiveSessionBookingDetailsUseCase,
    );

export const cancelLiveSessionReservationController =
    new CancelLiveSessionReservationController(
        cancelLiveSessionReservationUseCase,
    );

// ============================================
// LIVE SESSION CHECKOUT TRANSACTIONS
// ============================================

export const liveSessionCheckoutClaimTransaction =
    new MongoLiveSessionCheckoutClaimTransaction();

export const liveSessionCheckoutAuthorizationTransaction =
    new MongoLiveSessionCheckoutAuthorizationTransaction();

export const liveSessionCheckoutOrderTransaction =
    new MongoLiveSessionCheckoutOrderTransaction();

export const liveSessionCheckoutRecoveryTransaction =
    new MongoLiveSessionCheckoutRecoveryTransaction();

// ============================================
// LIVE SESSION CHECKOUT RECOVERY SERVICE
// ============================================

export const liveSessionCheckoutRecoveryService =
    new LiveSessionCheckoutRecoveryService(
        liveSessionCheckoutRecoveryTransaction,

        logger,
    );

// ============================================
// LIVE SESSION CHECKOUT ORDER SERVICE
// ============================================

export const liveSessionCheckoutOrderService =
    new LiveSessionCheckoutOrderService(
        liveSessionCheckoutClaimTransaction,

        liveSessionCheckoutAuthorizationTransaction,

        liveSessionCheckoutOrderTransaction,

        paymentGateway,

        paymentRepository,

        liveSessionCheckoutRecoveryService,
    );

// ============================================
// LIVE SESSION CHECKOUT RECOVERY BATCH SERVICE
// ============================================

export const liveSessionCheckoutRecoveryBatchService =
    new LiveSessionCheckoutRecoveryBatchService(
        liveSessionCheckoutIntentRepository,

        liveSessionCheckoutRecoveryTransaction,
    );

// ============================================
// LIVE SESSION CHECKOUT RECOVERY WORKER
// ============================================

export const liveSessionCheckoutRecoveryWorker =
    new LiveSessionCheckoutRecoveryWorker(
        liveSessionCheckoutRecoveryBatchService,

        logger,

        {
            intervalMs: 30_000,

            batchSize: 50,

            staleGatewayRequestMs: 120_000,
        },
    );

// ============================================
// LIVE SESSION CHECKOUT RECONCILIATION SERVICE
// ============================================

export const liveSessionCheckoutReconciliationService =
    new LiveSessionCheckoutReconciliationService(
        liveSessionCheckoutIntentRepository,

        paymentReconciliationGateway,

        liveSessionCheckoutOrderTransaction,

        logger,
    );

// ============================================
// LIVE SESSION PAYMENT INVESTIGATION SERVICE
// ============================================

export const liveSessionPaymentInvestigationService =
    new LiveSessionPaymentInvestigationService(
        paymentRepository,

        paymentReconciliationGateway,

        logger,
    );

// ============================================
// LIVE SESSION CHECKOUT USE CASE
// ============================================

export const createLiveSessionCheckoutOrderUseCase =
    new CreateLiveSessionCheckoutOrderUseCase(
        liveSessionCheckoutOrderService,

        env.razorpayKeyId,
    );

// ============================================
// LIVE SESSION CHECKOUT CONTROLLER
// ============================================

export const createLiveSessionCheckoutOrderController =
    new CreateLiveSessionCheckoutOrderController(
        createLiveSessionCheckoutOrderUseCase,
    );

// ============================================
// LIVE SESSION PAYMENT CONFIRMATION TRANSACTION
// ============================================

export const liveSessionPaymentConfirmationTransaction =
    new MongoLiveSessionPaymentConfirmationTransaction(
        teacherEarningTransaction,
    );

// ============================================
// LIVE SESSION REFUND FINALIZATION TRANSACTION
// ============================================

export const liveSessionRefundFinalizationTransaction =
    new MongoLiveSessionRefundFinalizationTransaction(
        teacherEarningTransaction,

        studentWalletMutationTransaction,
    );
// ============================================
// LIVE SESSION REFUND PROCESSING TRANSACTION
// ============================================

export const liveSessionRefundProcessingTransaction =
    new MongoLiveSessionRefundProcessingTransaction();

// ============================================
// LIVE SESSION REFUND PROCESSING SERVICE
// ============================================

export const liveSessionRefundProcessingService =
    new LiveSessionRefundProcessingService(
        liveSessionRefundProcessingTransaction,

        paymentRefundGateway,

        liveSessionRefundFinalizationTransaction,

        logger,
    );

// ============================================
// VERIFY LIVE SESSION PAYMENT USE CASE
// ============================================

export const verifyLiveSessionPaymentUseCase =
    new VerifyLiveSessionPaymentUseCase(
        paymentRepository,

        paymentGateway,

        liveSessionPaymentInvestigationService,

        liveSessionPaymentConfirmationTransaction,

        liveSessionRefundProcessingService,
    );

// ============================================
// VERIFY LIVE SESSION PAYMENT CONTROLLER
// ============================================

export const verifyLiveSessionPaymentController =
    new VerifyLiveSessionPaymentController(
        verifyLiveSessionPaymentUseCase,
    );

// ============================================
// PAID LIVE SESSION BOOKING CANCELLATION
// ============================================

export const liveSessionBookingCancellationTransaction =
    new MongoLiveSessionBookingCancellationTransaction(
        teacherEarningTransaction,
    );

// ============================================
// PAID BOOKING CANCELLATION USE CASE
// ============================================

export const cancelLiveSessionBookingUseCase =
    new CancelLiveSessionBookingUseCase(
        liveSessionBookingCancellationTransaction,

        liveSessionRefundProcessingService,
    );

// ============================================
// PAID BOOKING CANCELLATION CONTROLLER
// ============================================

export const cancelLiveSessionBookingController =
    new CancelLiveSessionBookingController(
        cancelLiveSessionBookingUseCase,
    );

// ============================================
// LIVE SESSION CLASSROOM ACCESS USE CASE
// ============================================

export const getLiveSessionClassroomAccessUseCase =
    new GetLiveSessionClassroomAccessUseCase(
        liveSessionRepository,

        liveSessionBookingRepository,

        userRepository,

        paymentRepository,

        liveSessionStatusPolicy,

        liveSessionValidationService,
    );

// ============================================
// LIVE SESSION CLASSROOM ACCESS CONTROLLER
// ============================================

export const getLiveSessionClassroomAccessController =
    new GetLiveSessionClassroomAccessController(
        getLiveSessionClassroomAccessUseCase,
    );

// ============================================
// LIVE SESSION BOOKING CONTROLLER GROUP
// ============================================

export const liveSessionBookingControllers = {
    reserve: reserveLiveSessionController,

    getMine: getMyLiveSessionBookingsController,

    getById: getMyLiveSessionBookingDetailsController,

    cancelReservation: cancelLiveSessionReservationController,

    createCheckoutOrder: createLiveSessionCheckoutOrderController,

    verifyPayment: verifyLiveSessionPaymentController,

    cancelBooking: cancelLiveSessionBookingController,

    getClassroomAccess: getLiveSessionClassroomAccessController,
};

// ============================================
// TEACHER LIVE SESSION CANCELLATION TRANSACTION
// ============================================

export const liveSessionCancellationTransaction =
    new MongoLiveSessionCancellationTransaction(
        teacherEarningTransaction,
    );

// ============================================
// TEACHER LIVE SESSION CANCELLATION USE CASE
// ============================================

export const cancelLiveSessionUseCase =
    new CancelLiveSessionUseCase(
        liveSessionCancellationTransaction,

        liveSessionRefundProcessingService,

        logger,

        liveSessionClassroomNotifier,
    );

// ============================================
// TEACHER LIVE SESSION CANCELLATION CONTROLLER
// ============================================

export const cancelLiveSessionController =
    new CancelLiveSessionController(
        cancelLiveSessionUseCase,
    );

// ============================================
// LIVE SESSION SETTLEMENT TRANSACTION
// ============================================

export const liveSessionSettlementTransaction =
    new MongoLiveSessionSettlementTransaction(
        teacherEarningTransaction,
    );

// ============================================
// LIVE SESSION SETTLEMENT SERVICE
// ============================================

export const liveSessionSettlementService =
    new LiveSessionSettlementService(
        liveSessionSettlementTransaction,

        logger,
    );

// ============================================
// LIVE SESSION LIFECYCLE USE CASES
// ============================================

export const startLiveSessionUseCase =
    new StartLiveSessionUseCase(
        liveSessionRepository,

        liveSessionStatusPolicy,

        liveSessionValidationService,
    );

export const endLiveSessionUseCase =
    new EndLiveSessionUseCase(
        liveSessionRepository,

        liveSessionStatusPolicy,

        liveSessionValidationService,

        liveSessionClassroomNotifier,

        liveSessionSettlementService,

        logger,
    );

// ============================================
// LIVE SESSION LIFECYCLE CONTROLLERS
// ============================================

export const startLiveSessionController =
    new StartLiveSessionController(
        startLiveSessionUseCase,
    );

export const endLiveSessionController =
    new EndLiveSessionController(
        endLiveSessionUseCase,
    );

// ============================================
// GET TEACHER LIVE SESSION ATTENDANCE
// ============================================

export const getTeacherLiveSessionAttendanceUseCase =
    new GetTeacherLiveSessionAttendanceUseCase(
        liveSessionAttendanceRepository,

        userRepository,

        liveSessionValidationService,
    );

export const getTeacherLiveSessionAttendanceController =
    new GetTeacherLiveSessionAttendanceController(
        getTeacherLiveSessionAttendanceUseCase,
    );

// ============================================
// TEACHER EARNINGS RELEASE REQUEST USE CASE
// ============================================

export const requestLiveSessionEarningsReleaseUseCase =
    new RequestLiveSessionEarningsReleaseUseCase(
        liveSessionRepository,

        liveSessionValidationService,
    );

// ============================================
// TEACHER EARNINGS RELEASE REQUEST CONTROLLER
// ============================================

export const requestLiveSessionEarningsReleaseController =
    new RequestLiveSessionEarningsReleaseController(
        requestLiveSessionEarningsReleaseUseCase,
    );

// ============================================
// TEACHER LIVE SESSION CONTROLLER GROUP
// ============================================

export const teacherLiveSessionControllers = {
    create: createLiveSessionController,

    update: updateLiveSessionController,

    publish: publishLiveSessionController,

    getMine: getTeacherLiveSessionsController,

    getById: getTeacherLiveSessionDetailsController,

    cancel: cancelLiveSessionController,

    start: startLiveSessionController,

    end: endLiveSessionController,

    getAttendance: getTeacherLiveSessionAttendanceController,

    requestEarningsRelease: requestLiveSessionEarningsReleaseController,
};
