import { ArrowDownLeft, ArrowUpRight, ShoppingBag, RotateCcw } from "lucide-react";

import FinanceStatCard from "../../common/finance/FinanceStatCard";

import type { StudentWallet } from "../../../types/studentWallet";

import { formatMoney } from "../../../utils/finance";

interface StudentWalletSummaryProps {
  wallet: StudentWallet;
}

export default function StudentWalletSummary({ wallet }: StudentWalletSummaryProps) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold text-slate-900">Wallet summary</h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* TOTAL RECHARGED */}

        <FinanceStatCard
          label="Total recharged"
          value={formatMoney(wallet.totalRecharged)}
          icon={ArrowDownLeft}
          variant="green"
        />

        {/* TOTAL REFUNDED */}

        <FinanceStatCard
          label="Total refunded"
          value={formatMoney(wallet.totalRefunded)}
          icon={RotateCcw}
          variant="blue"
        />

        {/* TOTAL SPENT */}

        <FinanceStatCard
          label="Total spent"
          value={formatMoney(wallet.totalSpent)}
          icon={ShoppingBag}
          variant="slate"
        />

        {/* TOTAL RECHARGE REVERSALS */}

        <FinanceStatCard
          label="Recharge reversals"
          value={formatMoney(wallet.totalRechargeReversed)}
          icon={ArrowUpRight}
          variant="amber"
        />
      </div>
    </section>
  );
}
