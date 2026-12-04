import { ClipboardList, Plus } from "lucide-react";

import { Button } from "../../../common/ui/Button";
import { WrittenAssignmentCard } from "./WrittenAssignmentCard";

import type { WrittenAssignment } from "../../../../types/writtenAssignment";

interface WrittenAssignmentListProps {
  assignments: WrittenAssignment[];
  onViewSubmissions: (assignment: WrittenAssignment) => void;
  onCreateAssignment: () => void;
}

export function WrittenAssignmentList({
  assignments,
  onViewSubmissions,
  onCreateAssignment,
}: WrittenAssignmentListProps) {
  if (assignments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/10">
          <ClipboardList size={25} className="text-violet-400" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-white">No written assignments yet</h2>

        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Create a written assignment for this lesson. Students will be able to upload their PDF
          submissions.
        </p>

        <div className="mt-6">
          <Button onClick={onCreateAssignment}>
            <Plus size={16} />
            Create First Assignment
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Created Assignments</h2>
          <p className="mt-1 text-sm text-slate-400">
            {assignments.length} {assignments.length === 1 ? "assignment" : "assignments"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {assignments.map((assignment) => (
          <WrittenAssignmentCard
            key={assignment.writtenAssignmentId}
            assignment={assignment}
            onViewSubmissions={onViewSubmissions}
          />
        ))}
      </div>
    </div>
  );
}
