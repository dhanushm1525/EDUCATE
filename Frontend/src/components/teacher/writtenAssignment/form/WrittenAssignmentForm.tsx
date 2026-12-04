import { useState, type FormEvent } from "react";
import { ClipboardList } from "lucide-react";

import type { CreateWrittenAssignmentRequest } from "../../../../types/writtenAssignment";

import { WrittenAssignmentDetails } from "./WrittenAssignmentDetails";
import { WrittenAssignmentSettings } from "./WrittenAssignmentSettings";
import { WrittenAssignmentFormActions } from "./WrittenAssignmentFormActions";

interface WrittenAssignmentFormProps {
  onSubmit: (data: CreateWrittenAssignmentRequest) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function WrittenAssignmentForm({
  onSubmit,
  onCancel,
  loading = false,
}: WrittenAssignmentFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const [dueDate, setDueDate] = useState("");
  const [isRequired, setIsRequired] = useState(true);

  const [titleError, setTitleError] = useState("");
  const [marksError, setMarksError] = useState("");
  const [deadlineError, setDeadlineError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setTitleError("");
    setMarksError("");
    setDeadlineError("");

    let hasError = false;

    if (!title.trim()) {
      setTitleError("Assignment title is required.");
      hasError = true;
    }

    if (!Number.isInteger(maxMarks) || maxMarks <= 0) {
      setMarksError("Maximum marks must be a positive whole number.");
      hasError = true;
    }

    let dueDateISO: string | undefined;

    if (dueDate) {
      const selectedDate = new Date(dueDate);

      if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
        setDeadlineError("The submission deadline must be in the future.");
        hasError = true;
      } else {
        dueDateISO = selectedDate.toISOString();
      }
    }

    if (hasError) return;

    const payload: CreateWrittenAssignmentRequest = {
      title: title.trim(),
      description: description.trim() || undefined,
      maxMarks,
      dueDate: dueDateISO,
      isRequired,
    };

    await onSubmit(payload);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          <ClipboardList size={24} />
        </div>

        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">Create Written Assignment</h2>
          <p className="mt-1 text-sm text-slate-400">
            Create an assignment that students can complete and submit as a PDF.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <WrittenAssignmentDetails
          title={title}
          description={description}
          onTitleChange={(value) => {
            setTitle(value);
            if (value.trim()) setTitleError("");
          }}
          onDescriptionChange={setDescription}
        />

        {titleError && (
          <p role="alert" className="text-sm font-medium text-red-400">
            {titleError}
          </p>
        )}

        <WrittenAssignmentSettings
          maxMarks={maxMarks}
          dueDate={dueDate}
          isRequired={isRequired}
          onMaxMarksChange={(value) => {
            setMaxMarks(value);
            if (Number.isInteger(value) && value > 0) setMarksError("");
          }}
          onDueDateChange={setDueDate}
          onRequiredChange={setIsRequired}
          deadlineError={deadlineError}
        />

        {marksError && (
          <p role="alert" className="text-sm font-medium text-red-400">
            {marksError}
          </p>
        )}

        <WrittenAssignmentFormActions loading={loading} onCancel={onCancel} />
      </form>
    </div>
  );
}
