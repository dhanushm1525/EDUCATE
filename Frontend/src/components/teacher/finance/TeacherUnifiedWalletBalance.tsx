import { Wallet, Plus, ArrowUpRight, Clock, Lock, Info } from "lucide-react";

import type { Wallet as TeacherWallet } from "../../../types/finance";
import type { StudentWallet } from "../../../types/studentWallet";

import { formatMoney } from "../../../utils/finance";

// ============================================
// COMPONENT PROPS
// ============================================

interface TeacherUnifiedWalletBalanceProps {
  earningsWallet: TeacherWallet;

  learnerWallet: StudentWallet;

  onRecharge: () => void;

  onWithdraw: () => void;

  isRechargeDisabled?: boolean;

  isWithdrawalDisabled?: boolean;
}

// ============================================
// UNIFIED TEACHER WALLET BALANCE
// ============================================

export default function TeacherUnifiedWalletBalance({
  earningsWallet,
  learnerWallet,
  onRecharge,
  onWithdraw,
  isRechargeDisabled = false,
  isWithdrawalDisabled = false,
}: TeacherUnifiedWalletBalanceProps) {
  // ============================================
  // WALLET BALANCES
  // ============================================

  const rechargeAndRefundBalance = learnerWallet.availableBalance;

  const availableEarnings = earningsWallet.availableBalance;

  const pendingEarnings = earningsWallet.pendingBalance;

  const reservedEarnings = earningsWallet.reservedBalance;

  const totalAvailableBalance = rechargeAndRefundBalance + availableEarnings;

  const withdrawableBalance = availableEarnings;

  const canWithdraw =
    Number.isSafeInteger(withdrawableBalance) && withdrawableBalance > 0 && !isWithdrawalDisabled;

  return (
    <div className="space-y-4">
      {/* ============================================ */}
      {/* MAIN WALLET CARD */}
      {/* ============================================ */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <Wallet className="h-6 w-6 text-emerald-400" />
              </div>

              <div>
                <h2 className="text-lg font-semibold">My Wallet</h2>

                <p className="text-sm text-slate-400">EDUCATE Wallet</p>
              </div>
            </div>
          </div>

          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            INR
          </span>
        </div>

        {/* TOTAL AVAILABLE BALANCE */}

        <div className="mt-8">
          <p className="text-sm font-medium text-slate-400">Total available balance</p>

          <p className="mt-2 break-words text-4xl font-bold tracking-tight sm:text-5xl">
            {formatMoney(totalAvailableBalance)}
          </p>
        </div>

        {/* WALLET BALANCE BREAKDOWN */}

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-slate-400">Recharge &amp; refunds</p>

            <p className="mt-2 break-words text-xl font-semibold">
              {formatMoney(rechargeAndRefundBalance)}
            </p>

            <p className="mt-1 text-xs text-slate-400">Platform purchases only</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-slate-400">Available earnings</p>

            <p className="mt-2 break-words text-xl font-semibold text-emerald-400">
              {formatMoney(availableEarnings)}
            </p>

            <p className="mt-1 text-xs text-slate-400">Eligible for withdrawal</p>
          </div>
        </div>

        {/* WALLET ACTIONS */}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRecharge}
            disabled={isRechargeDisabled}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Recharge Wallet
          </button>

          <button
            type="button"
            onClick={onWithdraw}
            disabled={!canWithdraw}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowUpRight className="h-4 w-4" />
            Withdraw Earnings
          </button>
        </div>
      </div>

      {/* ============================================ */}
      {/* PENDING AND RESERVED EARNINGS */}
      {/* ============================================ */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* PENDING EARNINGS */}

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-amber-50 p-3">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-500">Pending earnings</p>

              <p className="mt-1 break-words text-2xl font-bold text-gray-900">
                {formatMoney(pendingEarnings)}
              </p>

              <p className="mt-1 text-xs text-gray-500">Earnings awaiting release</p>
            </div>
          </div>
        </div>

        {/* RESERVED EARNINGS */}

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-blue-50 p-3">
              <Lock className="h-5 w-5 text-blue-600" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-500">Reserved earnings</p>

              <p className="mt-1 break-words text-2xl font-bold text-gray-900">
                {formatMoney(reservedEarnings)}
              </p>

              <p className="mt-1 text-xs text-gray-500">Reserved for withdrawal requests</p>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* WALLET RESTRICTIONS */}
      {/* ============================================ */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

        <div className="space-y-1 text-sm text-blue-800">
          <p className="font-semibold">Wallet information</p>

          <p>
            Only available teacher earnings can be withdrawn. Recharge and refund balances cannot be
            withdrawn.
          </p>

          <p>Pending and reserved earnings are excluded from your available balance.</p>
        </div>
      </div>
    </div>
  );
}
