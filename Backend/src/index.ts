import http from "http";


import { once } from "node:events";

import app from "./app.config";

import { env } from "./infrastructure/config/env";

import {
    connectDatabase,
    disconnectDatabase,
} from "./infrastructure/database/connection";

import { initializeLiveSessionIndexes } from "./infrastructure/database/initializeLiveSessionIndexes";

import { liveSessionReservationExpirationWorker } from "./infrastructure/DI/liveSessionDependencies";

import { logger } from "./infrastructure/services/logger";

let server: http.Server | undefined;

let shutdownRequested = false;

let shutdownPromise: Promise<void> | undefined;



const SHUTDOWN_TIMEOUT_MS = 30_000;

// ============================================
// SERVER STARTUP
// ============================================

const startServer = async (): Promise<void> => {

    // Connect to MongoDB.

    await connectDatabase();

    if (shutdownRequested) {

        return;
    }

    // Verify critical database indexes.

    await initializeLiveSessionIndexes();

    if (shutdownRequested) {

        return;
    }

    // Create the HTTP server.

    server = http.createServer(app);

    const listeningPromise =
        once(server, "listening");

    server.listen(env.port);

    await listeningPromise;

    if (shutdownRequested) {

        return;
    }

    logger.info(
        `EDUCATE server running on port ${env.port}`,
    );

    // Start background processing.

    liveSessionReservationExpirationWorker.start();
};

// ============================================
// HTTP SERVER SHUTDOWN
// ============================================

const closeHttpServer = async (): Promise<void> => {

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

    logger.info(
        "HTTP server closed",
    );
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

            // Wait for startup to finish or fail.

            if (startupPromise) {

                try {

                    await startupPromise;

                } catch (error: unknown) {

                    logger.error(
                        "Startup did not complete successfully",
                        { error },
                    );

                    exitCode = 1;
                }
            }

            // Stop accepting HTTP requests and
            // stop scheduling background batches.

            const shutdownResults =
                await Promise.allSettled([

                    closeHttpServer(),

                    liveSessionReservationExpirationWorker
                        .stop(),

                ]);

            for (const result of shutdownResults) {

                if (result.status === "rejected") {

                    exitCode = 1;

                    logger.error(
                        "Shutdown operation failed",
                        {
                            error: result.reason,
                        },
                    );
                }
            }

            // Disconnect only after pending operations
            // have finished.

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
                { error },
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
        { error },
    );

    void gracefulShutdown(
        "STARTUP_FAILURE",
        1,
    );
});