import { Wallet, Plus, ShieldCheck } from "lucide-react";

import type { StudentWallet } from "../../../types/studentWallet";

import { formatMoney } from "../../../utils/finance";

interface StudentWalletBalanceCardProps {
  wallet: StudentWallet;

  onRecharge: () => void;

  isRechargeDisabled?: boolean;
}

export default function StudentWalletBalanceCard({
  wallet,

  onRecharge,

  isRechargeDisabled = false,
}: StudentWalletBalanceCardProps) {
  return (
    <section
      className="
        relative overflow-hidden rounded-2xl
        bg-gradient-to-br from-slate-950
        via-slate-900 to-emerald-950
        p-6 text-white shadow-lg
        sm:p-8
      "
    >
      {/* DECORATIVE BACKGROUND */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -right-20 -top-24 h-72 w-72
          rounded-full bg-emerald-500/10
        "
      />

      {/* CARD CONTENT */}

      <div className="relative flex flex-col gap-8">
        {/* CARD HEADER */}

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <Wallet className="h-5 w-5 text-emerald-300" />
            </div>

            <div>
              <h2 className="text-lg font-semibold">EDUCATE Wallet</h2>

              <p className="text-xs text-slate-400">Learning balance</p>
            </div>
          </div>

          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            INR
          </span>
        </div>

        {/* AVAILABLE BALANCE */}

        <div>
          <p className="text-sm font-medium text-slate-300">Available balance</p>

          <p className="mt-2 break-words text-4xl font-bold tracking-tight sm:text-5xl">
            {formatMoney(wallet.availableBalance)}
          </p>
        </div>

        {/* CARD ACTIONS */}

        <div className="flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />

            <span>No expiry. Non-withdrawable balance.</span>
          </div>

          <button
            type="button"
            onClick={onRecharge}
            disabled={isRechargeDisabled}
            className="
              inline-flex items-center justify-center
              gap-2 rounded-xl bg-emerald-400
              px-5 py-3 text-sm font-semibold
              text-slate-950 transition-colors
              hover:bg-emerald-300
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-emerald-300
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <Plus className="h-4 w-4" />
            Add money
          </button>
        </div>
      </div>
    </section>
  );
}
