import { IGetLiveSessionClassroomAccessUseCase } from "../../../application/interfaces/liveSession/IGetLiveSessionClassroomAccessUseCase";

import { ILogger } from "../../../application/interfaces/services/ILogger";

import { classroomSocketSchema } from "../../../shared/schema/socket/classroomSocketSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import {
    EducateSocket,
    ClassroomParticipant,
    ClassroomMembership,
    ClassroomJoinResult,
    ClassroomLeaveResult,
    SocketAcknowledgement,
    ClassroomJoinAttempt,
} from "../socketTypes";

export class LiveSessionClassroomHandler {
    constructor(
        private readonly _classroomAccessUseCase:
            IGetLiveSessionClassroomAccessUseCase,

        private readonly _logger: ILogger,

        private readonly _beginJoin: (
            liveSessionId: string,
        ) => ClassroomJoinAttempt,
    ) { }

    // ============================================
    // REGISTER CLASSROOM EVENT HANDLERS
    // ============================================

    register(socket: EducateSocket): void {
        let operationInProgress = false;

        const executeOperation = async <T>(
            acknowledgement: SocketAcknowledgement<T>,

            operation: () => Promise<T>,
        ): Promise<void> => {
            if (typeof acknowledgement !== "function") {
                return;
            }

            if (operationInProgress) {
                acknowledgement({
                    success: false,

                    message:
                        "A classroom operation is already in progress",

                    statusCode: HttpStatusCode.CONFLICT,
                });

                return;
            }

            operationInProgress = true;

            try {
                this.ensureActiveConnection(socket);

                const result = await operation();

                acknowledgement({
                    success: true,

                    data: result,
                });
            } catch (error: unknown) {
                if (
                    error instanceof AppError &&
                    error.isOperational &&
                    error.statusCode >= 400 &&
                    error.statusCode < 500
                ) {
                    acknowledgement({
                        success: false,

                        message: error.message,

                        statusCode: error.statusCode,
                    });

                    return;
                }

                this._logger.error(
                    "Classroom socket operation failed",
                    {
                        socketId: socket.id,

                        userId: socket.data.userId,
                    },
                );

                acknowledgement({
                    success: false,

                    message:
                        "Unable to complete classroom operation",

                    statusCode:
                        HttpStatusCode.INTERNAL_SERVER_ERROR,
                });
            } finally {
                operationInProgress = false;
            }
        };

        // ============================================
        // JOIN CLASSROOM EVENT
        // ============================================

        socket.on(
            "classroom:join",
            (input, acknowledgement) => {
                void executeOperation(
                    acknowledgement,

                    () => this.joinClassroom(socket, input),
                );
            },
        );

        // ============================================
        // LEAVE CLASSROOM EVENT
        // ============================================

        socket.on(
            "classroom:leave",
            (input, acknowledgement) => {
                void executeOperation(
                    acknowledgement,

                    () => this.leaveClassroom(socket, input),
                );
            },
        );

        // ============================================
        // HANDLE SOCKET DISCONNECTION
        // ============================================

        socket.on("disconnecting", () => {
            const membership =
                socket.data.classroom;

            if (!membership) {
                return;
            }

            delete socket.data.classroom;

            this.notifyParticipantLeft(
                socket,

                membership,
            );
        });
    }

    // ============================================
    // JOIN CLASSROOM
    // ============================================

    private async joinClassroom(
        socket: EducateSocket,

        input: unknown,
    ): Promise<ClassroomJoinResult> {
        const liveSessionId =
            this.validateInput(input);

        const existingMembership =
            socket.data.classroom;

        // ============================================
        // PREVENT MULTIPLE CLASSROOM MEMBERSHIPS
        // ============================================

        if (
            existingMembership &&
            existingMembership.liveSessionId !==
            liveSessionId
        ) {
            throw new AppError(
                "Leave your current classroom before joining another",

                HttpStatusCode.CONFLICT,
            );
        }

        // ============================================
        // REGISTER PENDING JOIN
        // ============================================

        const joinAttempt =
            this._beginJoin(liveSessionId);

        try {
            this.ensureClassroomOpen(
                joinAttempt,
            );

            // ============================================
            // VALIDATE CLASSROOM ACCESS
            // ============================================

            let access;

            try {
                access =
                    await this._classroomAccessUseCase.execute(
                        liveSessionId,

                        socket.data.userId,
                    );
            } catch (error: unknown) {
                if (
                    socket.data.classroom?.liveSessionId ===
                    liveSessionId
                ) {
                    await this.leaveCurrentClassroom(
                        socket,
                    );
                }

                throw error;
            }

            // ============================================
            // RECHECK CONNECTION AND CLASSROOM STATUS
            // ============================================

            this.ensureActiveConnection(
                socket,
            );

            this.ensureClassroomOpen(
                joinAttempt,
            );

            // ============================================
            // CONSTRUCT AUTHORIZED PARTICIPANT
            // ============================================

            const participant: ClassroomParticipant = {
                socketId: socket.id,

                userId: access.userId,

                displayName: access.displayName,

                classroomRole: access.classroomRole,
            };

            const membership: ClassroomMembership = {
                liveSessionId: access.liveSessionId,

                roomId: access.roomId,

                participant,
            };

            const alreadyJoined =
                socket.rooms.has(access.roomId);

            // ============================================
            // JOIN AUTHORIZED CLASSROOM
            // ============================================

            if (!alreadyJoined) {
                await socket.join(
                    access.roomId,
                );

                try {
                    this.ensureActiveConnection(
                        socket,
                    );

                    this.ensureClassroomOpen(
                        joinAttempt,
                    );

                    if (
                        !socket.rooms.has(
                            access.roomId,
                        )
                    ) {
                        throw new AppError(
                            "Classroom membership is no longer available",

                            HttpStatusCode.CONFLICT,
                        );
                    }
                } catch (error: unknown) {
                    await socket.leave(
                        access.roomId,
                    );

                    throw error;
                }
            }

            // ============================================
            // STORE CLASSROOM MEMBERSHIP
            // ============================================

            socket.data.classroom =
                membership;

            // ============================================
            // RETRIEVE CURRENT PARTICIPANTS
            // ============================================

            const participants =
                this.getRoomParticipants(
                    socket,

                    access.roomId,
                );

            // ============================================
            // NOTIFY EXISTING PARTICIPANTS
            // ============================================

            if (!alreadyJoined) {
                socket.to(access.roomId).emit(
                    "classroom:participant-joined",
                    {
                        liveSessionId:
                            access.liveSessionId,

                        participant,
                    },
                );

                this._logger.info(
                    "Participant joined live classroom",
                    {
                        liveSessionId:
                            access.liveSessionId,

                        userId:
                            participant.userId,

                        socketId:
                            socket.id,

                        classroomRole:
                            participant.classroomRole,
                    },
                );
            }

            // ============================================
            // RETURN CLASSROOM STATE
            // ============================================

            return {
                liveSessionId:
                    access.liveSessionId,

                roomId:
                    access.roomId,

                title:
                    access.title,

                startedAt:
                    access.startedAt,

                participant,

                participants,
            };
        } finally {
            joinAttempt.release();
        }
    }

    // ============================================
    // LEAVE CLASSROOM
    // ============================================

    private async leaveClassroom(
        socket: EducateSocket,

        input: unknown,
    ): Promise<ClassroomLeaveResult> {
        const liveSessionId =
            this.validateInput(input);

        const membership =
            socket.data.classroom;

        if (!membership) {
            return {
                liveSessionId,

                left: false,
            };
        }

        if (
            membership.liveSessionId !==
            liveSessionId
        ) {
            throw new AppError(
                "You are not a member of this classroom",

                HttpStatusCode.FORBIDDEN,
            );
        }

        await this.leaveCurrentClassroom(
            socket,
        );

        return {
            liveSessionId,

            left: true,
        };
    }

    // ============================================
    // REMOVE CURRENT CLASSROOM MEMBERSHIP
    // ============================================

    private async leaveCurrentClassroom(
        socket: EducateSocket,
    ): Promise<void> {
        const membership =
            socket.data.classroom;

        if (!membership) {
            return;
        }

        await socket.leave(
            membership.roomId,
        );

        // Membership may already have been cleared
        // by disconnection or classroom closure.

        if (
            socket.data.classroom !==
            membership
        ) {
            return;
        }

        delete socket.data.classroom;

        this.notifyParticipantLeft(
            socket,

            membership,
        );
    }

    // ============================================
    // NOTIFY REMAINING PARTICIPANTS
    // ============================================

    private notifyParticipantLeft(
        socket: EducateSocket,

        membership: ClassroomMembership,
    ): void {
        socket.to(membership.roomId).emit(
            "classroom:participant-left",
            {
                liveSessionId:
                    membership.liveSessionId,

                participant:
                    membership.participant,
            },
        );

        this._logger.info(
            "Participant left live classroom",
            {
                liveSessionId:
                    membership.liveSessionId,

                userId:
                    membership.participant.userId,

                socketId:
                    socket.id,
            },
        );
    }

    // ============================================
    // GET CURRENT ROOM PARTICIPANTS
    // ============================================

    private getRoomParticipants(
        socket: EducateSocket,

        roomId: string,
    ): ClassroomParticipant[] {
        const roomSocketIds =
            socket.nsp.adapter.rooms.get(
                roomId,
            );

        if (!roomSocketIds) {
            return [];
        }

        const participants:
            ClassroomParticipant[] = [];

        for (const socketId of roomSocketIds) {
            const memberSocket =
                socket.nsp.sockets.get(
                    socketId,
                );

            const membership =
                memberSocket?.data.classroom;

            if (
                membership &&
                membership.roomId === roomId
            ) {
                participants.push(
                    membership.participant,
                );
            }
        }

        return participants;
    }

    // ============================================
    // VALIDATE CLASSROOM EVENT INPUT
    // ============================================

    private validateInput(
        input: unknown,
    ): string {
        const result =
            classroomSocketSchema.safeParse(
                input,
            );

        if (!result.success) {
            throw new AppError(
                "Invalid classroom request",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        return result.data.liveSessionId.toLowerCase();
    }

    // ============================================
    // VALIDATE ACTIVE SOCKET CONNECTION
    // ============================================

    private ensureActiveConnection(
        socket: EducateSocket,
    ): void {
        if (
            !socket.connected ||
            socket.data.tokenExpiresAt <= Date.now()
        ) {
            throw new AppError(
                "Socket connection is no longer authorized",

                HttpStatusCode.UNAUTHORIZED,
            );
        }
    }

    // ============================================
    // VALIDATE CLASSROOM LIFECYCLE
    // ============================================

    private ensureClassroomOpen(
        joinAttempt: ClassroomJoinAttempt,
    ): void {
        if (joinAttempt.isClosed()) {
            throw new AppError(
                "This classroom is no longer live",

                HttpStatusCode.CONFLICT,
            );
        }
    }
}