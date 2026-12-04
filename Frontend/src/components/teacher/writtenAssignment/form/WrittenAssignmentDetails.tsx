import { FileText } from "lucide-react";

import { Input } from "../../../common/ui/Input";
import { Textarea } from "../../../common/ui/Textarea";

import { WrittenAssignmentFormSection } from "./WrittenAssignmentFormSection";

interface WrittenAssignmentDetailsProps {
  title: string;
  description: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

export function WrittenAssignmentDetails({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
}: WrittenAssignmentDetailsProps) {
  return (
    <WrittenAssignmentFormSection
      title="Assignment Details"
      description="Provide the basic information about this written assignment."
      icon={<FileText size={20} />}
    >
      <Input
        id="written-assignment-title"
        label="Assignment Title *"
        type="text"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="e.g. React Hooks Research Assignment"
        maxLength={100}
        required
      />

      <div className="space-y-2">
        <Textarea
          id="written-assignment-description"
          label="Instructions and Description"
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Explain the task, requirements, expected content and submission instructions..."
          maxLength={2000}
          rows={6}
        />

        <p className="text-right text-xs tabular-nums text-slate-500">
          {description.length}/2000 characters
        </p>
      </div>
    </WrittenAssignmentFormSection>
  );
}
