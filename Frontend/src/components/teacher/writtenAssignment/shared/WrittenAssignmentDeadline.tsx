import { CalendarClock } from "lucide-react";

interface WrittenAssignmentDeadlineProps {
  dueDate?: string | null;
  className?: string;
}

export function WrittenAssignmentDeadline({
  dueDate,
  className = "",
}: WrittenAssignmentDeadlineProps) {
  if (!dueDate) {
    return (
      <div className={`flex items-center gap-2 text-sm text-slate-400 ${className}`}>
        <CalendarClock size={16} />
        <span>No deadline</span>
      </div>
    );
  }

  const date = new Date(dueDate);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const formattedDate = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  return (
    <div className={`flex items-center gap-2 text-sm text-slate-400 ${className}`}>
      <CalendarClock size={16} />
      <span>Due: {formattedDate}</span>
    </div>
  );
}
