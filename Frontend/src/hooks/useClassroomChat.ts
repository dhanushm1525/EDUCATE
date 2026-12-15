import {
    useEffect,
    useRef,
    useState,
} from "react";

import type {
    ClassroomSocket,
    ClassroomChatMessage,
} from "../types/classroomSocket";

// ============================================
// CHAT CONFIGURATION
// ============================================

export const MAX_CLASSROOM_MESSAGE_LENGTH =
    1000;

const MAX_VISIBLE_MESSAGES = 200;

const CHAT_TIMEOUT_MS = 10_000;

// ============================================
// CLASSROOM CHAT HOOK
// ============================================

export function useClassroomChat(
    socket: ClassroomSocket,

    liveSessionId: string,
) {
    const [messages, setMessages] =
        useState<ClassroomChatMessage[]>([]);

    const [isSending, setIsSending] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const isSendingRef = useRef(false);

    const lifecycleRef = useRef(0);

    // ============================================
    // RECEIVE CLASSROOM MESSAGES
    // ============================================

    useEffect(() => {
        const handleMessage = (
            message: ClassroomChatMessage,
        ): void => {
            if (
                message.liveSessionId !== liveSessionId
            ) {
                return;
            }

            setMessages((previous) => {
                // Prevent duplicate message IDs.

                if (
                    previous.some(
                        (item) =>
                            item.messageId === message.messageId,
                    )
                ) {
                    return previous;
                }

                // Keep a bounded in-memory message history.

                return [
                    ...previous,

                    message,
                ].slice(-MAX_VISIBLE_MESSAGES);
            });
        };

        socket.on(
            "classroom:chat:message",

            handleMessage,
        );

        // ============================================
        // REMOVE CHAT LISTENER ON UNMOUNT
        // ============================================

        return () => {
            lifecycleRef.current += 1;

            isSendingRef.current = false;

            socket.off(
                "classroom:chat:message",

                handleMessage,
            );
        };
    }, [socket, liveSessionId]);

    // ============================================
    // SEND CLASSROOM MESSAGE
    // ============================================

    const sendMessage = async (
        message: string,
    ): Promise<boolean> => {
        if (isSendingRef.current) {
            return false;
        }

        const normalizedMessage =
            message.trim();

        setErrorMessage(null);

        // ============================================
        // VALIDATE MESSAGE
        // ============================================

        if (!normalizedMessage) {
            setErrorMessage(
                "Message cannot be empty.",
            );

            return false;
        }

        if (
            normalizedMessage.length >
            MAX_CLASSROOM_MESSAGE_LENGTH
        ) {
            setErrorMessage(
                `Message cannot exceed ${MAX_CLASSROOM_MESSAGE_LENGTH} characters.`,
            );

            return false;
        }

        if (!socket.connected) {
            setErrorMessage(
                "The classroom connection is unavailable.",
            );

            return false;
        }

        // ============================================
        // PREVENT CONCURRENT SEND REQUESTS
        // ============================================

        const lifecycle =
            lifecycleRef.current;

        isSendingRef.current = true;

        setIsSending(true);

        try {
            const result = await socket
                .timeout(CHAT_TIMEOUT_MS)
                .emitWithAck(
                    "classroom:chat:send",

                    {
                        liveSessionId,

                        message: normalizedMessage,
                    },
                );

            if (
                lifecycle !== lifecycleRef.current
            ) {
                return false;
            }

            // ============================================
            // HANDLE SERVER REJECTION
            // ============================================

            if (!result.success) {
                setErrorMessage(
                    result.message,
                );

                return false;
            }

            // Do not append the message manually.
            // The server broadcasts it to all members,
            // including the sender.

            return true;
        } catch {
            if (
                lifecycle === lifecycleRef.current
            ) {
                setErrorMessage(
                    "Message delivery could not be confirmed. Check the chat before sending again.",
                );
            }

            return false;
        } finally {
            if (
                lifecycle === lifecycleRef.current
            ) {
                isSendingRef.current = false;

                setIsSending(false);
            }
        }
    };

    return {
        messages,

        isSending,

        errorMessage,

        sendMessage,

        clearError: () => setErrorMessage(null),
    };
}