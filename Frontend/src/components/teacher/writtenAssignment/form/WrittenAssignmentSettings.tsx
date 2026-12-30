import { Award, GraduationCap } from "lucide-react";

import { Input } from "../../../common/ui/Input";

import { WrittenAssignmentFormSection } from "./WrittenAssignmentFormSection";

interface WrittenAssignmentSettingsProps {
  maxMarks: number;

  isRequired: boolean;

  onMaxMarksChange: (value: number) => void;

  onRequiredChange: (value: boolean) => void;
}

export function WrittenAssignmentSettings({
  maxMarks,
  isRequired,
  onMaxMarksChange,
  onRequiredChange,
}: WrittenAssignmentSettingsProps) {
  return (
    <WrittenAssignmentFormSection
      title="Assignment Settings"
      description="Configure marks and course completion requirements."
      icon={<Award size={20} />}
    >
      <div className="grid grid-cols-1 gap-5">
        {/* Maximum Marks */}

        <div className="space-y-2">
          <Input
            id="written-assignment-max-marks"
            label="Maximum Marks *"
            type="number"
            min={1}
            max={10000}
            step={1}
            value={maxMarks}
            onChange={(event) => onMaxMarksChange(Number(event.target.value))}
            required
          />

          <p className="text-xs text-slate-500">Maximum marks the student can earn.</p>
        </div>
      </div>

      {/* Required for Course Completion */}

      <div className="flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-800/60 p-4">
        <input
          id="written-assignment-required"
          type="checkbox"
          checked={isRequired}
          onChange={(event) => onRequiredChange(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-violet-500"
        />

        <div className="min-w-0">
          <label
            htmlFor="written-assignment-required"
            className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-white"
          >
            <GraduationCap size={17} className="text-violet-400" />
            Required for course completion
          </label>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Students must receive teacher approval for this assignment before it counts toward their
            course progress.
          </p>
        </div>
      </div>
    </WrittenAssignmentFormSection>
  );
}
