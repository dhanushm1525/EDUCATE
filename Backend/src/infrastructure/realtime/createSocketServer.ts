import type { Server as HttpServer } from "http";

import { Server } from "socket.io";

import { IJwtService } from "../../application/interfaces/auth/IJwtService";

import { IUserRepository } from "../../domain/repositories/userRepositories/IUserRepository";

import { ILogger } from "../../application/interfaces/services/ILogger";

import {
    EducateSocketServer,
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    AuthenticatedSocketData,
} from "../../presentation/socket/socketTypes";

import { socketAuthMiddleware } from "../../presentation/socket/middlewares/socketAuthMiddleware";

const MAX_SOCKET_TIMEOUT_MS = 2_147_483_647;

export const createSocketServer = (
    httpServer: HttpServer,
    clientOrigin: string,
    jwtService: IJwtService,
    userRepository: IUserRepository,
    logger: ILogger,
): EducateSocketServer => {
    const io = new Server<
        ClientToServerEvents,
        ServerToClientEvents,
        InterServerEvents,
        AuthenticatedSocketData
    >(httpServer, {
        cors: {
            origin: clientOrigin,
            credentials: true,
        },

        allowRequest: (request, callback) => {
            const origin = request.headers.origin;

            const allowed =
                origin === undefined ||
                origin === clientOrigin;

            callback(null, allowed);
        },

        serveClient: false,

        maxHttpBufferSize: 128 * 1024,
    });

    // ============================================
    // SOCKET AUTHENTICATION
    // ============================================

    io.use(
        socketAuthMiddleware(
            jwtService,
            userRepository,
            logger,
        ),
    );

    // ============================================
    // SOCKET CONNECTION
    // ============================================

    io.on("connection", (socket) => {
        const remainingTime =
            socket.data.tokenExpiresAt - Date.now();

        if (remainingTime <= 0) {
            socket.disconnect(true);
            return;
        }

        logger.info("Socket client connected", {
            socketId: socket.id,
            userId: socket.data.userId,
            role: socket.data.role,
        });

        // ============================================
        // ACCESS TOKEN EXPIRATION
        // ============================================

        const expirationTimer = setTimeout(() => {
            logger.info("Socket access token expired", {
                socketId: socket.id,
                userId: socket.data.userId,
            });

            socket.disconnect(true);
        }, Math.min(remainingTime, MAX_SOCKET_TIMEOUT_MS));

        expirationTimer.unref();

        // ============================================
        // SOCKET DISCONNECTION
        // ============================================

        socket.on("disconnect", (reason) => {
            clearTimeout(expirationTimer);

            logger.info("Socket client disconnected", {
                socketId: socket.id,
                userId: socket.data.userId,
                reason,
            });
        });
    });

    logger.info("Socket.IO server initialized");

    return io;
};