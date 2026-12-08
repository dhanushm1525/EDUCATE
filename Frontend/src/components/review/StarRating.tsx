import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  onChange?: (rating: number) => void;
  size?: number;
  disabled?: boolean;
}

export default function StarRating({
  rating,
  onChange,
  size = 20,
  disabled = false,
}: StarRatingProps) {
  const normalizedRating = Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0;

  return (
    <div
      className="inline-flex items-center gap-1"
      role={onChange ? "group" : "img"}
      aria-label={`Rating: ${normalizedRating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((value) => {
        const fillPercentage = Math.max(0, Math.min(1, normalizedRating - value + 1)) * 100;

        const star = (
          <span className="relative inline-flex" aria-hidden="true">
            <Star size={size} className="fill-slate-200 text-slate-300" />

            <span
              className="absolute inset-0 overflow-hidden"
              style={{
                width: `${fillPercentage}%`,
              }}
            >
              <Star size={size} className="fill-amber-400 text-amber-400" />
            </span>
          </span>
        );

        if (!onChange) {
          return <span key={value}>{star}</span>;
        }

        return (
          <button
            key={value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(value)}
            aria-label={`Rate ${value} out of 5`}
            aria-pressed={normalizedRating === value}
            className="
                            rounded p-0.5
                            transition-transform
                            hover:scale-110
                            focus-visible:outline-2
                            focus-visible:outline-indigo-600
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
          >
            {star}
          </button>
        );
      })}
    </div>
  );
}
