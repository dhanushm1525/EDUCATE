import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  LoaderCircle,
  RefreshCw,
  Upload,
} from "lucide-react";
import { writtenAssignmentService } from "../../../services/writtenAssignment.service";
import { getApiErrorMessage } from "../../../utils/apiError";
import type { StudentWrittenAssignment } from "../../../types/writtenAssignment";

interface Props {
  courseId: string;
  lessonId: string;
  onAssignmentSubmitted?: () => void | Promise<void>;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_CONTENT_TYPE = "application/pdf";

const STATUS_CONFIG: Record<string, { label: string; classes: string }> = {
  SUBMITTED: {
    label: "Pending review",
    classes: "bg-blue-50 text-blue-700",
  },
  NEEDS_REVISION: {
    label: "Revision required",
    classes: "bg-amber-50 text-amber-700",
  },
  APPROVED: {
    label: "Approved",
    classes: "bg-green-50 text-green-700",
  },
};

const DEFAULT_STATUS = {
  label: "Not submitted",
  classes: "bg-slate-100 text-slate-600",
};

const formatDate = (value?: string): string => {
  if (!value) return "Not available";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
};

async function fetchLessonAssignments(
  courseId: string,
  lessonId: string,
): Promise<StudentWrittenAssignment[]> {
  const courseAssignments =
    await writtenAssignmentService.getStudentCourseAssignments(courseId);

  return (
    courseAssignments.chapters
      .flatMap((chapter) => chapter.lessons)
      .find((lesson) => lesson.lessonId === lessonId)?.assignments ?? []
  );
}

function WrittenAssignmentContent({
  courseId,
  lessonId,
  onAssignmentSubmitted,
}: Props) {
  const [assignments, setAssignments] = useState<StudentWrittenAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [actionSuccess, setActionSuccess] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    const loadInitialAssignments = async () => {
      try {
        const lessonAssignments = await fetchLessonAssignments(courseId, lessonId);
        if (!cancelled) {
          setAssignments(lessonAssignments);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(getApiErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadInitialAssignments();

    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId]);

  const loadAssignments = async (): Promise<void> => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const lessonAssignments = await fetchLessonAssignments(courseId, lessonId);
      setAssignments(lessonAssignments);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const setAssignmentFeedback = (
    assignmentId: string,
    errorText: string,
    successText: string,
  ) => {
    setActionError((previous) => ({ ...previous, [assignmentId]: errorText }));
    setActionSuccess((previous) => ({ ...previous, [assignmentId]: successText }));
  };

  const clearSelectedFile = (writtenAssignmentId: string) => {
    setSelectedFiles((previous) => {
      const next = { ...previous };
      delete next[writtenAssignmentId];
      return next;
    });
  };

  const handleFileChange = (writtenAssignmentId: string, file?: File) => {
    setAssignmentFeedback(writtenAssignmentId, "", "");

    if (!file) {
      clearSelectedFile(writtenAssignmentId);
      return;
    }

    if (file.type !== PDF_CONTENT_TYPE || !file.name.toLowerCase().endsWith(".pdf")) {
      setAssignmentFeedback(writtenAssignmentId, "Only PDF files are allowed.", "");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setAssignmentFeedback(
        writtenAssignmentId,
        "PDF file size must not exceed 10 MB.",
        "",
      );
      return;
    }

    if (file.size === 0) {
      setAssignmentFeedback(writtenAssignmentId, "The selected PDF is empty.", "");
      return;
    }

    setSelectedFiles((previous) => ({ ...previous, [writtenAssignmentId]: file }));
  };

  const handleSubmit = async (assignment: StudentWrittenAssignment) => {
    const assignmentId = assignment.writtenAssignmentId;
    const file = selectedFiles[assignmentId];

    if (!file) {
      setAssignmentFeedback(
        assignmentId,
        "Please select a PDF file before submitting.",
        "",
      );
      return;
    }

    if (assignment.submission?.status === "APPROVED") {
      return;
    }

    setUploadingId(assignmentId);
    setAssignmentFeedback(assignmentId, "", "");
    setUploadProgress((previous) => ({ ...previous, [assignmentId]: 0 }));

    try {
      const upload = await writtenAssignmentService.generateUploadUrl(assignmentId, {
        fileName: file.name,
        contentType: PDF_CONTENT_TYPE,
      });

      await writtenAssignmentService.uploadPdf(upload.uploadUrl, file, (percentage) => {
        setUploadProgress((previous) => ({ ...previous, [assignmentId]: percentage }));
      });

      await writtenAssignmentService.confirmSubmission(assignmentId, {
        fileKey: upload.fileKey,
      });

      clearSelectedFile(assignmentId);
      setAssignmentFeedback(
        assignmentId,
        "",
        "Your PDF has been submitted successfully.",
      );

      await loadAssignments();
      await onAssignmentSubmitted?.();
    } catch (error) {
      setAssignmentFeedback(assignmentId, getApiErrorMessage(error), "");
    } finally {
      setUploadingId(null);
      setUploadProgress((previous) => ({ ...previous, [assignmentId]: 0 }));
    }
  };

  if (loading) {
    return (
      <div className="mt-10 flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-10">
        <LoaderCircle className="animate-spin text-indigo-600" size={22} />
        <span className="ml-3 text-sm text-slate-500">
          Loading written assignments...
        </span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="mt-10 rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
          <div className="flex-1">
            <h3 className="font-semibold text-red-700">
              Unable to load written assignments
            </h3>
            <p className="mt-1 text-sm text-red-600">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void loadAssignments()}
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:text-red-800"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (assignments.length === 0) {
    return null;
  }

  return (
    <section className="mt-12 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FileText size={22} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Written assignments
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Submit your work
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          Upload your completed work as a PDF. Your instructor will review your
          submission and provide marks and feedback.
        </p>
      </div>

      <div className="space-y-4">
        {assignments.map((assignment) => {
          const assignmentId = assignment.writtenAssignmentId;
          const submission = assignment.submission;
          const status = submission?.status;
          const statusInfo = (status && STATUS_CONFIG[status]) || DEFAULT_STATUS;
          const isApproved = status === "APPROVED";
          const isUploading = uploadingId === assignmentId;
          const selectedFile = selectedFiles[assignmentId];
          const progress = uploadProgress[assignmentId] ?? 0;

          return (
            <article
              key={assignmentId}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {assignment.title}
                    </h3>
                    {assignment.isRequired && (
                      <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                        Required
                      </span>
                    )}
                  </div>

                  {assignment.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {assignment.description}
                    </p>
                  )}
                </div>

                <span className="shrink-0 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">
                  {assignment.maxMarks} marks
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <ClipboardList size={15} />
                  Written submission
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.classes}`}
                >
                  {statusInfo.label}
                </span>
              </div>

              {submission && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Submission details
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    Submitted: {formatDate(submission.submittedAt)}
                  </p>
                  {submission.reviewedAt && (
                    <p className="mt-1 text-xs text-slate-600">
                      Reviewed: {formatDate(submission.reviewedAt)}
                    </p>
                  )}
                  {submission.marksAwarded !== undefined && (
                    <p className="mt-3 text-sm font-bold text-indigo-700">
                      Marks awarded: {submission.marksAwarded} /{" "}
                      {assignment.maxMarks}
                    </p>
                  )}
                  {submission.teacherFeedback && (
                    <div className="mt-3 border-t border-slate-200 pt-3">
                      <p className="text-xs font-semibold text-slate-700">
                        Instructor feedback
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {submission.teacherFeedback}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {isApproved ? (
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-700">
                  <CheckCircle2 size={18} />
                  This assignment has been approved. No further submission is
                  required.
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  <div>
                    <label
                      htmlFor={`pdf-${assignmentId}`}
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      {status === "NEEDS_REVISION"
                        ? "Upload revised PDF"
                        : status === "SUBMITTED"
                          ? "Your submission is awaiting review"
                          : "Upload your PDF"}
                    </label>

                    {status === "SUBMITTED" ? (
                      <p className="text-sm text-slate-500">
                        You cannot upload another PDF while this submission is
                        under review.
                      </p>
                    ) : (
                      <>
                        <input
                          id={`pdf-${assignmentId}`}
                          type="file"
                          accept="application/pdf,.pdf"
                          disabled={isUploading}
                          onChange={(event) =>
                            handleFileChange(assignmentId, event.target.files?.[0])
                          }
                          className="block w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 disabled:opacity-50"
                        />
                        <p className="mt-1 text-xs text-slate-400">
                          PDF only. Maximum file size: 10 MB.
                        </p>
                        {selectedFile && (
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                            <FileText size={16} />
                            {selectedFile.name}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {isUploading && (
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-slate-500">
                        <span>Uploading PDF...</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {actionError[assignmentId] && (
                    <p className="flex items-start gap-2 text-sm text-red-600">
                      <AlertCircle size={16} className="mt-0.5 shrink-0" />
                      {actionError[assignmentId]}
                    </p>
                  )}

                  {actionSuccess[assignmentId] && (
                    <p className="flex items-center gap-2 text-sm text-green-700">
                      <CheckCircle2 size={16} />
                      {actionSuccess[assignmentId]}
                    </p>
                  )}

                  {status !== "SUBMITTED" && (
                    <button
                      type="button"
                      disabled={!selectedFile || isUploading}
                      onClick={() => void handleSubmit(assignment)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUploading ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" />
                          Uploading...
                        </>
                      ) : status === "NEEDS_REVISION" ? (
                        <>
                          <RefreshCw size={17} />
                          Resubmit PDF
                        </>
                      ) : (
                        <>
                          <Upload size={17} />
                          Submit PDF
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function WrittenAssignmentPanel(props: Props) {
  return (
    <WrittenAssignmentContent
      key={`${props.courseId}:${props.lessonId}`}
      {...props}
    />
  );
}