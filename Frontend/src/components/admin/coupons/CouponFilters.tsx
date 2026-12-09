import { Search, RotateCcw } from "lucide-react";

import { Button } from "../../common/ui/Button";

import { Select } from "../../common/ui/Select";

import type { CouponActiveFilter, CouponDiscountFilter } from "../../../hooks/useAdminCoupons";

interface CouponFiltersProps {
  search: string;

  activeFilter: CouponActiveFilter;

  discountFilter: CouponDiscountFilter;

  disabled?: boolean;

  onSearchChange: (value: string) => void;

  onActiveFilterChange: (value: CouponActiveFilter) => void;

  onDiscountFilterChange: (value: CouponDiscountFilter) => void;

  onReset: () => void;
}

const activeOptions = [
  { label: "All activation states", value: "all" },
  { label: "Enabled", value: "active" },
  { label: "Disabled", value: "inactive" },
];

const discountOptions = [
  { label: "All discount types", value: "all" },
  { label: "Percentage", value: "percentage" },
  { label: "Fixed amount", value: "fixed" },
];

export default function CouponFilters({
  search,
  activeFilter,
  discountFilter,
  disabled = false,
  onSearchChange,
  onActiveFilterChange,
  onDiscountFilterChange,
  onReset,
}: CouponFiltersProps) {
  const hasFilters = search.length > 0 || activeFilter !== "all" || discountFilter !== "all";

  return (
    <div
      className="
        flex flex-col gap-3
        rounded-xl border border-slate-800
        bg-slate-900 p-4
        lg:flex-row lg:items-center
      "
    >
      {/* Search */}
      <div className="relative flex-1">
        <Search
          size={16}
          className="
            absolute left-3 top-1/2
            -translate-y-1/2 text-slate-500
          "
        />

        <input
          type="search"
          aria-label="Search coupons"
          placeholder="Search coupons..."
          value={search}
          maxLength={100}
          disabled={disabled}
          onChange={(event) => onSearchChange(event.target.value)}
          className="
            w-full rounded-md border
            border-slate-700 bg-slate-800
            py-2.5 pl-9 pr-3 text-sm
            text-white outline-none
            placeholder:text-slate-500
            focus:border-blue-500
            disabled:opacity-50
          "
        />
      </div>

      {/* Activation filter */}
      <Select
        aria-label="Coupon activation state"
        options={activeOptions}
        value={activeFilter}
        disabled={disabled}
        onChange={(event) => onActiveFilterChange(event.target.value as CouponActiveFilter)}
      />

      {/* Discount type filter */}
      <Select
        aria-label="Coupon discount type"
        options={discountOptions}
        value={discountFilter}
        disabled={disabled}
        onChange={(event) => onDiscountFilterChange(event.target.value as CouponDiscountFilter)}
      />

      {/* Reset */}
      <Button
        type="button"
        variant="secondary"
        disabled={disabled || !hasFilters}
        onClick={onReset}
      >
        <RotateCcw size={15} />
        Reset
      </Button>
    </div>
  );
}
