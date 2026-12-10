import { useId, useState } from "react";

import type { FormEvent } from "react";

import { Search, X } from "lucide-react";

interface TeacherFinanceFilterProps {
  value?: string;

  onChange: (teacherId?: string) => void;
}

export default function TeacherFinanceFilter({ value, onChange }: TeacherFinanceFilterProps) {
  const id = useId();

  const [teacherId, setTeacherId] = useState(value ?? "");

  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedId = teacherId.trim().toLowerCase();

    if (normalizedId && !/^[0-9a-f]{24}$/.test(normalizedId)) {
      setErrorMessage("Enter a valid 24-character teacher ID.");

      return;
    }

    setErrorMessage("");

    onChange(normalizedId || undefined);
  };

  const handleClear = () => {
    setTeacherId("");

    setErrorMessage("");

    onChange(undefined);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-500">
        Teacher ID
      </label>

      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          value={teacherId}
          maxLength={24}
          placeholder="Enter teacher ID"
          onChange={(event) => {
            setTeacherId(event.target.value);

            setErrorMessage("");
          }}
          className="w-48 rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />

        <button
          type="submit"
          aria-label="Filter by teacher"
          className="rounded-lg bg-blue-600 p-2.5 text-white hover:bg-blue-700"
        >
          <Search className="h-4 w-4" />
        </button>

        {(teacherId || value) && (
          <button
            type="button"
            aria-label="Clear teacher filter"
            onClick={handleClear}
            className="rounded-lg border border-gray-200 p-2.5 text-gray-500 hover:bg-gray-50"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-red-600">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
