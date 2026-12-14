import { randomUUID } from "node:crypto";

import { ILogger } from "../../../application/interfaces/services/ILogger";

import { classroomChatSchema } from "../../../shared/schema/socket/classroomChatSchema";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

import { requireClassroomMembership } from "../utils/requireClassroomMembership";

import {
    EducateSocket,
    ClassroomChatMessage,
    ClassroomChatResult,
} from "../socketTypes";

export class ClassroomChatHandler {
    private static readonly RATE_LIMIT_WINDOW_MS =
        10_000;

    private static readonly MAX_MESSAGES_PER_WINDOW =
        10;

    constructor(
        private readonly _logger: ILogger,
    ) { }

    // ============================================
    // REGISTER CLASSROOM CHAT EVENTS
    // ============================================

    register(socket: EducateSocket): void {
        let windowStartedAt =
            Date.now();

        let messageCount = 0;

        socket.on(
            "classroom:chat:send",

            (input, acknowledgement) => {
                if (
                    typeof acknowledgement !== "function"
                ) {
                    return;
                }

                try {
                    // ============================================
                    // BASIC MESSAGE RATE LIMITING
                    // ============================================

                    const now =
                        Date.now();

                    if (
                        now - windowStartedAt >=
                        ClassroomChatHandler.RATE_LIMIT_WINDOW_MS
                    ) {
                        windowStartedAt = now;

                        messageCount = 0;
                    }

                    messageCount += 1;

                    if (
                        messageCount >
                        ClassroomChatHandler.MAX_MESSAGES_PER_WINDOW
                    ) {
                        throw new AppError(
                            "You are sending messages too quickly",

                            HttpStatusCode.TOO_MANY_REQUESTS,
                        );
                    }

                    // ============================================
                    // SEND CLASSROOM MESSAGE
                    // ============================================

                    const result =
                        this.sendMessage(
                            socket,

                            input,
                        );

                    acknowledgement({
                        success: true,

                        data: result,
                    });
                } catch (error: unknown) {
                    // ============================================
                    // HANDLE EXPECTED APPLICATION ERRORS
                    // ============================================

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

                    // ============================================
                    // HANDLE UNEXPECTED ERRORS
                    // ============================================

                    this._logger.error(
                        "Classroom chat operation failed",
                        {
                            socketId: socket.id,

                            userId: socket.data.userId,
                        },
                    );

                    acknowledgement({
                        success: false,

                        message:
                            "Unable to send classroom message",

                        statusCode:
                            HttpStatusCode.INTERNAL_SERVER_ERROR,
                    });
                }
            },
        );
    }

    // ============================================
    // SEND CLASSROOM MESSAGE
    // ============================================

    private sendMessage(
        socket: EducateSocket,

        input: unknown,
    ): ClassroomChatResult {
        // ============================================
        // VALIDATE CHAT REQUEST
        // ============================================

        const result =
            classroomChatSchema.safeParse(
                input,
            );

        if (!result.success) {
            throw new AppError(
                "Invalid classroom chat message",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        const {
            liveSessionId,

            message,
        } = result.data;

        // ============================================
        // VALIDATE CLASSROOM MEMBERSHIP
        // ============================================

        const membership =
            requireClassroomMembership(
                socket,

                liveSessionId,
            );

        // ============================================
        // CONSTRUCT SERVER-AUTHORIZED MESSAGE
        // ============================================

        const chatMessage: ClassroomChatMessage = {
            messageId:
                randomUUID(),

            liveSessionId:
                membership.liveSessionId,

            sender: {
                socketId:
                    membership.participant.socketId,

                userId:
                    membership.participant.userId,

                displayName:
                    membership.participant.displayName,

                classroomRole:
                    membership.participant.classroomRole,
            },

            message,

            sentAt:
                new Date().toISOString(),
        };

        // ============================================
        // BROADCAST MESSAGE TO CLASSROOM
        // ============================================

        socket.nsp
            .to(membership.roomId)
            .emit(
                "classroom:chat:message",

                chatMessage,
            );

        // ============================================
        // RETURN MESSAGE ACKNOWLEDGEMENT
        // ============================================

        return {
            messageId:
                chatMessage.messageId,
        };
    }
}