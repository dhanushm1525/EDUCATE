import type { FormEvent } from "react";

import { Search, X } from "lucide-react";

import type { Category } from "../../types/category";

import type { PublicLiveSessionSortBy } from "../../types/learnerLiveSession";

// ============================================
// FILTER VALUES
// ============================================

export interface PublicLiveSessionFilterValues {
  search: string;

  categoryId: string;

  sortBy: PublicLiveSessionSortBy;

  availableSeatsOnly: boolean;
}

// ============================================
// FILTER PROPS
// ============================================

interface PublicLiveSessionFiltersProps {
  values: PublicLiveSessionFilterValues;

  categories: Category[];

  isLoadingCategories: boolean;

  onChange: (values: PublicLiveSessionFilterValues) => void;

  onApply: () => void;

  onClear: () => void;
}

// ============================================
// SHARED FIELD STYLES
// ============================================

const fieldClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

// ============================================
// PUBLIC LIVE SESSION FILTERS
// ============================================

export default function PublicLiveSessionFilters({
  values,
  categories,
  isLoadingCategories,
  onChange,
  onApply,
  onClear,
}: PublicLiveSessionFiltersProps) {
  // ============================================
  // UPDATE FILTER
  // ============================================

  const updateFilter = <K extends keyof PublicLiveSessionFilterValues>(
    key: K,

    value: PublicLiveSessionFilterValues[K],
  ): void => {
    onChange({
      ...values,

      [key]: value,
    });
  };

  // ============================================
  // APPLY FILTERS
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    onApply();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="grid gap-4 md:grid-cols-3">
        {/* SEARCH */}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Search</span>

          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              maxLength={150}
              value={values.search}
              placeholder="Search live sessions..."
              className={`${fieldClassName} pl-10`}
              onChange={(event) => {
                updateFilter("search", event.target.value);
              }}
            />
          </div>
        </label>

        {/* CATEGORY */}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Category</span>

          <select
            className={fieldClassName}
            disabled={isLoadingCategories}
            value={values.categoryId}
            onChange={(event) => {
              updateFilter("categoryId", event.target.value);
            }}
          >
            <option value="">
              {isLoadingCategories ? "Loading categories..." : "All categories"}
            </option>

            {categories.map((category) => (
              <option key={category.categoryId} value={category.categoryId}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        {/* SORT BY */}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Sort by</span>

          <select
            className={fieldClassName}
            value={values.sortBy}
            onChange={(event) => {
              updateFilter(
                "sortBy",

                event.target.value as PublicLiveSessionSortBy,
              );
            }}
          >
            <option value="upcoming">Upcoming</option>

            <option value="price_asc">Price: Low to High</option>

            <option value="price_desc">Price: High to Low</option>
          </select>
        </label>
      </div>

      {/* AVAILABILITY AND ACTIONS */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={values.availableSeatsOnly}
            onChange={(event) => {
              updateFilter(
                "availableSeatsOnly",

                event.target.checked,
              );
            }}
            className="h-4 w-4 accent-indigo-600"
          />
          Available seats only
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <X size={16} />
            Clear Filters
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Search size={16} />
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
