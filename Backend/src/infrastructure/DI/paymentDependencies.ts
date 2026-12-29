import Razorpay from "razorpay";

import { env } from "../config/env";

import { logger } from "../services/logger";

// ============================================
// INFRASTRUCTURE SERVICES
// ============================================

import { RazorpayPaymentGateway } from "../services/RazorpayPaymentGateway";

import { MongoTeacherEarningTransaction } from "../services/MongoTeacherEarningTransaction";

import { MongoPaidEnrollmentTransaction } from "../services/MongoPaidEnrollmentTransaction";

import { MongoCouponReservationTransaction } from "../services/MongoCouponReservationTransaction";

import { MongoCouponPaymentTransaction } from "../services/MongoCouponPaymentTransaction";

import { MongoCouponReleaseTransaction } from "../services/MongoCouponReleaseTransaction";

import { RazorpayRefundGateway } from "../services/RazorpayRefundGateway";

import { MongoAbandonCoursePaymentTransaction } from "../services/MongoAbandonCoursePaymentTransaction";

// ============================================
// APPLICATION SERVICES
// ============================================

import { CouponCheckoutService } from "../../application/services/CouponCheckoutService";

import { PaymentOrderService } from "../../application/services/PaymentOrderService";

import { PaymentRecoveryService } from "../../application/services/PaymentRecoveryService";

import { CoursePaymentInvestigationService } from "../../application/services/CoursePaymentInvestigationService";

// ============================================
// USE CASES
// ============================================

import { CreatePaymentOrderUseCase } from "../../application/use-cases/payment/CreatePaymentOrderUseCase";

import { VerifyPaymentUseCase } from "../../application/use-cases/payment/VerifyPaymentUseCase";

import { HandlePaymentWebhookUseCase } from "../../application/use-cases/payment/HandlePaymentWebhookUseCase";

import { AbandonCoursePaymentUseCase } from "../../application/use-cases/payment/AbandonCoursePaymentUseCase";

// ============================================
// CONTROLLERS
// ============================================

import { CreatePaymentOrderController } from "../../presentation/controllers/payment/CreatePaymentOrderController";

import { VerifyPaymentController } from "../../presentation/controllers/payment/VerifyPaymentController";

import { HandlePaymentWebhookController } from "../../presentation/controllers/payment/HandlePaymentWebhookController";

// ============================================
// SHARED DEPENDENCIES
// ============================================

import { paymentRepository } from "./repositoryDependencies";

import { paidCourseEligibilityService, couponEligibilityService } from "./couponDependencies";

import type { IPaymentReconciliationGateway } from "../../application/interfaces/services/IPaymentReconciliationGateway";

import { MongoSubscriptionPurchaseTransaction } from "../services/MongoSubscriptionPurchaseTransaction";

import { unifiedWalletPurchaseTransaction } from "./walletPurchaseDependencies";

import { SubscriptionRefundRecoveryWorker } from "../workers/SubscriptionRefundRecoveryWorker";

// ============================================
// RAZORPAY CLIENT
// ============================================

const razorpayClient = new Razorpay({
  key_id: env.razorpayKeyId,

  key_secret: env.razorpayKeySecret,
});

// ============================================
// PAYMENT GATEWAY
// ============================================

export const paymentGateway = new RazorpayPaymentGateway(
  razorpayClient,

  env.razorpayKeySecret,

  env.razorpayWebhookSecret,
);

// ============================================
// PAYMENT REFUND GATEWAY
// ============================================

export const paymentRefundGateway = new RazorpayRefundGateway(
  env.razorpayKeyId,

  env.razorpayKeySecret,
);

// ============================================
// PAYMENT RECONCILIATION GATEWAY
// ============================================

export const paymentReconciliationGateway: IPaymentReconciliationGateway = paymentGateway;

// ============================================
// SUBSCRIPTION REFUND RECOVERY WORKER
// ============================================

export const subscriptionRefundRecoveryWorker =
  new SubscriptionRefundRecoveryWorker(
    paymentRefundGateway,

    paymentReconciliationGateway,

    logger,
  );

// ============================================
// TRANSACTION SERVICES
// ============================================

export const teacherEarningTransaction = new MongoTeacherEarningTransaction();

export const paidEnrollmentTransaction = new MongoPaidEnrollmentTransaction(
  teacherEarningTransaction,
);

export const couponReservationTransaction = new MongoCouponReservationTransaction();

export const couponPaymentTransaction = new MongoCouponPaymentTransaction();

export const couponReleaseTransaction = new MongoCouponReleaseTransaction();

// ============================================
// SUBSCRIPTION PURCHASE TRANSACTION
// ============================================

export const subscriptionPurchaseTransaction =
  new MongoSubscriptionPurchaseTransaction(
    unifiedWalletPurchaseTransaction,
  );

// ============================================
// COURSE PAYMENT ABANDONMENT
// ============================================

export const coursePaymentInvestigationService = new CoursePaymentInvestigationService(
  paymentReconciliationGateway,
);

export const abandonCoursePaymentTransaction = new MongoAbandonCoursePaymentTransaction(
  couponReleaseTransaction,
);

export const abandonCoursePaymentUseCase = new AbandonCoursePaymentUseCase(
  paymentRepository,

  coursePaymentInvestigationService,

  abandonCoursePaymentTransaction,

  paidEnrollmentTransaction,
);

// ============================================
// COUPON CHECKOUT SERVICE
// ============================================

export const couponCheckoutService = new CouponCheckoutService(
  couponEligibilityService,

  couponReservationTransaction,
);

// ============================================
// PAYMENT ORDER SERVICE
// ============================================

export const paymentOrderService = new PaymentOrderService(
  paymentGateway,

  paymentRepository,

  couponPaymentTransaction,
);

// ============================================
// PAYMENT RECOVERY SERVICE
// ============================================

export const paymentRecoveryService = new PaymentRecoveryService(
  couponReleaseTransaction,

  logger,
);

// ============================================
// CREATE PAYMENT ORDER
// ============================================

export const createPaymentOrderUseCase = new CreatePaymentOrderUseCase(
  paidCourseEligibilityService,

  couponCheckoutService,

  paymentOrderService,

  paymentRecoveryService,

  env.razorpayKeyId,
);

export const createPaymentOrderController = new CreatePaymentOrderController(
  createPaymentOrderUseCase,
);

// ============================================
// VERIFY PAYMENT
// ============================================

export const verifyPaymentUseCase = new VerifyPaymentUseCase(
  paymentRepository,

  paymentGateway,

  paidEnrollmentTransaction,
);

export const verifyPaymentController = new VerifyPaymentController(verifyPaymentUseCase);

// ============================================
// HANDLE PAYMENT WEBHOOK
// ============================================

export const handlePaymentWebhookUseCase =
  new HandlePaymentWebhookUseCase(
    paymentRepository,

    paymentGateway,

    paidEnrollmentTransaction,

    subscriptionPurchaseTransaction,
  );
export const handlePaymentWebhookController = new HandlePaymentWebhookController(
  handlePaymentWebhookUseCase,
);
