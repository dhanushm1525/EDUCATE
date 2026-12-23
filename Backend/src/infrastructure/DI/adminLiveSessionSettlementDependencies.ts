import { GetAdminLiveSessionSettlementReviewsUseCase } from "../../application/use-cases/liveSession/GetAdminLiveSessionSettlementReviewsUseCase";

import { GetAdminLiveSessionSettlementReviewsController } from "../../presentation/controllers/liveSession/GetAdminLiveSessionSettlementReviewsController";

import { GetAdminLiveSessionSettlementReviewDetailsUseCase } from "../../application/use-cases/liveSession/GetAdminLiveSessionSettlementReviewDetailsUseCase";

import { GetAdminLiveSessionSettlementReviewDetailsController } from "../../presentation/controllers/liveSession/GetAdminLiveSessionSettlementReviewDetailsController";

import { ApproveAdminLiveSessionSettlementUseCase } from "../../application/use-cases/liveSession/ApproveAdminLiveSessionSettlementUseCase";

import { ApproveAdminLiveSessionSettlementController } from "../../presentation/controllers/liveSession/ApproveAdminLiveSessionSettlementController";

import { LiveSessionValidationService } from "../../application/services/LiveSessionValidationService";

import { MongoLiveSessionSettlementReviewRepository } from "../repositories/MongoLiveSessionSettlementReviewRepository";

import {
  liveSessionSettlementTransaction,
  liveSessionRefundProcessingService,
} from "./liveSessionDependencies";

import {
  liveSessionRepository,

  categoryRepository,
} from "./repositoryDependencies";

import { RejectAdminLiveSessionSettlementUseCase } from "../../application/use-cases/liveSession/RejectAdminLiveSessionSettlementUseCase";

import { RejectAdminLiveSessionSettlementController } from "../../presentation/controllers/liveSession/RejectAdminLiveSessionSettlementController";

import { MongoLiveSessionSettlementRejectionTransaction } from "../services/MongoLiveSessionSettlementRejectionTransaction";

import { teacherEarningTransaction } from "./paymentDependencies";



import { logger } from "../services/logger";

// ============================================
// LIVE SESSION VALIDATION SERVICE
// ============================================

const adminLiveSessionValidationService =
  new LiveSessionValidationService(
    liveSessionRepository,

    categoryRepository,
  );

// ============================================
// ADMIN SETTLEMENT REVIEW REPOSITORY
// ============================================

export const liveSessionSettlementReviewRepository =
  new MongoLiveSessionSettlementReviewRepository();

// ============================================
// ADMIN SETTLEMENT REVIEW LIST USE CASE
// ============================================

export const getAdminLiveSessionSettlementReviewsUseCase =
  new GetAdminLiveSessionSettlementReviewsUseCase(
    liveSessionRepository,

    adminLiveSessionValidationService,
  );

// ============================================
// ADMIN SETTLEMENT REVIEW LIST CONTROLLER
// ============================================

export const getAdminLiveSessionSettlementReviewsController =
  new GetAdminLiveSessionSettlementReviewsController(
    getAdminLiveSessionSettlementReviewsUseCase,
  );

// ============================================
// ADMIN SETTLEMENT REVIEW DETAILS USE CASE
// ============================================

export const getAdminLiveSessionSettlementReviewDetailsUseCase =
  new GetAdminLiveSessionSettlementReviewDetailsUseCase(
    liveSessionSettlementReviewRepository,

    adminLiveSessionValidationService,
  );

// ============================================
// ADMIN SETTLEMENT REVIEW DETAILS CONTROLLER
// ============================================

export const getAdminLiveSessionSettlementReviewDetailsController =
  new GetAdminLiveSessionSettlementReviewDetailsController(
    getAdminLiveSessionSettlementReviewDetailsUseCase,
  );

// ============================================
// ADMIN SETTLEMENT APPROVAL USE CASE
// ============================================

export const approveAdminLiveSessionSettlementUseCase =
  new ApproveAdminLiveSessionSettlementUseCase(
    liveSessionSettlementTransaction,

    adminLiveSessionValidationService,
  );

// ============================================
// ADMIN SETTLEMENT APPROVAL CONTROLLER
// ============================================

export const approveAdminLiveSessionSettlementController =
  new ApproveAdminLiveSessionSettlementController(
    approveAdminLiveSessionSettlementUseCase,
  );

// ============================================
// ADMIN SETTLEMENT REJECTION TRANSACTION
// ============================================

export const liveSessionSettlementRejectionTransaction =
  new MongoLiveSessionSettlementRejectionTransaction(
    teacherEarningTransaction,
  );

// ============================================
// ADMIN SETTLEMENT REJECTION USE CASE
// ============================================

export const rejectAdminLiveSessionSettlementUseCase =
  new RejectAdminLiveSessionSettlementUseCase(
    liveSessionSettlementRejectionTransaction,

    liveSessionRefundProcessingService,

    logger,
  );

// ============================================
// ADMIN SETTLEMENT REJECTION CONTROLLER
// ============================================

export const rejectAdminLiveSessionSettlementController =
  new RejectAdminLiveSessionSettlementController(
    rejectAdminLiveSessionSettlementUseCase,
  );