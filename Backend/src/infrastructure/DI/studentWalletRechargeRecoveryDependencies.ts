import { paymentReconciliationGateway } from "./paymentDependencies";

import {
    studentWalletRechargeRepository,
    studentWalletRechargeCreditTransaction,
} from "./studentWalletDependencies";

import { StudentWalletRechargeRecoveryService } from "../../application/services/StudentWalletRechargeRecoveryService";

import { StudentWalletRechargeRecoveryWorker } from "../workers/StudentWalletRechargeRecoveryWorker";

import { logger } from "../services/logger";

// ============================================
// RECOVERY WORKER CONFIGURATION
// ============================================

const RECOVERY_INTERVAL_MS = 30_000;

const RECOVERY_BATCH_SIZE = 10;

const STALE_GATEWAY_REQUEST_MS = 120_000;

const RECOVERY_LEASE_DURATION_MS = 300_000;

// ============================================
// INITIALIZE RECHARGE RECOVERY SERVICE
// ============================================

export const studentWalletRechargeRecoveryService =
    new StudentWalletRechargeRecoveryService(
        studentWalletRechargeRepository,

        paymentReconciliationGateway,

        studentWalletRechargeCreditTransaction,
    );

// ============================================
// INITIALIZE RECHARGE RECOVERY WORKER
// ============================================

export const studentWalletRechargeRecoveryWorker =
    new StudentWalletRechargeRecoveryWorker(
        studentWalletRechargeRepository,

        studentWalletRechargeRecoveryService,

        logger,

        {
            intervalMs: RECOVERY_INTERVAL_MS,

            batchSize: RECOVERY_BATCH_SIZE,

            staleGatewayRequestMs:
                STALE_GATEWAY_REQUEST_MS,

            leaseDurationMs:
                RECOVERY_LEASE_DURATION_MS,
        },
    );