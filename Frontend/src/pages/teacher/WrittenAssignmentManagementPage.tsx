import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardList, Plus, RefreshCw } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";
import { Button } from "../../components/common/ui/Button";

import { WrittenAssignmentForm } from "../../components/teacher/writtenAssignment/form/WrittenAssignmentForm";
import { WrittenAssignmentList } from "../../components/teacher/writtenAssignment/list/WrittenAssignmentList";

import { writtenAssignmentService } from "../../services/writtenAssignment.service";
import { getApiErrorMessage } from "../../utils/apiError";
import { useToastStore } from "../../store/toastStore";

import type {
  WrittenAssignment,
  CreateWrittenAssignmentRequest,
} from "../../types/writtenAssignment";

export default function WrittenAssignmentManagementPage() {
  const { lessonId } = useParams<{ lessonId: string }>();

  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);

  const [assignments, setAssignments] = useState<WrittenAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // ========================================
  // LOAD WRITTEN ASSIGNMENTS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const loadAssignments = async () => {
      if (!lessonId) {
        setLoadError("Lesson ID is missing from the URL.");
        setLoading(false);
        return;
      }

      try {
        const result = await writtenAssignmentService.getByLesson(lessonId);

        if (cancelled) return;

        setAssignments(result);
        setLoadError(null);
      } catch (error) {
        if (cancelled) return;

        const message = getApiErrorMessage(error);
        setLoadError(message);
        addToast(message, "error");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [lessonId, refreshKey, addToast]);

  // ========================================
  // CREATE WRITTEN ASSIGNMENT
  // ========================================

  const handleCreate = async (data: CreateWrittenAssignmentRequest) => {
    if (!lessonId || saving) return;

    try {
      setSaving(true);

      const created = await writtenAssignmentService.create(lessonId, data);

      setAssignments((current) => [...current, created]);
      setShowForm(false);

      addToast("Written assignment created successfully.", "success");
    } catch (error) {
      addToast(getApiErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // VIEW SUBMISSIONS
  // ========================================

  const handleViewSubmissions = (assignment: WrittenAssignment) => {
    navigate(`/teacher/written-assignments/${assignment.writtenAssignmentId}/submissions`);
  };

  // ========================================
  // RETRY LOADING
  // ========================================

  const handleRetry = () => {
    setLoading(true);
    setLoadError(null);
    setRefreshKey((current) => current + 1);
  };

  // ========================================
  // UI
  // ========================================

  return (
    <TeacherLayout
      mainClassName="min-h-screen flex flex-col bg-[#0B1120] p-8"
      contentClassName="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl flex-col"
    >
      <div className="flex flex-1 flex-col">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} disabled={saving}>
              <ArrowLeft size={16} />
              Back
            </Button>

            <div>
              <h1 className="text-2xl font-semibold text-white">Written Assignments</h1>
              <p className="mt-1 text-sm text-slate-400">
                Create and manage PDF-based assignments for this lesson.
              </p>
            </div>
          </div>

          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              disabled={!lessonId || loading || Boolean(loadError)}
            >
              <Plus size={16} />
              Create Assignment
            </Button>
          )}
        </header>

        {showForm ? (
          <WrittenAssignmentForm
            onSubmit={handleCreate}
            onCancel={() => setShowForm(false)}
            loading={saving}
          />
        ) : loading ? (
          <div
            className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center"
            role="status"
          >
            <RefreshCw size={22} className="mx-auto animate-spin text-violet-400" />
            <p className="mt-3 text-sm text-slate-400">Loading written assignments...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-500/20 bg-slate-900 p-8 text-center">
            <h2 className="font-medium text-red-400">Unable to load written assignments</h2>
            <p className="mt-2 text-sm text-slate-400">{loadError}</p>

            <div className="mt-5 flex justify-center">
              <Button variant="secondary" onClick={handleRetry}>
                <RefreshCw size={15} />
                Try Again
              </Button>
            </div>
          </div>
        ) : (
          <WrittenAssignmentList
            assignments={assignments}
            onViewSubmissions={handleViewSubmissions}
            onCreateAssignment={() => setShowForm(true)}
          />
        )}

        <footer className="mt-auto border-t border-slate-800 px-2 py-5">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <span className="flex items-center gap-2 text-sm font-bold tracking-wide text-violet-400">
              <ClipboardList size={16} />
              EDUCATE
            </span>
            <p className="text-xs text-slate-500">
              Manage written assignments and student submissions.
            </p>
          </div>
        </footer>
      </div>
    </TeacherLayout>
  );
}
