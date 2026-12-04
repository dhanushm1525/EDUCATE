import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock3,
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

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const formatDeadline = (dueDate?: string | null): string => {
  if (!dueDate) return "No deadline";

  const date = new Date(dueDate);

  if (Number.isNaN(date.getTime())) return "Invalid deadline";

  return date.toLocaleString();
};

const formatDate = (value?: string): string => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
};

const getStatusLabel = (status?: string): string => {
  switch (status) {
    case "SUBMITTED":
      return "Pending review";
    case "NEEDS_REVISION":
      return "Revision required";
    case "APPROVED":
      return "Approved";
    default:
      return "Not submitted";
  }
};

const getStatusClasses = (status?: string): string => {
  switch (status) {
    case "SUBMITTED":
      return "bg-blue-50 text-blue-700";
    case "NEEDS_REVISION":
      return "bg-amber-50 text-amber-700";
    case "APPROVED":
      return "bg-green-50 text-green-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

export default function WrittenAssignmentPanel({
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

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const courseAssignments =
        await writtenAssignmentService.getStudentCourseAssignments(courseId);

      const lessonAssignments =
        courseAssignments.chapters
          .flatMap((chapter) => chapter.lessons)
          .find((lesson) => lesson.lessonId === lessonId)?.assignments ?? [];

      setAssignments(lessonAssignments);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const handleFileChange = (writtenAssignmentId: string, file?: File) => {
    setActionError((previous) => ({
      ...previous,
      [writtenAssignmentId]: "",
    }));

    setActionSuccess((previous) => ({
      ...previous,
      [writtenAssignmentId]: "",
    }));

    if (!file) {
      setSelectedFiles((previous) => {
        const next = { ...previous };
        delete next[writtenAssignmentId];
        return next;
      });
      return;
    }

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      setActionError((previous) => ({
        ...previous,
        [writtenAssignmentId]: "Only PDF files are allowed.",
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setActionError((previous) => ({
        ...previous,
        [writtenAssignmentId]: "PDF file size must not exceed 10 MB.",
      }));
      return;
    }

    if (file.size === 0) {
      setActionError((previous) => ({
        ...previous,
        [writtenAssignmentId]: "The selected PDF is empty.",
      }));
      return;
    }

    setSelectedFiles((previous) => ({
      ...previous,
      [writtenAssignmentId]: file,
    }));
  };

  const handleSubmit = async (assignment: StudentWrittenAssignment) => {
    const assignmentId = assignment.writtenAssignmentId;
    const file = selectedFiles[assignmentId];

    if (!file) {
      setActionError((previous) => ({
        ...previous,
        [assignmentId]: "Please select a PDF file before submitting.",
      }));
      return;
    }

    if (assignment.submission?.status === "APPROVED") {
      return;
    }

    setUploadingId(assignmentId);

    setActionError((previous) => ({
      ...previous,
      [assignmentId]: "",
    }));

    setActionSuccess((previous) => ({
      ...previous,
      [assignmentId]: "",
    }));

    setUploadProgress((previous) => ({
      ...previous,
      [assignmentId]: 0,
    }));

    try {
      const upload = await writtenAssignmentService.generateUploadUrl(assignmentId, {
        fileName: file.name,
        contentType: "application/pdf",
      });

      await writtenAssignmentService.uploadPdf(upload.uploadUrl, file, (percentage) => {
        setUploadProgress((previous) => ({
          ...previous,
          [assignmentId]: percentage,
        }));
      });

      await writtenAssignmentService.confirmSubmission(assignmentId, {
        fileKey: upload.fileKey,
      });

      setSelectedFiles((previous) => {
        const next = { ...previous };
        delete next[assignmentId];
        return next;
      });

      setActionSuccess((previous) => ({
        ...previous,
        [assignmentId]: "Your PDF has been submitted successfully.",
      }));

      await loadAssignments();
      await onAssignmentSubmitted?.();
    } catch (error) {
      setActionError((previous) => ({
        ...previous,
        [assignmentId]: getApiErrorMessage(error),
      }));
    } finally {
      setUploadingId(null);
      setUploadProgress((previous) => ({
        ...previous,
        [assignmentId]: 0,
      }));
    }
  };

  if (loading) {
    return (
      <div className="mt-10 flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-10">
        <LoaderCircle className="animate-spin text-indigo-600" size={22} />
        <span className="ml-3 text-sm text-slate-500">Loading written assignments...</span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="mt-10 rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />

          <div className="flex-1">
            <h3 className="font-semibold text-red-700">Unable to load written assignments</h3>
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
            <h2 className="mt-1 text-xl font-bold text-slate-900">Submit your work</h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          Upload your completed work as a PDF. Your instructor will review your submission and
          provide marks and feedback.
        </p>
      </div>

      <div className="space-y-4">
        {assignments.map((assignment) => {
          const assignmentId = assignment.writtenAssignmentId;
          const submission = assignment.submission;
          const status = submission?.status;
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
                    <h3 className="text-lg font-bold text-slate-900">{assignment.title}</h3>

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

                <span className="inline-flex items-center gap-2">
                  <Clock3 size={15} />
                  {formatDeadline(assignment.dueDate)}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(status)}`}
                >
                  {getStatusLabel(status)}
                </span>
              </div>

              {submission && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">Submission details</p>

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
                      Marks awarded: {submission.marksAwarded} / {assignment.maxMarks}
                    </p>
                  )}

                  {submission.teacherFeedback && (
                    <div className="mt-3 border-t border-slate-200 pt-3">
                      <p className="text-xs font-semibold text-slate-700">Instructor feedback</p>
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
                  This assignment has been approved. No further submission is required.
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
                        You cannot upload another PDF while this submission is under review.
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
