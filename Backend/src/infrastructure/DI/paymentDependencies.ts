
import Razorpay from "razorpay";

import { env } from "../config/env";

import { RazorpayPaymentGateway } from "../services/RazorpayPaymentGateway";
import { MongoPaidEnrollmentTransaction } from "../services/MongoPaidEnrollmentTransaction";

import { CreatePaymentOrderUseCase } from "../../application/use-cases/payment/CreatePaymentOrderUseCase";
import { CreatePaymentOrderController } from "../../presentation/controllers/payment/CreatePaymentOrderController";

import { VerifyPaymentUseCase } from "../../application/use-cases/payment/VerifyPaymentUseCase";
import { VerifyPaymentController } from "../../presentation/controllers/payment/VerifyPaymentController";

import { HandlePaymentWebhookUseCase } from "../../application/use-cases/payment/HandlePaymentWebhookUseCase";
import { HandlePaymentWebhookController } from "../../presentation/controllers/payment/HandlePaymentWebhookController";

import {
    courseRepository,
    enrollmentRepository,
    paymentRepository,
} from "./repositoryDependencies";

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
// PAID ENROLLMENT TRANSACTION
// ============================================

export const paidEnrollmentTransaction =
    new MongoPaidEnrollmentTransaction();

// ============================================
// CREATE PAYMENT ORDER
// ============================================

export const createPaymentOrderUseCase = new CreatePaymentOrderUseCase(
    courseRepository,
    enrollmentRepository,
    paymentRepository,
    paymentGateway,
    env.razorpayKeyId,
);

export const createPaymentOrderController =
    new CreatePaymentOrderController(createPaymentOrderUseCase);


// ============================================
// VERIFY PAYMENT
// ============================================

export const verifyPaymentUseCase = new VerifyPaymentUseCase(
    paymentRepository,
    paymentGateway,
    paidEnrollmentTransaction,
);

export const verifyPaymentController =
    new VerifyPaymentController(verifyPaymentUseCase);



export const handlePaymentWebhookUseCase = new HandlePaymentWebhookUseCase(
    paymentRepository,
    paymentGateway,
    paidEnrollmentTransaction
);

export const handlePaymentWebhookController =
    new HandlePaymentWebhookController(handlePaymentWebhookUseCase);