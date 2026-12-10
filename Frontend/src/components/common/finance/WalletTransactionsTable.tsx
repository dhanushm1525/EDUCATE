import type { WalletTransaction } from "../../../types/finance";

import { formatMoney, formatFinanceDate, getWalletTransactionLabel } from "../../../utils/finance";

interface WalletTransactionsTableProps {
  transactions: WalletTransaction[];
}

function BalanceChange({ amount }: { amount: number }) {
  if (amount === 0) {
    return <span className="text-gray-400">—</span>;
  }

  const isCredit = amount > 0;

  return (
    <span className={`font-medium ${isCredit ? "text-emerald-600" : "text-red-600"}`}>
      {isCredit ? "+" : ""}

      {formatMoney(amount)}
    </span>
  );
}

export default function WalletTransactionsTable({ transactions }: WalletTransactionsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-4">Transaction</th>

            <th className="px-4 py-4">Amount</th>

            <th className="px-4 py-4">Available change</th>

            <th className="px-4 py-4">Pending change</th>

            <th className="px-4 py-4">Reserved change</th>

            <th className="px-4 py-4">Available after</th>

            <th className="px-4 py-4">Date</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {transactions.map((transaction) => (
            <tr
              key={transaction.transactionId}

              className="hover:bg-gray-50"
            >
              <td className="px-4 py-4">
                <p className="font-medium text-gray-900">
                  {getWalletTransactionLabel(transaction.type)}
                </p>

                <p className="mt-1 max-w-xs whitespace-normal text-xs text-gray-500">
                  {transaction.description}
                </p>
              </td>

              <td className="px-4 py-4 font-medium text-gray-900">
                {formatMoney(transaction.amount)}
              </td>

              <td className="px-4 py-4">
                <BalanceChange amount={transaction.availableBalanceChange} />
              </td>

              <td className="px-4 py-4">
                <BalanceChange amount={transaction.pendingBalanceChange} />
              </td>

              <td className="px-4 py-4">
                <BalanceChange amount={transaction.reservedBalanceChange} />
              </td>

              <td className="px-4 py-4 font-semibold text-gray-900">
                {formatMoney(transaction.availableBalanceAfter)}
              </td>

              <td className="px-4 py-4 text-gray-500">
                {formatFinanceDate(transaction.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
