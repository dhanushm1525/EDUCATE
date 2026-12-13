import {
    liveSessionRepository,
    liveSessionBookingRepository,
    categoryRepository,
    userRepository,
    paymentRepository,
    liveSessionCheckoutIntentRepository,
} from "./repositoryDependencies";
import { s3StorageService } from "./storageDependencies";
import { DefaultLiveSessionStatusPolicy } from "../../domain/policies/LiveSessionStatusPolicy";
import { LiveSessionValidationService } from "../../application/services/LiveSessionValidationService";
import { PublicLiveSessionResponseService } from "../../application/services/PublicLiveSessionResponseService";
import { LiveSessionReservationExpirationService } from "../../application/services/LiveSessionReservationExpirationService";
import { CreateLiveSessionUseCase } from "../../application/use-cases/liveSession/CreateLiveSessionUseCase";
import { UpdateLiveSessionUseCase } from "../../application/use-cases/liveSession/UpdateLiveSessionUseCase";
import { PublishLiveSessionUseCase } from "../../application/use-cases/liveSession/PublishLiveSessionUseCase";
import { GetTeacherLiveSessionsUseCase } from "../../application/use-cases/liveSession/GetTeacherLiveSessionsUseCase";
import { GetTeacherLiveSessionDetailsUseCase } from "../../application/use-cases/liveSession/GetTeacherLiveSessionDetailsUseCase";
import { GetPublishedLiveSessionsUseCase } from "../../application/use-cases/liveSession/GetPublishedLiveSessionsUseCase";
import { GetPublishedLiveSessionByIdUseCase } from "../../application/use-cases/liveSession/GetPublishedLiveSessionByIdUseCase";
import { ReserveLiveSessionUseCase } from "../../application/use-cases/liveSession/ReserveLiveSessionUseCase";
import { GetMyLiveSessionBookingsUseCase } from "../../application/use-cases/liveSession/GetMyLiveSessionBookingsUseCase";
import { GetMyLiveSessionBookingDetailsUseCase } from "../../application/use-cases/liveSession/GetMyLiveSessionBookingDetailsUseCase";
import { CancelLiveSessionReservationUseCase } from "../../application/use-cases/liveSession/CancelLiveSessionReservationUseCase";
import { CreateLiveSessionController } from "../../presentation/controllers/liveSession/CreateLiveSessionController";
import { UpdateLiveSessionController } from "../../presentation/controllers/liveSession/UpdateLiveSessionController";
import { PublishLiveSessionController } from "../../presentation/controllers/liveSession/PublishLiveSessionController";
import { GetTeacherLiveSessionsController } from "../../presentation/controllers/liveSession/GetTeacherLiveSessionsController";
import { GetTeacherLiveSessionDetailsController } from "../../presentation/controllers/liveSession/GetTeacherLiveSessionDetailsController";
import { GetPublishedLiveSessionsController } from "../../presentation/controllers/liveSession/GetPublishedLiveSessionsController";
import { GetPublishedLiveSessionByIdController } from "../../presentation/controllers/liveSession/GetPublishedLiveSessionByIdController";
import { ReserveLiveSessionController } from "../../presentation/controllers/liveSession/ReserveLiveSessionController";
import { GetMyLiveSessionBookingsController } from "../../presentation/controllers/liveSession/GetMyLiveSessionBookingsController";
import { GetMyLiveSessionBookingDetailsController } from "../../presentation/controllers/liveSession/GetMyLiveSessionBookingDetailsController";
import { CancelLiveSessionReservationController } from "../../presentation/controllers/liveSession/CancelLiveSessionReservationController";
import { MongoLiveSessionReservationExpirationTransaction } from "../services/MongoLiveSessionReservationExpirationTransaction";
import { MongoLiveSessionReservationTransaction } from "../services/MongoLiveSessionReservationTransaction";
import { MongoLiveSessionReservationCancellationTransaction } from "../services/MongoLiveSessionReservationCancellationTransaction";
import { LiveSessionReservationExpirationWorker } from "../workers/LiveSessionReservationExpirationWorker";
import { logger } from "../services/logger";
import { MongoLiveSessionCheckoutClaimTransaction } from "../services/MongoLiveSessionCheckoutClaimTransaction";
import { MongoLiveSessionCheckoutAuthorizationTransaction } from "../services/MongoLiveSessionCheckoutAuthorizationTransaction";
import { MongoLiveSessionCheckoutOrderTransaction } from "../services/MongoLiveSessionCheckoutOrderTransaction";
import { LiveSessionCheckoutOrderService } from "../../application/services/LiveSessionCheckoutOrderService";
import {
    paymentGateway,
    paymentReconciliationGateway,
} from "./paymentDependencies";
import {
    LiveSessionCheckoutReconciliationService,
} from "../../application/services/LiveSessionCheckoutReconciliationService";
import { MongoLiveSessionCheckoutRecoveryTransaction } from "../services/MongoLiveSessionCheckoutRecoveryTransaction";
import { LiveSessionCheckoutRecoveryService } from "../../application/services/LiveSessionCheckoutRecoveryService";
import {
    LiveSessionCheckoutRecoveryBatchService,
} from "../../application/services/LiveSessionCheckoutRecoveryBatchService";

import {
    LiveSessionCheckoutRecoveryWorker,
} from "../workers/LiveSessionCheckoutRecoveryWorker";

import {
    LiveSessionPaymentInvestigationService,
} from "../../application/services/LiveSessionPaymentInvestigationService";
import { env } from "../config/env";

import { CreateLiveSessionCheckoutOrderUseCase } from "../../application/use-cases/liveSession/CreateLiveSessionCheckoutOrderUseCase";

import { CreateLiveSessionCheckoutOrderController } from "../../presentation/controllers/liveSession/CreateLiveSessionCheckoutOrderController";





// ============================================
// POLICIES & VALIDATION SERVICES
// ============================================

const liveSessionStatusPolicy = new DefaultLiveSessionStatusPolicy();

const liveSessionValidationService = new LiveSessionValidationService(
    liveSessionRepository,
    categoryRepository,
);

export const publicLiveSessionResponseService = new PublicLiveSessionResponseService(
    userRepository,
    categoryRepository,
    s3StorageService,
);

// ============================================
// TEACHER LIVE SESSION USE CASES
// ============================================

export const createLiveSessionUseCase = new CreateLiveSessionUseCase(
    liveSessionRepository,
    liveSessionValidationService,
);

export const updateLiveSessionUseCase = new UpdateLiveSessionUseCase(
    liveSessionRepository,
    liveSessionBookingRepository,
    liveSessionStatusPolicy,
    liveSessionValidationService,
);

export const publishLiveSessionUseCase = new PublishLiveSessionUseCase(
    liveSessionRepository,
    liveSessionStatusPolicy,
    liveSessionValidationService,
);

export const getTeacherLiveSessionsUseCase = new GetTeacherLiveSessionsUseCase(
    liveSessionRepository,
    liveSessionValidationService,
);

export const getTeacherLiveSessionDetailsUseCase = new GetTeacherLiveSessionDetailsUseCase(
    liveSessionValidationService,
);

// ============================================
// TEACHER LIVE SESSION CONTROLLERS
// ============================================

export const createLiveSessionController = new CreateLiveSessionController(
    createLiveSessionUseCase,
);

export const updateLiveSessionController = new UpdateLiveSessionController(
    updateLiveSessionUseCase,
);

export const publishLiveSessionController = new PublishLiveSessionController(
    publishLiveSessionUseCase,
);

export const getTeacherLiveSessionsController = new GetTeacherLiveSessionsController(
    getTeacherLiveSessionsUseCase,
);

export const getTeacherLiveSessionDetailsController = new GetTeacherLiveSessionDetailsController(
    getTeacherLiveSessionDetailsUseCase,
);

export const teacherLiveSessionControllers = {
    create: createLiveSessionController,
    update: updateLiveSessionController,
    publish: publishLiveSessionController,
    getMine: getTeacherLiveSessionsController,
    getById: getTeacherLiveSessionDetailsController,
};

// ============================================
// PUBLIC LIVE SESSION USE CASES & CONTROLLERS
// ============================================

export const getPublishedLiveSessionsUseCase = new GetPublishedLiveSessionsUseCase(
    liveSessionRepository,
    publicLiveSessionResponseService,
    liveSessionValidationService,
);

export const getPublishedLiveSessionByIdUseCase = new GetPublishedLiveSessionByIdUseCase(
    liveSessionRepository,
    publicLiveSessionResponseService,
    liveSessionValidationService,
);

export const getPublishedLiveSessionsController = new GetPublishedLiveSessionsController(
    getPublishedLiveSessionsUseCase,
);

export const getPublishedLiveSessionByIdController = new GetPublishedLiveSessionByIdController(
    getPublishedLiveSessionByIdUseCase,
);

// ============================================
// LIVE SESSION BOOKING TRANSACTIONS & USE CASES
// ============================================

export const liveSessionReservationExpirationTransaction =
    new MongoLiveSessionReservationExpirationTransaction();

export const liveSessionReservationTransaction = new MongoLiveSessionReservationTransaction(
    liveSessionReservationExpirationTransaction,
);

export const liveSessionReservationCancellationTransaction =
    new MongoLiveSessionReservationCancellationTransaction(
        liveSessionReservationExpirationTransaction,
    );

export const reserveLiveSessionUseCase = new ReserveLiveSessionUseCase(
    liveSessionReservationTransaction,
    userRepository,
    liveSessionValidationService,
);

export const cancelLiveSessionReservationUseCase = new CancelLiveSessionReservationUseCase(
    liveSessionReservationCancellationTransaction,
    liveSessionValidationService,
);

// ============================================
// LIVE SESSION RESERVATION EXPIRATION & WORKER
// ============================================

export const liveSessionReservationExpirationService =
    new LiveSessionReservationExpirationService(
        liveSessionBookingRepository,
        liveSessionReservationExpirationTransaction,
    );

export const liveSessionReservationExpirationWorker = new LiveSessionReservationExpirationWorker(
    liveSessionReservationExpirationService,
    logger,
    {
        intervalMs: 30_000,
        batchSize: 50,
    },
);

// ============================================
// LEARNER BOOKING USE CASES
// ============================================

export const getMyLiveSessionBookingsUseCase = new GetMyLiveSessionBookingsUseCase(
    liveSessionBookingRepository,
    liveSessionValidationService,
);

export const getMyLiveSessionBookingDetailsUseCase = new GetMyLiveSessionBookingDetailsUseCase(
    liveSessionBookingRepository,
    liveSessionValidationService,
);

// ============================================
// LEARNER BOOKING CONTROLLERS
// ============================================

export const reserveLiveSessionController = new ReserveLiveSessionController(
    reserveLiveSessionUseCase,
);

export const getMyLiveSessionBookingsController = new GetMyLiveSessionBookingsController(
    getMyLiveSessionBookingsUseCase,
);

export const getMyLiveSessionBookingDetailsController = new GetMyLiveSessionBookingDetailsController(
    getMyLiveSessionBookingDetailsUseCase,
);

export const cancelLiveSessionReservationController = new CancelLiveSessionReservationController(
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
// LIVE SESSION BOOKING CONTROLLER GROUP
// ============================================

export const liveSessionBookingControllers = {

    reserve:
        reserveLiveSessionController,

    getMine:
        getMyLiveSessionBookingsController,

    getById:
        getMyLiveSessionBookingDetailsController,

    cancelReservation:
        cancelLiveSessionReservationController,

    createCheckoutOrder:
        createLiveSessionCheckoutOrderController,
};