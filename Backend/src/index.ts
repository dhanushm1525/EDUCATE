import http from "http";
import { once } from "node:events";

import app from "./app.config";

import { env } from "./infrastructure/config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./infrastructure/database/connection";

import { initializeLiveSessionIndexes } from "./infrastructure/database/initializeLiveSessionIndexes";

import { initializePaymentIndexes } from "./infrastructure/database/initializePaymentIndexes";

import { initializeStudentWalletIndexes } from "./infrastructure/database/initializeStudentWalletIndexes";

import { initializeSubscriptionIndexes } from "./infrastructure/database/initializeSubscriptionIndexes";

import { CertificateModel } from "./infrastructure/database/models/CertificateModel";

import {
  liveSessionReservationExpirationWorker,
  liveSessionCheckoutRecoveryWorker,
} from "./infrastructure/DI/liveSessionDependencies";

import { liveSessionSettlementRecoveryWorker } from "./infrastructure/DI/liveSessionSettlementRecoveryDependencies";

import { studentWalletRechargeRecoveryWorker } from "./infrastructure/DI/studentWalletRechargeRecoveryDependencies";

import { subscriptionRefundRecoveryWorker } from "./infrastructure/DI/paymentDependencies";

import { logger } from "./infrastructure/services/logger";

import {
  createEducateSocketServer,
  waitForPendingClassroomOperations,
} from "./infrastructure/DI/socketDependencies";

import type { EducateSocketServer } from "./presentation/socket/socketTypes";

// ============================================
// SERVER STATE
// ============================================

let server: http.Server | undefined;

let socketServer: EducateSocketServer | undefined;

let shutdownRequested = false;

let shutdownPromise: Promise<void> | undefined;

const SHUTDOWN_TIMEOUT_MS = 30_000;

// ============================================
// SERVER STARTUP
// ============================================

const startServer = async (): Promise<void> => {
  // ============================================
  // CONNECT TO MONGODB
  // ============================================

  await connectDatabase();

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // INITIALIZE PAYMENT INDEXES
  // ============================================

  await initializePaymentIndexes();

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // INITIALIZE LIVE SESSION INDEXES
  // ============================================

  await initializeLiveSessionIndexes();

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // INITIALIZE STUDENT WALLET INDEXES
  // ============================================

  await initializeStudentWalletIndexes();

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // INITIALIZE SUBSCRIPTION INDEXES
  // ============================================

  await initializeSubscriptionIndexes();

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // INITIALIZE CERTIFICATE INDEXES
  // ============================================

  await CertificateModel.createIndexes();

  logger.info(
    "Certificate indexes initialized successfully",
  );

  if (shutdownRequested) {
    return;
  }

  // ============================================
  // CREATE HTTP AND SOCKET.IO SERVER
  // ============================================

  server = http.createServer(app);

  socketServer = createEducateSocketServer(server);

  const listeningPromise = once(
    server,
    "listening",
  );

  server.listen(env.port);

  await listeningPromise;

  if (shutdownRequested) {
    return;
  }

  logger.info(
    `EDUCATE server running on port ${env.port}`,
  );

  // ============================================
  // START BACKGROUND WORKERS
  // ============================================

  liveSessionReservationExpirationWorker.start();

  liveSessionCheckoutRecoveryWorker.start();

  liveSessionSettlementRecoveryWorker.start();

  studentWalletRechargeRecoveryWorker.start();

  subscriptionRefundRecoveryWorker.start();
};

// ============================================
// HTTP SERVER SHUTDOWN
// ============================================

const closeHttpServer = async (): Promise<void> => {
  const activeSocketServer = socketServer;

  if (activeSocketServer) {
    try {
      await activeSocketServer.close();
    } catch (error: unknown) {
      if (
        !(error instanceof Error) ||
        (error as NodeJS.ErrnoException).code !==
        "ERR_SERVER_NOT_RUNNING"
      ) {
        throw error;
      }
    } finally {
      // Disconnect callbacks may have started
      // asynchronous attendance writes.
      // Wait before disconnecting MongoDB.

      await waitForPendingClassroomOperations();
    }

    logger.info(
      "Pending classroom operations completed",
    );

    logger.info(
      "Socket.IO and HTTP server closed",
    );

    return;
  }

  const activeServer = server;

  if (
    !activeServer ||
    !activeServer.listening
  ) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    activeServer.close((error) => {
      if (error) {
        reject(error);

        return;
      }

      resolve();
    });
  });

  logger.info("HTTP server closed");
};

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

const gracefulShutdown = (
  signal: string,

  exitCode = 0,
): Promise<void> => {
  if (shutdownPromise) {
    return shutdownPromise;
  }

  shutdownRequested = true;

  shutdownPromise = (async () => {
    logger.info(
      `${signal} received. Starting graceful shutdown.`,
    );

    const shutdownTimeout = setTimeout(() => {
      logger.error(
        "Graceful shutdown timed out",
      );

      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    try {
      // ============================================
      // WAIT FOR STARTUP TO FINISH OR FAIL
      // ============================================

      if (startupPromise) {
        try {
          await startupPromise;
        } catch (error: unknown) {
          logger.error(
            "Startup did not complete successfully",
            {
              error,
            },
          );

          exitCode = 1;
        }
      }

      // ============================================
      // STOP SERVER AND BACKGROUND WORKERS
      // ============================================

      const shutdownResults =
        await Promise.allSettled([
          closeHttpServer(),

          liveSessionReservationExpirationWorker.stop(),

          liveSessionCheckoutRecoveryWorker.stop(),

          liveSessionSettlementRecoveryWorker.stop(),

          studentWalletRechargeRecoveryWorker.stop(),

          subscriptionRefundRecoveryWorker.stop(),
        ]);

      for (const result of shutdownResults) {
        if (result.status === "rejected") {
          exitCode = 1;

          logger.error(
            "Shutdown operation failed",
            {
              reason: result.reason,
            },
          );
        }
      }

      // ============================================
      // DISCONNECT MONGODB
      // ============================================

      await disconnectDatabase();

      logger.info(
        "MongoDB connection closed",
      );

      logger.info(
        "Graceful shutdown completed",
      );
    } catch (error: unknown) {
      exitCode = 1;

      logger.error(
        "Graceful shutdown failed",
        {
          error,
        },
      );
    } finally {
      clearTimeout(shutdownTimeout);

      process.exitCode = exitCode;
    }
  })();

  return shutdownPromise;
};

// ============================================
// PROCESS SIGNAL HANDLERS
// ============================================

process.on("SIGTERM", () => {
  void gracefulShutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void gracefulShutdown("SIGINT");
});

// ============================================
// APPLICATION ENTRY POINT
// ============================================

const startupPromise = startServer();

void startupPromise.catch((error: unknown) => {
  logger.error(
    "Failed to start server",
    {
      error,
    },
  );

  void gracefulShutdown(
    "STARTUP_FAILURE",
    1,
  );
});