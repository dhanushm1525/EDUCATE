import { io } from "socket.io-client";

import type {
    ClassroomSocket,
} from "../types/classroomSocket";

// ============================================
// CONNECTION CONFIGURATION
// ============================================

const CONNECTION_TIMEOUT_MS = 10_000;

// ============================================
// RESOLVE SOCKET SERVER URL
// ============================================

function getSocketServerUrl(): string {
    const configuredSocketUrl =
        import.meta.env.VITE_SOCKET_URL;

    const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL;

    const serverUrl =
        configuredSocketUrl || apiBaseUrl;

    if (
        typeof serverUrl !== "string" ||
        !serverUrl.trim()
    ) {
        throw new Error(
            "Socket server URL is not configured.",
        );
    }

    const resolvedUrl = new URL(
        serverUrl,

        window.location.origin,
    );

    if (
        resolvedUrl.protocol !== "http:" &&
        resolvedUrl.protocol !== "https:"
    ) {
        throw new Error(
            "Invalid socket server URL.",
        );
    }

    return resolvedUrl.origin;
}

// ============================================
// CLASSROOM SOCKET CONNECTION
// ============================================

export function createClassroomSocket(
    accessToken: string,
): ClassroomSocket {
    if (
        typeof accessToken !== "string" ||
        !accessToken.trim()
    ) {
        throw new Error(
            "Authentication token is required.",
        );
    }

    const socket: ClassroomSocket = io(
        getSocketServerUrl(),

        {
            // Register event listeners before connecting.

            autoConnect: false,

            // Each classroom connection owns its lifecycle.

            forceNew: true,

            // Reconnection will be explicitly controlled
            // during classroom access revalidation.

            reconnection: false,

            timeout: CONNECTION_TIMEOUT_MS,

            // Matches the existing backend socket middleware.

            auth: {
                token: accessToken,
            },
        },
    );

    return socket;
}