import { useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { ArrowLeft, CheckCircle, EyeOff, Plus, RefreshCw, Send, Trash2 } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import { Button } from "../../components/common/ui/Button";

import { Modal } from "../../components/common/ui/Modal";

import { ChapterForm } from "../../components/teacher/chapters/ChapterForm";

import { ChapterList } from "../../components/teacher/chapters/ChapterList";

import { useCourseBuilder } from "../../hooks/useCourseBuilder";

import type { Chapter, CreateChapterRequest } from "../../types/chapter";

// ============================================
// COURSE BUILDER PAGE
// ============================================

export default function CourseBuilderPage() {
  const { courseId } = useParams<{
    courseId: string;
  }>();

  const navigate = useNavigate();

  const {
    course,
    chapters,
    lessonsByChapter,
    loading,
    saving,
    submitting,
    unpublishing,
    deletingChapterId,
    expandedChapterId,
    setExpandedChapterId,
    loadError,
    addToast,
    saveChapter,
    deleteChapter,
    submitCourse,
    unpublishCourse,
    retryLoading,
  } = useCourseBuilder(courseId);

  // ============================================
  // MODAL STATE
  // ============================================

  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);

  const [showUnpublishConfirmation, setShowUnpublishConfirmation] = useState(false);

  const [showModal, setShowModal] = useState(false);

  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);

  const [chapterToDelete, setChapterToDelete] = useState<Chapter | null>(null);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const deletionInFlightRef = useRef(false);

  // ============================================
  // CREATE OR UPDATE CHAPTER
  // ============================================

  const handleSaveChapter = async (data: CreateChapterRequest) => {
    if (await saveChapter(data, editingChapter)) {
      setShowModal(false);

      setEditingChapter(null);
    }
  };

  // ============================================
  // OPEN CHAPTER DELETION CONFIRMATION
  // ============================================

  const handleDelete = (chapter: Chapter) => {
    if (
      !courseId ||
      deletingChapterId ||
      submitting ||
      unpublishing ||
      saving ||
      deletionInFlightRef.current
    ) {
      return;
    }

    setChapterToDelete(chapter);
  };

  // ============================================
  // CONFIRM CHAPTER DELETION
  // ============================================

  const handleConfirmDelete = async () => {
    if (
      !courseId ||
      !chapterToDelete ||
      deletingChapterId ||
      submitting ||
      unpublishing ||
      saving ||
      deletionInFlightRef.current
    ) {
      return;
    }

    // Recheck course status before deletion.

    if (
      course?.status !== "draft" &&
      course?.status !== "rejected" &&
      course?.status !== "unpublished"
    ) {
      addToast(
        "This course cannot be edited in its current status.",

        "error",
      );

      setChapterToDelete(null);

      return;
    }

    deletionInFlightRef.current = true;

    setIsConfirmingDelete(true);

    try {
      await deleteChapter(chapterToDelete);
    } finally {
      deletionInFlightRef.current = false;

      setIsConfirmingDelete(false);

      setChapterToDelete(null);
    }
  };

  // ============================================
  // CHAPTER MODAL HANDLERS
  // ============================================

  const openCreateModal = () => {
    setEditingChapter(null);

    setShowModal(true);
  };

  const openEditModal = (chapter: Chapter) => {
    setEditingChapter(chapter);

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);

    setEditingChapter(null);
  };

  const closeDeleteModal = () => {
    if (deletionInFlightRef.current || deletingChapterId) {
      return;
    }

    setChapterToDelete(null);
  };

  // ============================================
  // RETRY LOADING
  // ============================================

  const handleRetry = () => {
    retryLoading();
  };

  // ============================================
  // NAVIGATE TO LESSON MANAGEMENT
  // ============================================

  const handleAddLesson = (chapter: Chapter) => {
    if (!courseId) {
      addToast(
        "Course ID is missing.",

        "error",
      );

      return;
    }

    navigate(`/teacher/courses/${courseId}/chapters/${chapter.chapterId}/lessons`);
  };

  // ============================================
  // SUBMIT COURSE FOR APPROVAL
  // ============================================

  const handleSubmitCourse = async () => {
    if (!courseId || !course || submitting || saving || unpublishing) {
      return;
    }

    if (
      course.status !== "draft" &&
      course.status !== "rejected" &&
      course.status !== "unpublished"
    ) {
      addToast(
        "This course cannot be submitted in its current status.",

        "error",
      );

      setShowSubmitConfirmation(false);

      return;
    }

    if (await submitCourse()) {
      setShowSubmitConfirmation(false);

      navigate("/teacher/courses");
    }
  };

  // ============================================
  // UNPUBLISH COURSE
  // ============================================

  const handleUnpublishCourse = async () => {
    if (!course || course.status !== "published" || unpublishing || saving || submitting) {
      return;
    }

    if (await unpublishCourse()) {
      setShowUnpublishConfirmation(false);

      navigate("/teacher/courses");
    }
  };

  // ============================================
  // COURSE PERMISSIONS
  // ============================================

  const canSubmit =
    course?.status === "draft" || course?.status === "rejected" || course?.status === "unpublished";

  const canManageContent =
    course?.status === "draft" || course?.status === "rejected" || course?.status === "unpublished";

  // ============================================
  // RENDER COURSE BUILDER
  // ============================================

  return (
    <TeacherLayout
      mainClassName="min-h-screen flex flex-col bg-[#0B1120] p-8"
      contentClassName="flex min-h-[calc(100vh-4rem)] w-full max-w-none flex-col"
    >
      <div className="flex flex-1 flex-col bg-[#0B1120] text-white">
        <main className="w-full flex-1">
          <div className="mx-auto w-full max-w-5xl">
            {/* ====================================
                PAGE HEADER
            ==================================== */}

            <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
                  <ArrowLeft size={16} />
                  Back
                </Button>

                <div>
                  <h1 className="text-2xl font-semibold">Course Builder</h1>

                  <p className="mt-1 text-sm text-slate-400">Build your course structure.</p>

                  {course && (
                    <p className="mt-1 text-sm text-slate-400">
                      {course.title} · Status:{" "}
                      <span className="font-medium text-blue-400">{course.status}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Course Actions */}

              <div className="flex flex-wrap gap-2">
                {canManageContent && (
                  <Button
                    onClick={openCreateModal}
                    disabled={!courseId || loading || submitting || unpublishing}
                  >
                    <Plus size={16} />
                    Add Chapter
                  </Button>
                )}

                {canSubmit && (
                  <Button
                    onClick={() => setShowSubmitConfirmation(true)}
                    disabled={loading || saving || submitting || unpublishing || Boolean(loadError)}
                  >
                    <Send size={16} />
                    Submit for Approval
                  </Button>
                )}

                {course?.status === "published" && (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => setShowUnpublishConfirmation(true)}
                      disabled={loading || saving || submitting || unpublishing}
                    >
                      <EyeOff size={16} />
                      Unpublish Course
                    </Button>

                    <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                      <CheckCircle size={16} />
                      Published
                    </span>
                  </>
                )}

                {course?.status === "pending" && (
                  <span className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
                    <CheckCircle size={16} />
                    Awaiting admin review
                  </span>
                )}

                {course?.status === "unpublished" && (
                  <span className="inline-flex items-center gap-2 rounded-lg border border-slate-500/30 bg-slate-500/10 px-3 py-2 text-sm text-slate-300">
                    <EyeOff size={16} />
                    Unpublished
                  </span>
                )}
              </div>
            </header>

            {/* ====================================
                REJECTION REASON
            ==================================== */}

            {course?.status === "rejected" && course.rejectionReason && (
              <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                <h2 className="font-semibold text-red-300">Course rejected</h2>

                <p className="mt-2 whitespace-pre-line text-sm text-red-200">
                  {course.rejectionReason}
                </p>

                <p className="mt-2 text-xs text-red-200/80">
                  Update your course content before submitting it again.
                </p>
              </div>
            )}

            {/* ====================================
                UNPUBLISHED COURSE INFORMATION
            ==================================== */}

            {course?.status === "unpublished" && (
              <div className="mb-6 rounded-xl border border-slate-500/30 bg-slate-500/10 p-4">
                <h2 className="font-semibold text-slate-200">Course unpublished</h2>

                <p className="mt-2 text-sm text-slate-300">
                  This course is no longer available for public discovery or new enrollments. You
                  can edit its content and submit it again for admin approval.
                </p>
              </div>
            )}

            {/* ====================================
                COURSE CONTENT
            ==================================== */}

            <section>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold">Course Content</h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Organize your course into chapters and lessons.
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
                  {chapters.length} {chapters.length === 1 ? "Chapter" : "Chapters"}
                </span>
              </div>

              {loading ? (
                /* Loading state */

                <div
                  className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center"
                  role="status"
                >
                  <RefreshCw size={22} className="mx-auto animate-spin text-blue-400" />

                  <p className="mt-3 text-sm text-slate-400">Loading course content...</p>
                </div>
              ) : loadError ? (
                /* Error state */

                <div className="rounded-xl border border-red-500/20 bg-slate-900 p-8 text-center">
                  <h3 className="font-medium text-red-400">Unable to load course content</h3>

                  <p className="mt-2 text-sm text-slate-400">{loadError}</p>

                  <div className="mt-5 flex justify-center">
                    <Button variant="secondary" onClick={handleRetry}>
                      <RefreshCw size={15} />
                      Try Again
                    </Button>
                  </div>
                </div>
              ) : (
                /* Chapter list */

                <ChapterList
                  chapters={chapters}
                  lessonsByChapter={lessonsByChapter}
                  expandedChapterId={expandedChapterId}
                  onToggle={(chapterId) =>
                    setExpandedChapterId((current) =>
                      current === chapterId ? undefined : chapterId,
                    )
                  }
                  onEdit={
                    canManageContent
                      ? openEditModal
                      : () => {
                          addToast(
                            "This course cannot be edited in its current status.",

                            "error",
                          );
                        }
                  }
                  onDelete={
                    canManageContent
                      ? handleDelete
                      : () => {
                          addToast(
                            "This course cannot be edited in its current status.",

                            "error",
                          );
                        }
                  }
                  onAddLesson={handleAddLesson}
                />
              )}
            </section>
          </div>
        </main>

        {/* ========================================
            FOOTER
        ======================================== */}

        <footer className="mt-auto w-full border-t border-slate-800 bg-[#0B1120] px-6 py-5">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 sm:flex-row">
            <span className="text-sm font-bold tracking-wide text-blue-400">EDUCATE</span>

            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} EDUCATE Learning Platform. All rights reserved.
            </p>
          </div>
        </footer>
      </div>

      {/* ==========================================
          CREATE OR EDIT CHAPTER MODAL
      ========================================== */}

      <Modal
        open={showModal}
        onClose={closeModal}
        title={editingChapter ? "Edit Chapter" : "Add Chapter"}
        description={
          editingChapter ? "Update your chapter details." : "Create a new chapter for your course."
        }
        width="md"
        closeDisabled={saving}
      >
        <ChapterForm
          initialValues={
            editingChapter
              ? {
                  title: editingChapter.title,

                  description: editingChapter.description,

                  order: editingChapter.order,

                  outcomes: editingChapter.outcomes,
                }
              : undefined
          }
          submitLabel={editingChapter ? "Save Changes" : "Create Chapter"}
          onSubmit={handleSaveChapter}
          onCancel={closeModal}
          loading={saving}
        />
      </Modal>

      {/* ==========================================
          COURSE SUBMISSION CONFIRMATION
      ========================================== */}

      <Modal
        open={showSubmitConfirmation}
        onClose={() => {
          if (!submitting) {
            setShowSubmitConfirmation(false);
          }
        }}
        title="Submit course for approval?"
        description="The course will be sent to the admin for review. Make sure your chapters and lessons are complete."
        width="md"
        closeDisabled={submitting}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            {course?.title
              ? `You are submitting "${course.title}".`
              : "You are submitting this course."}
          </p>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => setShowSubmitConfirmation(false)}
            >
              Cancel
            </Button>

            <Button
              type="button"
              loading={submitting}
              disabled={submitting || saving || unpublishing}
              onClick={() => void handleSubmitCourse()}
            >
              <Send size={16} />
              Confirm Submission
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          COURSE UNPUBLISH CONFIRMATION
      ========================================== */}

      <Modal
        open={showUnpublishConfirmation}
        onClose={() => {
          if (!unpublishing) {
            setShowUnpublishConfirmation(false);
          }
        }}
        title="Unpublish this course?"
        description="The course will be removed from public discovery and new students will no longer be able to enroll."
        width="md"
        closeDisabled={unpublishing}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            {course?.title
              ? `You are about to unpublish "${course.title}".`
              : "You are about to unpublish this course."}
          </p>

          <p className="text-sm text-amber-300">
            Existing enrolled learners will retain access to their course content and learning
            progress. This action does not delete the course or its records.
          </p>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={unpublishing}
              onClick={() => setShowUnpublishConfirmation(false)}
            >
              Cancel
            </Button>

            <Button
              type="button"
              loading={unpublishing}
              disabled={unpublishing || saving || submitting}
              onClick={() => void handleUnpublishCourse()}
            >
              <EyeOff size={16} />
              Confirm Unpublish
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          CHAPTER DELETION CONFIRMATION
      ========================================== */}

      <Modal
        open={chapterToDelete !== null}
        onClose={closeDeleteModal}
        title="Delete chapter?"
        description="Please confirm that you want to delete this chapter."
        width="md"
        closeDisabled={isConfirmingDelete || Boolean(deletingChapterId)}
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
            <Trash2 size={23} className="shrink-0 text-red-400" />

            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-300">Confirm deletion</p>

              <p className="mt-2 break-words text-sm leading-6 text-slate-300">
                You are about to delete <strong>{chapterToDelete?.title}</strong>.
              </p>

              <p className="mt-2 text-xs text-red-300">
                A successfully deleted chapter cannot currently be restored.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={isConfirmingDelete || Boolean(deletingChapterId)}
              onClick={closeDeleteModal}
            >
              Cancel
            </Button>

            <button
              type="button"
              disabled={isConfirmingDelete || Boolean(deletingChapterId)}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isConfirmingDelete ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}

              {isConfirmingDelete ? "Deleting..." : "Delete chapter"}
            </button>
          </div>
        </div>
      </Modal>
    </TeacherLayout>
  );
}
