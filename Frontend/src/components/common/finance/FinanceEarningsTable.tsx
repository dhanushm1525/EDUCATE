import type { TeacherEarning } from "../../../types/finance";

import { formatMoney, formatFinanceDate, getRevenueSourceLabel } from "../../../utils/finance";

import FinanceStatusBadge from "./FinanceStatusBadge";

interface FinanceEarningsTableProps {
  earnings: TeacherEarning[];

  showTeacher?: boolean;
}

export default function FinanceEarningsTable({
  earnings,
  showTeacher = false,
}: FinanceEarningsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th className="px-4 py-4">Source</th>

            {showTeacher && <th className="px-4 py-4">Teacher</th>}

            <th className="px-4 py-4">Gross amount</th>

            <th className="px-4 py-4">Commission</th>

            <th className="px-4 py-4">Teacher earnings</th>

            <th className="px-4 py-4">Status</th>

            <th className="px-4 py-4">Date</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {earnings.map((earning) => (
            <tr
              key={earning.earningId}

              className="hover:bg-gray-50"
            >
              <td className="px-4 py-4">
                <p className="font-medium text-gray-900">
                  {getRevenueSourceLabel(earning.sourceType)}
                </p>

                <p title={earning.sourceId} className="mt-1 text-xs text-gray-500">
                  ID: {earning.sourceId.slice(-8)}
                </p>
              </td>

              {showTeacher && (
                <td title={earning.teacherId} className="px-4 py-4 text-gray-600">
                  {earning.teacherId.slice(-8)}
                </td>
              )}

              <td className="px-4 py-4 font-medium text-gray-900">
                {formatMoney(earning.grossAmount)}
              </td>

              <td className="px-4 py-4">
                <p className="font-medium text-gray-700">{formatMoney(earning.commissionAmount)}</p>

                <p className="mt-1 text-xs text-gray-500">{earning.commissionPercentage}%</p>
              </td>

              <td className="px-4 py-4 font-semibold text-emerald-600">
                {formatMoney(earning.teacherAmount)}
              </td>

              <td className="px-4 py-4">
                <FinanceStatusBadge status={earning.status} />
              </td>

              <td className="px-4 py-4 text-gray-500">{formatFinanceDate(earning.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
