import { ArrowLeft, Check,  } from "lucide-react";

import { Button } from "../../../common/ui/Button";

interface WrittenAssignmentFormActionsProps {
  loading?: boolean;
  submitLabel?: string;
  loadingLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
}

export function WrittenAssignmentFormActions({
  loading = false,
  submitLabel = "Create Written Assignment",
  loadingLabel = "Creating...",
  cancelLabel = "Cancel",
  onCancel,
}: WrittenAssignmentFormActionsProps) {
  return (
    <div className="flex flex-col-reverse justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:p-5">
      <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
        <ArrowLeft size={17} />
        {cancelLabel}
      </Button>

      <Button type="submit" size="lg" loading={loading}>
        {!loading && <Check size={17} />}
        {loading ? loadingLabel : submitLabel}
      </Button>
    </div>
  );
}
