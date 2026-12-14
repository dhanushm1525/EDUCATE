import { useEffect, useRef, useState } from "react";

import { useNavigate } from "react-router-dom";

import { ArrowLeft, FolderOpen } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionForm from "../../components/teacher/liveSessions/LiveSessionForm";

import { Button } from "../../components/common/ui/Button";

import { LoadingState } from "../../components/common/ui/LoadingState";

import { ErrorState } from "../../components/common/ui/ErrorState";

import { EmptyState } from "../../components/common/ui/EmptyState";

import { categoryService } from "../../services/category.service";

import { teacherLiveSessionService } from "../../services/teacherLiveSession.service";

import { getApiErrorMessage } from "../../utils/apiError";

import { useToastStore } from "../../store/toastStore";

import type { Category } from "../../types/category";

import type { CreateLiveSessionRequest } from "../../types/liveSession";

export default function CreateLiveSessionPage() {
  const navigate = useNavigate();

  const addToast = useToastStore((state) => state.addToast);

  const [categories, setCategories] = useState<Category[]>([]);

  const [loadingCategories, setLoadingCategories] = useState(true);

  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const [creating, setCreating] = useState(false);

  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const submissionInProgress = useRef(false);

  // ============================================
  // LOAD ACTIVE CATEGORIES
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const result = await categoryService.getCategories();

        if (!cancelled) {
          setCategories(result.filter((category) => category.status === "active"));

          setCategoryError(null);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setCategoryError(getApiErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      }
    };

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ============================================
  // RETRY CATEGORY LOADING
  // ============================================

  const handleRetry = () => {
    setLoadingCategories(true);

    setCategoryError(null);

    setRefreshKey((current) => current + 1);
  };

  // ============================================
  // RETURN TO LIVE SESSION LIST
  // ============================================

  const handleCancel = () => {
    navigate("/teacher/live-sessions");
  };

  // ============================================
  // CREATE LIVE SESSION
  // ============================================

  const handleCreate = async (payload: CreateLiveSessionRequest): Promise<void> => {
    if (submissionInProgress.current) {
      return;
    }

    submissionInProgress.current = true;

    setCreating(true);

    setSubmissionError(null);

    try {
      await teacherLiveSessionService.create(payload);

      addToast("Live session draft created successfully", "success");

      navigate("/teacher/live-sessions");
    } catch (error: unknown) {
      setSubmissionError(getApiErrorMessage(error));
    } finally {
      submissionInProgress.current = false;

      setCreating(false);
    }
  };

  return (
    <TeacherLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* ============================================
            PAGE HEADER
        ============================================ */}

        <div className="flex items-start gap-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={creating}
            onClick={handleCancel}
          >
            <ArrowLeft size={17} />
            Back
          </Button>

          <div>
            <h1 className="text-2xl font-semibold text-white">Create Live Session</h1>

            <p className="mt-1 text-sm text-slate-400">
              Schedule a new interactive class for your learners.
            </p>
          </div>
        </div>

        {/* ============================================
            PAGE CONTENT
        ============================================ */}

        {loadingCategories ? (
          <LoadingState message="Loading categories..." />
        ) : categoryError ? (
          <ErrorState message={categoryError} onRetry={handleRetry} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No active categories available"
            description="An active category is required to create a live session."
            icon={<FolderOpen size={35} />}
            action={
              <Button type="button" variant="secondary" onClick={handleRetry}>
                Refresh categories
              </Button>
            }
          />
        ) : (
          <div
            className="
              space-y-6 rounded-xl
              border border-slate-800
              bg-slate-900 p-5 sm:p-7
            "
          >
            {submissionError && (
              <div
                role="alert"
                className="
                  rounded-lg border border-red-500/20
                  bg-red-500/10 p-4
                  text-sm text-red-400
                "
              >
                {submissionError}
              </div>
            )}

            <LiveSessionForm
              categories={categories}
              onSubmit={handleCreate}
              onCancel={handleCancel}
              loading={creating}
              submitLabel="Create Draft"
            />
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
