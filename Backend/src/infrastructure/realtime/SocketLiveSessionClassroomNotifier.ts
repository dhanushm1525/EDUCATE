import {
    ILiveSessionClassroomNotifier,
    ClassroomClosedStatus,
} from "../../application/interfaces/services/ILiveSessionClassroomNotifier";

import { ILogger } from "../../application/interfaces/services/ILogger";

import {
    EducateSocketServer,
    ClassroomJoinAttempt,
} from "../../presentation/socket/socketTypes";

interface PendingClassroomJoins {
    count: number;

    closed: boolean;
}

export class SocketLiveSessionClassroomNotifier
    implements ILiveSessionClassroomNotifier {
    private _io?: EducateSocketServer;

    private readonly _pendingJoins =
        new Map<string, PendingClassroomJoins>();

    constructor(
        private readonly _logger: ILogger,
    ) { }

    // ============================================
    // BIND SOCKET SERVER
    // ============================================

    bind(io: EducateSocketServer): void {
        this._io = io;
    }

    // ============================================
    // REGISTER PENDING CLASSROOM JOIN
    // ============================================

    beginJoin(
        liveSessionId: string,
    ): ClassroomJoinAttempt {
        const normalizedSessionId =
            liveSessionId.toLowerCase();

        let entry = this._pendingJoins.get(
            normalizedSessionId,
        );

        if (!entry) {
            entry = {
                count: 0,

                closed: false,
            };

            this._pendingJoins.set(
                normalizedSessionId,
                entry,
            );
        }

        const pending = entry;

        pending.count += 1;

        let released = false;

        return {
            isClosed: () => pending.closed,

            release: () => {
                if (released) {
                    return;
                }

                released = true;

                pending.count -= 1;

                if (pending.count === 0) {
                    this._pendingJoins.delete(
                        normalizedSessionId,
                    );
                }
            },
        };
    }

    // ============================================
    // CLOSE CLASSROOM
    // ============================================

    async closeClassroom(
        liveSessionId: string,
        status: ClassroomClosedStatus,
    ): Promise<void> {
        const normalizedSessionId =
            liveSessionId.toLowerCase();

        // ============================================
        // INVALIDATE IN-PROGRESS JOINS
        // ============================================

        const pending = this._pendingJoins.get(
            normalizedSessionId,
        );

        if (pending) {
            pending.closed = true;
        }

        const io = this._io;

        if (!io) {
            return;
        }

        const roomId =
            `live-session:${normalizedSessionId}`;

        // ============================================
        // RETRIEVE CURRENT ROOM MEMBERS
        // ============================================

        const roomSocketIds =
            io.sockets.adapter.rooms.get(roomId);

        if (!roomSocketIds?.size) {
            return;
        }

        const socketIds = [...roomSocketIds];

        // ============================================
        // NOTIFY CLASSROOM PARTICIPANTS
        // ============================================

        try {
            io.to(roomId).emit(
                "classroom:closed",
                {
                    liveSessionId: normalizedSessionId,

                    status,
                },
            );
        } catch {
            this._logger.error(
                "Failed to broadcast classroom closure",
                {
                    liveSessionId: normalizedSessionId,
                },
            );
        }

        // ============================================
        // REMOVE CLASSROOM MEMBERSHIPS
        // ============================================

        const socketsToRemove = socketIds
            .map((socketId) =>
                io.sockets.sockets.get(socketId),
            )
            .filter((socket) => socket !== undefined);

        for (const socket of socketsToRemove) {
            if (
                socket.data.classroom?.roomId === roomId
            ) {
                delete socket.data.classroom;
            }
        }

        // ============================================
        // REMOVE SOCKETS FROM CLASSROOM ROOM
        // ============================================

        await Promise.allSettled(
            socketsToRemove.map(async (socket) => {
                try {
                    await socket.leave(roomId);
                } catch {
                    this._logger.error(
                        "Failed to remove socket from closed classroom",
                        {
                            liveSessionId: normalizedSessionId,

                            socketId: socket.id,
                        },
                    );

                    // Disconnect if room removal fails.

                    socket.disconnect(true);
                }
            }),
        );

        this._logger.info(
            "Live classroom closed",
            {
                liveSessionId: normalizedSessionId,

                status,

                removedSockets: socketsToRemove.length,
            },
        );
    }
}