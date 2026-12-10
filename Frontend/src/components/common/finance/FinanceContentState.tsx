import type { ReactNode } from "react";

import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";

interface FinanceContentStateProps {
  isLoading: boolean;

  errorMessage?: string | null;

  isEmpty?: boolean;

  emptyTitle?: string;

  emptyDescription?: string;

  onRetry?: () => void;

  children: ReactNode;
}

export default function FinanceContentState({
  isLoading,
  errorMessage,
  isEmpty = false,
  emptyTitle = "No records found",
  emptyDescription = "Your financial records will appear here.",
  onRetry,
  children,
}: FinanceContentStateProps) {
  // ============================================
  // LOADING STATE
  // ============================================

  if (isLoading) {
    return (
      <div role="status" className="flex min-h-48 flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />

        <p className="text-sm text-gray-500">Loading financial information...</p>
      </div>
    );
  }

  // ============================================
  // ERROR STATE
  // ============================================

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <AlertCircle className="h-9 w-9 text-red-500" />

        <h3 className="font-semibold text-gray-900">Unable to load information</h3>

        <p className="max-w-sm text-sm text-gray-500">{errorMessage}</p>

        {onRetry && (
          <button
            type="button"

            onClick={onRetry}

            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        )}
      </div>
    );
  }

  // ============================================
  // EMPTY STATE
  // ============================================

  if (isEmpty) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="rounded-full bg-gray-100 p-4">
          <Inbox className="h-8 w-8 text-gray-400" />
        </div>

        <h3 className="font-semibold text-gray-900">{emptyTitle}</h3>

        <p className="max-w-sm text-sm text-gray-500">{emptyDescription}</p>
      </div>
    );
  }

  // ============================================
  // SUCCESS STATE
  // ============================================

  return <>{children}</>;
}
