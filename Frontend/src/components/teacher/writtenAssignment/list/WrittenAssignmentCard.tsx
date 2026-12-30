import { ClipboardList, FileText, Users, Star } from "lucide-react";

import { Button } from "../../../common/ui/Button";

import type { WrittenAssignment } from "../../../../types/writtenAssignment";

interface WrittenAssignmentCardProps {
  assignment: WrittenAssignment;

  onViewSubmissions: (assignment: WrittenAssignment) => void;
}

export function WrittenAssignmentCard({
  assignment,
  onViewSubmissions,
}: WrittenAssignmentCardProps) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900 p-5 transition-colors hover:border-violet-500/40">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          {/* Assignment title */}

          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-white">{assignment.title}</h3>

            {assignment.isRequired && (
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
                Required
              </span>
            )}
          </div>

          {/* Assignment description */}

          {assignment.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-400">
              {assignment.description}
            </p>
          )}

          {/* Assignment metadata */}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Star size={15} className="text-amber-400" />

              <span>{assignment.maxMarks} marks</span>
            </div>
          </div>
        </div>

        {/* View submissions */}

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Button variant="secondary" size="sm" onClick={() => onViewSubmissions(assignment)}>
            <Users size={15} />
            View Submissions
          </Button>
        </div>
      </div>

      {/* Assignment type */}

      <div className="mt-5 flex items-center gap-2 border-t border-slate-800 pt-4 text-xs text-slate-500">
        <FileText size={14} />

        <span>PDF submission</span>

        <span className="mx-1">•</span>

        <ClipboardList size={14} />

        <span>Manual evaluation</span>
      </div>
    </article>
  );
}
