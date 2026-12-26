import {
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import FinancePagination from "../../common/finance/FinancePagination";

import { STUDENT_WALLET_TRANSACTION_FILTERS } from "../../../constants/studentWallet";

import { formatMoney, formatFinanceDate } from "../../../utils/finance";

import {
  formatStudentWalletBalanceChange,
  getStudentWalletTransactionLabel,
} from "../../../utils/studentWallet";

import type {
  StudentWalletTransactionType,
  StudentWalletTransactionsResult,
} from "../../../types/studentWallet";

interface StudentWalletTransactionsTableProps {
  result: StudentWalletTransactionsResult | null;

  isLoading: boolean;

  errorMessage: string | null;

  selectedType?: StudentWalletTransactionType;

  onTypeChange: (type?: StudentWalletTransactionType) => void;

  onPageChange: (page: number) => void;

  onRetry: () => void;
}

export default function StudentWalletTransactionsTable({
  result,

  isLoading,

  errorMessage,

  selectedType,

  onTypeChange,

  onPageChange,

  onRetry,
}: StudentWalletTransactionsTableProps) {
  const transactions = result?.transactions ?? [];

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* TABLE HEADER */}

      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Transaction history</h2>

          <p className="mt-1 text-sm text-slate-500">Track your wallet credits and purchases.</p>
        </div>

        {/* TRANSACTION FILTER */}

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter wallet transactions"
            value={selectedType ?? "all"}
            onChange={(event) => {
              const value = event.target.value;

              onTypeChange(value === "all" ? undefined : (value as StudentWalletTransactionType));
            }}
            className="
              w-full rounded-lg border border-slate-200
              bg-white px-3 py-2 text-sm text-slate-700
              outline-none focus:border-emerald-500
              sm:w-auto
            "
          >
            {STUDENT_WALLET_TRANSACTION_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Refresh transactions"
            onClick={onRetry}
            disabled={isLoading}
            className="
              rounded-lg border border-slate-200
              p-2.5 text-slate-600
              hover:bg-slate-50
              disabled:opacity-50
            "
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* LOADING STATE */}

      {isLoading ? (
        <div role="status" className="flex flex-col items-center justify-center gap-3 p-12">
          <LoaderCircle className="h-7 w-7 animate-spin text-emerald-600" />

          <p className="text-sm text-slate-500">Loading transactions...</p>
        </div>
      ) : errorMessage ? (
        /* ERROR STATE */

        <div role="alert" className="flex flex-col items-center gap-3 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-500" />

          <p className="text-sm text-red-600">{errorMessage}</p>

          <button
            type="button"
            onClick={onRetry}
            className="
              rounded-lg border border-slate-200
              px-4 py-2 text-sm font-medium
              text-slate-700 hover:bg-slate-50
            "
          >
            Try again
          </button>
        </div>
      ) : transactions.length === 0 ? (
        /* EMPTY STATE */

        <div className="flex flex-col items-center gap-3 p-12 text-center">
          <div className="rounded-full bg-slate-100 p-4">
            <ReceiptText className="h-8 w-8 text-slate-400" />
          </div>

          <h3 className="font-semibold text-slate-800">No transactions found</h3>

          <p className="max-w-sm text-sm text-slate-500">
            {selectedType
              ? "There are no transactions matching the selected filter."
              : "Your wallet transactions will appear here."}
          </p>
        </div>
      ) : (
        /* TRANSACTION TABLE */

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-4">
                  Transaction
                </th>

                <th scope="col" className="px-5 py-4">
                  Date
                </th>

                <th scope="col" className="px-5 py-4 text-right">
                  Amount
                </th>

                <th scope="col" className="px-5 py-4 text-right">
                  Balance after
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {transactions.map((transaction) => {
                const isCredit = transaction.balanceChange > 0;

                return (
                  <tr
                    key={transaction.transactionId}
                    className="transition-colors hover:bg-slate-50"
                  >
                    {/* TRANSACTION TYPE */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            isCredit ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-5 w-5" />
                          ) : (
                            <ArrowUpRight className="h-5 w-5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800">
                            {getStudentWalletTransactionLabel(transaction.type)}
                          </p>

                          <p className="mt-1 max-w-xs break-words text-xs text-slate-500">
                            {transaction.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* TRANSACTION DATE */}

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                      {formatFinanceDate(transaction.createdAt)}
                    </td>

                    {/* TRANSACTION AMOUNT */}

                    <td
                      className={`whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums ${
                        isCredit ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {formatStudentWalletBalanceChange(transaction.balanceChange)}
                    </td>

                    {/* BALANCE AFTER TRANSACTION */}

                    <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-medium tabular-nums text-slate-800">
                      {formatMoney(transaction.balanceAfter)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* PAGINATION */}

      {!isLoading && !errorMessage && result && (
        <FinancePagination
          pagination={{
            page: result.page,

            limit: result.limit,

            total: result.total,

            totalPages: result.totalPages,
          }}
          onPageChange={onPageChange}
        />
      )}
    </section>
  );
}
