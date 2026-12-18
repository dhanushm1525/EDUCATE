import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import { AlertCircle, Loader2, MessageSquare, Send, X } from "lucide-react";

import { MAX_CLASSROOM_MESSAGE_LENGTH, useClassroomChat } from "../../../hooks/useClassroomChat";

import type { ClassroomSocket } from "../../../types/classroomSocket";

interface ClassroomChatPanelProps {
  socket: ClassroomSocket;
  liveSessionId: string;
  currentUserId: string;
  isVisible?: boolean;
}

// ============================================
// MESSAGE TIMESTAMP FORMATTER
// ============================================

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
});

function formatMessageTime(value: string): string {
  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? timeFormatter.format(date) : "";
}

// ============================================
// CLASSROOM CHAT PANEL
// ============================================

export default function ClassroomChatPanel({
  socket,
  liveSessionId,
  currentUserId,
  isVisible = true,
}: ClassroomChatPanelProps) {
  const [draft, setDraft] = useState("");

  const messagesRef = useRef<HTMLDivElement | null>(null);

  // ============================================
  // CLASSROOM CHAT HOOK
  // ============================================

  const { messages, isSending, errorMessage, sendMessage, clearError } = useClassroomChat(
    socket,
    liveSessionId,
  );

  // ============================================
  // SCROLL TO LATEST MESSAGE
  // ============================================

  useEffect(() => {
    const container = messagesRef.current;

    if (container && isVisible) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isVisible]);

  // ============================================
  // SUBMIT MESSAGE
  // ============================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    const message = draft.trim();

    if (!message || isSending) {
      return;
    }

    const sent = await sendMessage(message);

    if (sent) {
      setDraft("");
    }
  };

  // ============================================
  // DERIVED INPUT STATE
  // ============================================

  const canSend =
    draft.trim().length > 0 && draft.length <= MAX_CLASSROOM_MESSAGE_LENGTH && !isSending;

  // ============================================
  // CHAT INTERFACE
  // ============================================

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {/* ============================================
          CHAT HEADER
          ============================================ */}

      <div className="flex shrink-0 items-center gap-2 border-b border-slate-700/60 px-4 py-4">
        <MessageSquare size={19} className="text-indigo-400" />

        <h3 className="font-semibold text-white">Classroom Chat</h3>
      </div>

      {/* ============================================
          MESSAGE LIST
          ============================================ */}

      <div
        ref={messagesRef}
        role="log"
        aria-label="Classroom messages"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4"
      >
        {messages.length === 0 ? (
          // EMPTY CHAT STATE

          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare size={30} className="text-slate-600" />

            <p className="mt-3 text-sm font-medium text-slate-400">No messages yet</p>

            <p className="mt-1 text-xs text-slate-500">Start the classroom conversation.</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.sender.userId === currentUserId;

            const isHost = message.sender.classroomRole === "host";

            return (
              <article
                key={message.messageId}
                className={`flex flex-col ${isOwnMessage ? "items-end" : "items-start"}`}
              >
                {/* SENDER INFORMATION */}

                <div
                  className={`mb-1 flex max-w-full flex-wrap items-center gap-2 ${
                    isOwnMessage ? "justify-end" : "justify-start"
                  }`}
                >
                  <span className="break-all text-xs font-medium text-slate-300">
                    {isOwnMessage ? "You" : message.sender.displayName}
                  </span>

                  {isHost && (
                    <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-400">
                      Host
                    </span>
                  )}
                </div>

                {/* MESSAGE CONTENT */}

                <div
                  className={`max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    isOwnMessage
                      ? "rounded-tr-sm bg-indigo-600 text-white"
                      : "rounded-tl-sm bg-slate-800 text-slate-200"
                  }`}
                >
                  {message.message}
                </div>

                {/* MESSAGE TIMESTAMP */}

                <span className="mt-1 text-[10px] text-slate-500">
                  {formatMessageTime(message.sentAt)}
                </span>
              </article>
            );
          })
        )}
      </div>

      {/* ============================================
          CHAT ERROR
          ============================================ */}

      {errorMessage && (
        <div
          role="alert"
          className="mx-3 mb-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-400" />

          <p className="flex-1 text-xs leading-relaxed text-amber-300">{errorMessage}</p>

          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss chat error"
            className="text-amber-400 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ============================================
          MESSAGE INPUT FORM
          ============================================ */}

      <form onSubmit={handleSubmit} className="shrink-0 border-t border-slate-700/60 p-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Classroom chat message"
            value={draft}
            placeholder="Type a message..."
            maxLength={MAX_CLASSROOM_MESSAGE_LENGTH}
            disabled={isSending}
            onChange={(event) => {
              setDraft(event.target.value);

              if (errorMessage) {
                clearError();
              }
            }}
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500 disabled:opacity-50"
          />

          {/* SEND BUTTON */}

          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>

        {/* MESSAGE INFORMATION */}

        <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
          <span>Visible to everyone in the classroom</span>

          <span>
            {draft.length}/{MAX_CLASSROOM_MESSAGE_LENGTH}
          </span>
        </div>
      </form>
    </section>
  );
}
