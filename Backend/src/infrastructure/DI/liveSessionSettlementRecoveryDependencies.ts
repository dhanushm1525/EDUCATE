import { LiveSessionSettlementRecoveryService } from "../../application/services/LiveSessionSettlementRecoveryService";

import { MongoLiveSessionSettlementRecoveryRepository } from "../repositories/MongoLiveSessionSettlementRecoveryRepository";

import { LiveSessionSettlementRecoveryWorker } from "../workers/LiveSessionSettlementRecoveryWorker";

import { liveSessionSettlementService } from "./liveSessionDependencies";

import { logger } from "../services/logger";

// ======================================================
// SETTLEMENT RECOVERY REPOSITORY
// ======================================================

export const liveSessionSettlementRecoveryRepository =
    new MongoLiveSessionSettlementRecoveryRepository();

// ======================================================
// SETTLEMENT RECOVERY SERVICE
// ======================================================

export const liveSessionSettlementRecoveryService =
    new LiveSessionSettlementRecoveryService(
        liveSessionSettlementRecoveryRepository,

        liveSessionSettlementService,

        logger,
    );

// ======================================================
// SETTLEMENT RECOVERY WORKER
// ======================================================

export const liveSessionSettlementRecoveryWorker =
    new LiveSessionSettlementRecoveryWorker(
        liveSessionSettlementRecoveryService,

        logger,

        {
            intervalMs: 30_000,

            batchSize: 10,
        },
    );