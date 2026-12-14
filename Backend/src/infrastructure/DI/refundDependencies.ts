import { refundRepository, paymentRepository } from "./repositoryDependencies";

import { liveSessionRefundProcessingService } from "./liveSessionDependencies";

import { GetMyRefundsUseCase } from "../../application/use-cases/refund/GetMyRefundsUseCase";

import { RefreshLiveSessionRefundUseCase } from "../../application/use-cases/refund/RefreshLiveSessionRefundUseCase";

import { GetMyRefundsController } from "../../presentation/controllers/refund/GetMyRefundsController";

import { RefreshLiveSessionRefundController } from "../../presentation/controllers/refund/RefreshLiveSessionRefundController";

// ============================================
// REFUND USE CASES
// ============================================

export const getMyRefundsUseCase = new GetMyRefundsUseCase(refundRepository);

export const refreshLiveSessionRefundUseCase = new RefreshLiveSessionRefundUseCase(
  refundRepository,

  paymentRepository,

  liveSessionRefundProcessingService,
);

// ============================================
// REFUND CONTROLLERS
// ============================================

export const getMyRefundsController = new GetMyRefundsController(getMyRefundsUseCase);

export const refreshLiveSessionRefundController = new RefreshLiveSessionRefundController(
  refreshLiveSessionRefundUseCase,
);

// ============================================
// REFUND CONTROLLER GROUP
// ============================================

export const refundControllers = {
  getMine: getMyRefundsController,

  refreshLiveSessionRefund: refreshLiveSessionRefundController,
};
