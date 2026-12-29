import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";

import { X } from "lucide-react";

// ============================================
// MODAL PROPS
// ============================================

interface ModalProps {
  open: boolean;

  onClose: () => void;

  title: string;

  description?: string;

  children: ReactNode;

  width?: "sm" | "md" | "lg";

  theme?: "light" | "dark";

  closeDisabled?: boolean;
}

// ============================================
// MODAL WIDTH
// ============================================

const widthClasses = {
  sm: "max-w-sm",

  md: "max-w-md",

  lg: "max-w-lg",
};

// ============================================
// SHARED MODAL
// ============================================

export function Modal({
  open,

  onClose,

  title,

  description,

  children,

  width = "md",

  theme = "dark",

  closeDisabled = false,
}: ModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const descriptionId = useId();

  const isDark = theme === "dark";

  // ============================================
  // OPEN ACCESSIBLE DIALOG
  // ============================================

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  // ============================================
  // CLOSE MODAL
  // ============================================

  const handleClose = () => {
    if (closeDisabled) return;

    onClose();
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={
        description
          ? descriptionId
          : undefined
      }
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();

        handleClose();
      }}
      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          handleClose();
        }
      }}
      className={`
        fixed inset-0 m-auto
        w-[calc(100%_-_2rem)]
        ${widthClasses[width]}
        max-h-[calc(100dvh-2rem)]
        overflow-hidden rounded-xl
        border p-0 shadow-2xl
        backdrop:bg-black/60
        backdrop:backdrop-blur-sm
        ${
          isDark
            ? "border-slate-700 bg-slate-900 text-white"
            : "border-slate-200 bg-white text-slate-900"
        }
      `}
    >
      <div
        className="
          flex max-h-[calc(100dvh-2rem)]
          flex-col overflow-hidden
        "
      >
        {/* ========================================
            FIXED MODAL HEADER
        ======================================== */}

        <div
          className={`
            flex shrink-0 items-start
            justify-between gap-4
            border-b px-5 py-5 sm:px-6
            ${
              isDark
                ? "border-slate-800"
                : "border-slate-200"
            }
          `}
        >
          <div className="min-w-0">
            <h2
              id={titleId}
              className={`
                text-lg font-semibold
                ${
                  isDark
                    ? "text-white"
                    : "text-slate-900"
                }
              `}
            >
              {title}
            </h2>

            {description && (
              <p
                id={descriptionId}
                className={`
                  mt-2 text-sm leading-6
                  ${
                    isDark
                      ? "text-slate-400"
                      : "text-slate-500"
                  }
                `}
              >
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={closeDisabled}
            aria-label="Close modal"
            className={`
              shrink-0 rounded-lg p-1.5
              transition
              disabled:cursor-not-allowed
              disabled:opacity-40
              ${
                isDark
                  ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              }
            `}
          >
            <X size={19} />
          </button>
        </div>

        {/* ========================================
            SCROLLABLE MODAL CONTENT
        ======================================== */}

        <div
          className="
            min-h-0 flex-1
            overflow-y-auto
            overscroll-contain
            px-5 py-5 sm:px-6
          "
        >
          {children}
        </div>
      </div>
    </dialog>
  );
}