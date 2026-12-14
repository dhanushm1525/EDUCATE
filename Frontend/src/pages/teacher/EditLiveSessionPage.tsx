import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { ArrowLeft, Lock } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import LiveSessionForm from "../../components/teacher/liveSessions/LiveSessionForm";

import { Button } from "../../components/common/ui/Button";

import { LoadingState } from "../../components/common/ui/LoadingState";

import { ErrorState } from "../../components/common/ui/ErrorState";

import { EmptyState } from "../../components/common/ui/EmptyState";

import { teacherLiveSessionService } from "../../services/teacherLiveSession.service";

import { categoryService } from "../../services/category.service";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import { toLiveSessionFormValues } from "../../utils/liveSessionForm";

import { canEditLiveSession } from "../../utils/liveSessionStatus";

import type { CreateLiveSessionRequest, LiveSession } from "../../types/liveSession";

import type { Category } from "../../types/category";

// ============================================
// PAGE LOAD STATE
// ============================================

interface EditLiveSessionLoadState {
  requestKey: string;

  session: LiveSession | null;

  categories: Category[];

  error: string | null;
}

// ============================================
// EDIT LIVE SESSION PAGE
// ============================================

export default function EditLiveSessionPage() {
  const { liveSessionId } = useParams<{
    liveSessionId: string;
  }>();

  return <EditLiveSessionContent key={liveSessionId} liveSessionId={liveSessionId} />;
}

// ============================================
// EDIT PAGE CONTENT
// ============================================

interface EditLiveSessionContentProps {
  liveSessionId?: string;
}

function EditLiveSessionContent({ liveSessionId }: EditLiveSessionContentProps) {
  const navigate = useNavigate();

  const addToast = useToastStore((state) => state.addToast);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loadState, setLoadState] = useState<EditLiveSessionLoadState | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const submissionLock = useRef(false);

  const requestKey = `${liveSessionId ?? ""}:${refreshKey}`;

  const hasValidSessionId =
    typeof liveSessionId === "string" && /^[a-fA-F0-9]{24}$/.test(liveSessionId);

  // ============================================
  // LOAD SESSION AND CATEGORIES
  // ============================================

  useEffect(() => {
    if (!liveSessionId || !hasValidSessionId) {
      return;
    }

    let cancelled = false;

    const loadData = async (): Promise<void> => {
      try {
        const [session, categories] = await Promise.all([
          teacherLiveSessionService.getById(liveSessionId),

          categoryService.getCategories(),
        ]);

        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session,

          categories: categories.filter((category) => category.status === "active"),

          error: null,
        });
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }

        setLoadState({
          requestKey,

          session: null,

          categories: [],

          error: getApiErrorMessage(error),
        });
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [liveSessionId, hasValidSessionId, requestKey]);

  // ============================================
  // DERIVED PAGE STATE
  // ============================================

  const currentState = loadState?.requestKey === requestKey ? loadState : null;

  const isLoading = hasValidSessionId && currentState === null;

  const session = currentState?.session ?? null;

  const categories = currentState?.categories ?? [];

  const loadError = currentState?.error ?? null;

  // ============================================
  // NAVIGATION
  // ============================================

  const handleBack = (): void => {
    navigate("/teacher/live-sessions");
  };

  const handleRetry = (): void => {
    setRefreshKey((previous) => previous + 1);
  };

  // ============================================
  // UPDATE LIVE SESSION
  // ============================================

  const handleSubmit = async (payload: CreateLiveSessionRequest): Promise<void> => {
    if (!liveSessionId || !session || !canEditLiveSession(session) || submissionLock.current) {
      return;
    }

    submissionLock.current = true;

    setIsSubmitting(true);

    setSubmitError(null);

    try {
      // Preserve the original timestamp when
      // the displayed start time is unchanged.

      const originalFormValues = toLiveSessionFormValues(session);

      const originalFormStart = new Date(originalFormValues.scheduledStartAt).getTime();

      const submittedStart = new Date(payload.scheduledStartAt).getTime();

      const updatePayload: CreateLiveSessionRequest = {
        ...payload,

        scheduledStartAt:
          originalFormStart === submittedStart
            ? session.scheduledStartAt
            : payload.scheduledStartAt,
      };

      await teacherLiveSessionService.update(
        liveSessionId,

        updatePayload,
      );

      addToast("Live session updated successfully", "success");

      navigate("/teacher/live-sessions");
    } catch (error: unknown) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      submissionLock.current = false;

      setIsSubmitting(false);
    }
  };

  // ============================================
  // PAGE CONTENT
  // ============================================

  return (
    <TeacherLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        {/* PAGE HEADER */}

        <div className="space-y-4">
          <Button type="button" variant="ghost" onClick={handleBack} disabled={isSubmitting}>
            <ArrowLeft size={18} />
            Back to Live Sessions
          </Button>

          <div>
            <h1 className="text-2xl font-bold text-white">Edit Live Session</h1>

            <p className="mt-2 text-sm text-slate-400">
              Update your session details and scheduling information.
            </p>
          </div>
        </div>

        {/* INVALID SESSION ID */}

        {!hasValidSessionId && <ErrorState message="Invalid live session identifier." />}

        {/* LOADING STATE */}

        {isLoading && <LoadingState message="Loading live session details..." />}

        {/* LOAD ERROR */}

        {loadError && <ErrorState message={loadError} onRetry={handleRetry} />}

        {/* SESSION NOT EDITABLE */}

        {session && !canEditLiveSession(session) && (
          <EmptyState
            title="This session cannot be edited"
            description="Only draft sessions and eligible scheduled sessions can be edited."
            icon={<Lock size={36} />}
            action={
              <Button type="button" variant="secondary" onClick={handleBack}>
                Back to Live Sessions
              </Button>
            }
          />
        )}

        {/* NO ACTIVE CATEGORIES */}

        {session && canEditLiveSession(session) && categories.length === 0 && (
          <EmptyState
            title="No active categories available"
            description="An active category is required to update this session."
            action={
              <Button type="button" variant="secondary" onClick={handleRetry}>
                Try Again
              </Button>
            }
          />
        )}

        {/* EDIT FORM */}

        {session && canEditLiveSession(session) && categories.length > 0 && (
          <>
            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
              >
                {submitError}
              </div>
            )}

            <LiveSessionForm
              key={requestKey}
              categories={categories}
              initialValues={toLiveSessionFormValues(session)}
              loading={isSubmitting}
              submitLabel="Save Changes"
              onSubmit={handleSubmit}
              onCancel={handleBack}
            />
          </>
        )}
      </div>
    </TeacherLayout>
  );
}
