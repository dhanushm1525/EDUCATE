import { Search, X } from "lucide-react";

import type { FormEvent } from "react";

import { Button } from "../../common/ui/Button";

import type { LiveSessionStatus } from "../../../types/liveSession";

interface LiveSessionFiltersProps {
  search: string;

  status: LiveSessionStatus | "";

  onSearchChange: (value: string) => void;

  onStatusChange: (value: LiveSessionStatus | "") => void;

  onSearch: () => void;

  onClear: () => void;
}

export default function LiveSessionFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
  onSearch,
  onClear,
}: LiveSessionFiltersProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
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
          size={17}
          className="
            pointer-events-none absolute left-3
            top-1/2 -translate-y-1/2
            text-slate-500
          "
        />

        <input
          type="search"
          value={search}
          maxLength={150}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search live sessions..."
          aria-label="Search live sessions"
          className="
            w-full rounded-lg border border-slate-700
            bg-slate-950 py-2.5 pl-10 pr-4
            text-sm text-white
            placeholder:text-slate-500
            focus:border-indigo-500 focus:outline-none
            focus:ring-1 focus:ring-indigo-500
          "
        />
      </div>

      {/* Status filter */}

      <select
        value={status}
        aria-label="Filter live sessions by status"
        onChange={(event) => onStatusChange(event.target.value as LiveSessionStatus | "")}
        className="
          rounded-lg border border-slate-700
          bg-slate-950 px-4 py-2.5
          text-sm text-slate-200
          focus:border-indigo-500 focus:outline-none
          focus:ring-1 focus:ring-indigo-500
        "
      >
        <option value="">All statuses</option>

        <option value="draft">Draft</option>

        <option value="scheduled">Scheduled</option>

        <option value="live">Live</option>

        <option value="completed">Completed</option>

        <option value="cancelled">Cancelled</option>
      </select>

      <Button type="submit">
        <Search size={16} />
        Search
      </Button>

      {(search || status) && (
        <Button type="button" variant="secondary" onClick={onClear}>
          <X size={16} />
          Clear
        </Button>
      )}
    </form>
  );
}
