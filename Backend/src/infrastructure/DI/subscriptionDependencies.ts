import { env } from "../config/env";

// ============================================
// APPLICATION USE CASES
// ============================================

import { GetSubscriptionPlansUseCase } from "../../application/use-cases/subscription/GetSubscriptionPlansUseCase";

import { SaveSubscriptionPlanUseCase } from "../../application/use-cases/subscription/SaveSubscriptionPlanUseCase";

import { GetMySubscriptionUseCase } from "../../application/use-cases/subscription/GetMySubscriptionUseCase";

import { CreateSubscriptionOrderUseCase } from "../../application/use-cases/subscription/CreateSubscriptionOrderUseCase";

import { VerifySubscriptionPaymentUseCase } from "../../application/use-cases/subscription/VerifySubscriptionPaymentUseCase";

import { PurchaseSubscriptionWithWalletUseCase } from "../../application/use-cases/subscription/PurchaseSubscriptionWithWalletUseCase";

import { GetAdminSubscriptionsUseCase } from "../../application/use-cases/subscription/GetAdminSubscriptionsUseCase";

import { SubscriptionPaymentRecoveryUseCase } from "../../application/use-cases/subscription/SubscriptionPaymentRecoveryUseCase";

// ============================================
// PRESENTATION CONTROLLERS
// ============================================

import { GetSubscriptionPlansController } from "../../presentation/controllers/subscription/GetSubscriptionPlansController";

import { SaveSubscriptionPlanController } from "../../presentation/controllers/subscription/SaveSubscriptionPlanController";

import { GetMySubscriptionController } from "../../presentation/controllers/subscription/GetMySubscriptionController";

import { CreateSubscriptionOrderController } from "../../presentation/controllers/subscription/CreateSubscriptionOrderController";

import { VerifySubscriptionPaymentController } from "../../presentation/controllers/subscription/VerifySubscriptionPaymentController";

import { PurchaseSubscriptionWithWalletController } from "../../presentation/controllers/subscription/PurchaseSubscriptionWithWalletController";

import { GetAdminSubscriptionsController } from "../../presentation/controllers/subscription/GetAdminSubscriptionsController";

import { SubscriptionPaymentRecoveryController } from "../../presentation/controllers/subscription/SubscriptionPaymentRecoveryController";

import { logger } from "../services/logger";

// ============================================
// SHARED REPOSITORIES
// ============================================

import {
  subscriptionPlanRepository,

  subscriptionRepository,

  userRepository,

  paymentRepository,
} from "./repositoryDependencies";

// ============================================
// SHARED PAYMENT DEPENDENCIES
// ============================================

import {
  paymentGateway,

  paymentReconciliationGateway,

  subscriptionPurchaseTransaction,
} from "./paymentDependencies";

// ============================================
// SUBSCRIPTION PLAN MANAGEMENT
// ============================================

const getSubscriptionPlansUseCase =
  new GetSubscriptionPlansUseCase(
    subscriptionPlanRepository,
  );

const saveSubscriptionPlanUseCase =
  new SaveSubscriptionPlanUseCase(
    subscriptionPlanRepository,
  );

// ============================================
// GET MY SUBSCRIPTION
// ============================================

export const getMySubscriptionUseCase =
  new GetMySubscriptionUseCase(
    subscriptionRepository,
  );

// ============================================
// RAZORPAY SUBSCRIPTION CHECKOUT
// ============================================

const createSubscriptionOrderUseCase =
  new CreateSubscriptionOrderUseCase(
    subscriptionPlanRepository,

    paymentRepository,

    userRepository,

    paymentGateway,

    env.razorpayKeyId,
  );

const verifySubscriptionPaymentUseCase =
  new VerifySubscriptionPaymentUseCase(
    paymentRepository,

    paymentGateway,

    subscriptionPurchaseTransaction,
  );

// ============================================
// WALLET SUBSCRIPTION PURCHASE
// ============================================

const purchaseSubscriptionWithWalletUseCase =
  new PurchaseSubscriptionWithWalletUseCase(
    subscriptionPurchaseTransaction,
  );

// ============================================
// ADMIN SUBSCRIPTION LISTING
// ============================================

const getAdminSubscriptionsUseCase =
  new GetAdminSubscriptionsUseCase(
    subscriptionRepository,

    subscriptionPlanRepository,

    userRepository,
  );

// ============================================
// SUBSCRIPTION PAYMENT RECOVERY
// ============================================

export const subscriptionPaymentRecoveryUseCase =
  new SubscriptionPaymentRecoveryUseCase(
    paymentRepository,

    paymentReconciliationGateway,

    subscriptionPurchaseTransaction,

    logger,
  );

const subscriptionPaymentRecoveryController =
  new SubscriptionPaymentRecoveryController(
    subscriptionPaymentRecoveryUseCase,
  );

// ============================================
// SUBSCRIPTION CONTROLLERS
// ============================================

export const subscriptionControllers = {
  getPlans:
    new GetSubscriptionPlansController(
      getSubscriptionPlansUseCase,
    ),

  getAllPlans:
    new GetSubscriptionPlansController(
      getSubscriptionPlansUseCase,

      true,
    ),

  savePlan:
    new SaveSubscriptionPlanController(
      saveSubscriptionPlanUseCase,
    ),

  getMine:
    new GetMySubscriptionController(
      getMySubscriptionUseCase,
    ),

  createOrder:
    new CreateSubscriptionOrderController(
      createSubscriptionOrderUseCase,
    ),

  verifyPayment:
    new VerifySubscriptionPaymentController(
      verifySubscriptionPaymentUseCase,
    ),

  purchaseWithWallet:
    new PurchaseSubscriptionWithWalletController(
      purchaseSubscriptionWithWalletUseCase,
    ),

  getAllSubscriptions:
    new GetAdminSubscriptionsController(
      getAdminSubscriptionsUseCase,
    ),

  getPayments: {
    handle:
      subscriptionPaymentRecoveryController.list.bind(
        subscriptionPaymentRecoveryController,
      ),
  },

  refreshPayment: {
    handle:
      subscriptionPaymentRecoveryController.refresh.bind(
        subscriptionPaymentRecoveryController,
      ),
  },

  cancelPayment: {
    handle:
      subscriptionPaymentRecoveryController.cancel.bind(
        subscriptionPaymentRecoveryController,
      ),
  },
};