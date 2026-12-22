import { GetAdminLiveSessionSettlementReviewsUseCase } from "../../application/use-cases/liveSession/GetAdminLiveSessionSettlementReviewsUseCase";

import { GetAdminLiveSessionSettlementReviewsController } from "../../presentation/controllers/liveSession/GetAdminLiveSessionSettlementReviewsController";

import { GetAdminLiveSessionSettlementReviewDetailsUseCase } from "../../application/use-cases/liveSession/GetAdminLiveSessionSettlementReviewDetailsUseCase";

import { GetAdminLiveSessionSettlementReviewDetailsController } from "../../presentation/controllers/liveSession/GetAdminLiveSessionSettlementReviewDetailsController";

import { LiveSessionValidationService } from "../../application/services/LiveSessionValidationService";

import { MongoLiveSessionSettlementReviewRepository } from "../repositories/MongoLiveSessionSettlementReviewRepository";

import {
  liveSessionRepository,

  categoryRepository,
} from "./repositoryDependencies";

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