import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Download, FileText, UserRound, RefreshCw } from "lucide-react";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import { Button } from "../../components/common/ui/Button";
import { LoadingState } from "../../components/common/ui/LoadingState";
import { ErrorState } from "../../components/common/ui/ErrorState";

import { writtenAssignmentService } from "../../services/writtenAssignment.service";
import { getApiErrorMessage } from "../../utils/apiError";

import type {
  TeacherWrittenAssignmentSubmission,
  WrittenAssignmentSubmissionStatus,
} from "../../types/writtenAssignment";

export default function TeacherWrittenAssignmentSubmissionDetailPage() {
  const { writtenAssignmentId, submissionId } = useParams<{
    writtenAssignmentId: string;
    submissionId: string;
  }>();

  const navigate = useNavigate();

  const [submission, setSubmission] = useState<TeacherWrittenAssignmentSubmission | null>(null);

  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [marksAwarded, setMarksAwarded] = useState("");
  const [teacherFeedback, setTeacherFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [refreshingPdf, setRefreshingPdf] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadSubmission = async () => {
      if (!writtenAssignmentId || !submissionId) {
        setError("Assignment ID or submission ID is missing.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const submissions = await writtenAssignmentService.getSubmissions(writtenAssignmentId);

        const currentSubmission = submissions.find((item) => item.submissionId === submissionId);

        if (!currentSubmission) {
          throw new Error("Submission not found.");
        }

        const downloadResponse = await writtenAssignmentService.generateDownloadUrl(submissionId);

        if (!cancelled) {
          setSubmission(currentSubmission);
          setDownloadUrl(downloadResponse.downloadUrl);
          setMarksAwarded(
            currentSubmission.marksAwarded !== undefined
              ? String(currentSubmission.marksAwarded)
              : "",
          );
          setTeacherFeedback(currentSubmission.teacherFeedback ?? "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadSubmission();

    return () => {
      cancelled = true;
    };
  }, [writtenAssignmentId, submissionId, reloadKey]);

  const handleBack = () => {
    navigate(
      writtenAssignmentId
        ? `/teacher/written-assignments/${writtenAssignmentId}/submissions`
        : "/teacher/courses",
    );
  };

  const handleRetry = () => {
    setReloadKey((previous) => previous + 1);
  };

  const handleRefreshPdf = async () => {
    if (!submissionId) return;

    try {
      setRefreshingPdf(true);
      setGradeError(null);

      const response = await writtenAssignmentService.generateDownloadUrl(submissionId);

      setDownloadUrl(response.downloadUrl);
    } catch (err) {
      setGradeError(getApiErrorMessage(err));
    } finally {
      setRefreshingPdf(false);
    }
  };

  const handleReview = async (decision: "APPROVED" | "NEEDS_REVISION") => {
    if (!submissionId || !submission) return;

    const marks = Number(marksAwarded);

    if (
      marksAwarded.trim() === "" ||
      !Number.isFinite(marks) ||
      marks < 0 ||
      marks > submission.maxMarks
    ) {
      setGradeError(`Enter valid marks between 0 and ${submission.maxMarks}.`);
      return;
    }

    if (decision === "NEEDS_REVISION" && !teacherFeedback.trim()) {
      setGradeError("Feedback is required when requesting a revision.");
      return;
    }

    if (teacherFeedback.trim().length > 2000) {
      setGradeError("Feedback cannot exceed 2000 characters.");
      return;
    }

    try {
      setGrading(true);
      setGradeError(null);

      await writtenAssignmentService.reviewSubmission(submissionId, {
        marksAwarded: marks,
        teacherFeedback: teacherFeedback.trim(),
        decision,
      });

      navigate(`/teacher/written-assignments/${writtenAssignmentId}/submissions`);
    } catch (err) {
      setGradeError(getApiErrorMessage(err));
    } finally {
      setGrading(false);
    }
  };

  const getStatusStyle = (status: WrittenAssignmentSubmissionStatus) => {
    switch (status) {
      case "SUBMITTED":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "NEEDS_REVISION":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case "APPROVED":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    }
  };

  return (
    <TeacherLayout contentClassName="mx-auto w-full max-w-6xl" mainClassName="min-h-screen p-6">
      <div className="space-y-8">
        <header>
          <button
            type="button"
            onClick={handleBack}
            className="mb-5 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to submissions
          </button>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-500/10 p-3 text-indigo-400">
              <FileText size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">Written Assignment Review</h1>

              <p className="mt-1 text-sm text-slate-400">
                Review the student's PDF, award marks, and provide feedback.
              </p>
            </div>
          </div>
        </header>

        {loading && <LoadingState message="Loading submission details..." />}

        {!loading && error && <ErrorState message={error} onRetry={handleRetry} />}

        {!loading && !error && submission && (
          <div className="space-y-6">
            <section className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="mb-4 flex items-center gap-2 text-slate-400">
                  <UserRound size={18} />
                  <h2 className="text-sm font-semibold">Student Information</h2>
                </div>

                <h3 className="text-lg font-semibold">
                  {submission.student.firstName} {submission.student.lastName}
                </h3>

                <p className="mt-1 text-sm text-slate-400">{submission.student.email}</p>

                <div className="mt-4">
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(submission.status)}`}
                  >
                    {submission.status.replaceAll("_", " ")}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="mb-4 flex items-center gap-2 text-slate-400">
                  <FileText size={18} />
                  <h2 className="text-sm font-semibold">Submission Information</h2>
                </div>

                <p className="text-sm text-slate-400">Submitted</p>

                <p className="mt-1 font-medium">
                  {new Date(submission.submittedAt).toLocaleString()}
                </p>

                <div className="mt-4">
                  <p className="text-xs text-slate-500">Maximum Marks</p>
                  <p className="mt-1 text-xl font-bold">{submission.maxMarks}</p>
                </div>
              </div>
            </section>

            <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Student PDF</h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Review the uploaded document before grading.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleRefreshPdf}
                    loading={refreshingPdf}
                    disabled={refreshingPdf}
                  >
                    <RefreshCw size={14} />
                    Refresh PDF
                  </Button>

                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
                    >
                      <Download size={14} />
                      Open PDF
                    </a>
                  )}
                </div>
              </div>

              {downloadUrl ? (
                <iframe
                  key={downloadUrl}
                  src={downloadUrl}
                  title="Student written assignment PDF"
                  className="h-187.5 w-full rounded-lg border border-slate-700 bg-white"
                />
              ) : (
                <div className="rounded-lg border border-slate-700 bg-slate-950 p-8 text-center text-sm text-slate-400">
                  PDF preview is unavailable.
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="mb-5">
                <h2 className="text-lg font-semibold">Teacher Evaluation</h2>

                <p className="mt-1 text-sm text-slate-400">
                  Award marks and decide whether to approve the submission or request a revision.
                </p>
              </div>

              {submission.status === "APPROVED" ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                    <div className="flex items-center gap-2 text-emerald-400">
                      <CheckCircle2 size={18} />
                      <p className="font-medium">This submission has been approved.</p>
                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                      This submission has already been reviewed and cannot be reviewed again.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-500">Marks Awarded</p>
                      <p className="mt-1 text-xl font-bold">
                        {submission.marksAwarded}/{submission.maxMarks}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Reviewed At</p>
                      <p className="mt-1 text-sm font-medium">
                        {submission.reviewedAt
                          ? new Date(submission.reviewedAt).toLocaleString()
                          : "Not available"}
                      </p>
                    </div>
                  </div>

                  {submission.teacherFeedback && (
                    <div className="rounded-lg border border-slate-700 bg-slate-950 p-4">
                      <p className="mb-2 text-sm font-medium text-slate-300">Teacher Feedback</p>

                      <p className="whitespace-pre-wrap text-sm text-slate-400">
                        {submission.teacherFeedback}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="marksAwarded"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      Marks Awarded
                    </label>

                    <input
                      id="marksAwarded"
                      type="number"
                      min={0}
                      max={submission.maxMarks}
                      step="any"
                      value={marksAwarded}
                      onChange={(event) => setMarksAwarded(event.target.value)}
                      placeholder={`Enter marks out of ${submission.maxMarks}`}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500"
                    />

                    <p className="mt-1 text-xs text-slate-500">
                      Maximum marks: {submission.maxMarks}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="teacherFeedback"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      Teacher Feedback
                      <span className="ml-2 font-normal text-slate-500">
                        (Required for revision requests)
                      </span>
                    </label>

                    <textarea
                      id="teacherFeedback"
                      rows={5}
                      maxLength={2000}
                      value={teacherFeedback}
                      onChange={(event) => setTeacherFeedback(event.target.value)}
                      placeholder="Provide feedback to the student..."
                      className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500"
                    />

                    <p className="mt-1 text-right text-xs text-slate-500">
                      {teacherFeedback.length}/2000
                    </p>
                  </div>

                  {gradeError && (
                    <p className="text-sm text-red-400" role="alert">
                      {gradeError}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-end gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void handleReview("NEEDS_REVISION")}
                      loading={grading}
                      disabled={grading}
                    >
                      Request Revision
                    </Button>

                    <Button
                      type="button"
                      onClick={() => void handleReview("APPROVED")}
                      loading={grading}
                      disabled={grading}
                    >
                      <CheckCircle2 size={16} />
                      Approve Submission
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
