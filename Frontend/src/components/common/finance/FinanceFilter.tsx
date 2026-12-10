import { useId } from "react";

interface FinanceFilterOption {
  label: string;

  value: string;
}

interface FinanceFilterProps<T extends string> {
  label: string;

  value?: T;

  options: {
    label: string;
    value: T;
  }[];

  onChange: (value: T | undefined) => void;

  allLabel?: string;

  disabled?: boolean;
}

export default function FinanceFilter<T extends string>({
  label,
  value,
  options,
  onChange,
  allLabel = "All",
  disabled = false,
}: FinanceFilterProps<T>) {
  const id = useId();

  const allOption: FinanceFilterOption = {
    label: allLabel,

    value: "",
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-500">
        {label}
      </label>

      <select
        id={id}

        value={value ?? ""}

        disabled={disabled}

        onChange={(event) => {
          const selectedOption = options.find((option) => option.value === event.target.value);

          onChange(selectedOption?.value);
        }}

        className="min-w-36 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
      >
        <option value={allOption.value}>{allOption.label}</option>

        {options.map((option) => (
          <option
            key={option.value}

            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
