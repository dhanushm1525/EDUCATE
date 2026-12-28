import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import {
  Award,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  ShieldX,
  RefreshCw,
} from "lucide-react";

import { StudentNavbar } from "../../components/student/StudentNavbar";

import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import { useAuthStore } from "../../store/authStore";

import { certificateService } from "../../services/certificate.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type { Certificate } from "../../types/certificate";

interface MyCertificatesPageProps {
  role: "student" | "teacher";
}

// ============================================
// DATE FORMATTER
// ============================================

const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

// ============================================
// ROLE-SPECIFIC PAGE LAYOUT
// ============================================

export default function MyCertificatesPage({ role }: MyCertificatesPageProps) {
  const userId = useAuthStore((state) => state.user?.id);

  const content = userId ? (
    <MyCertificatesContent key={`${role}:${userId}`} role={role} />
  ) : (
    <div className="p-8 text-center text-red-600">Unable to identify the authenticated user.</div>
  );

  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50">{content}</TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />

      {content}
    </div>
  );
}

// ============================================
// SHARED CERTIFICATE CONTENT
// ============================================

function MyCertificatesContent({ role }: MyCertificatesPageProps) {
  const [certificates, setCertificates] = useState<Certificate[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");

  const [downloadError, setDownloadError] = useState("");

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  // ============================================
  // LOAD CERTIFICATES
  // ============================================

  useEffect(() => {
    let active = true;

    const loadCertificates = async () => {
      try {
        const result = await certificateService.getMyCertificates();

        if (active) {
          setCertificates(result);

          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(getApiErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadCertificates();

    return () => {
      active = false;
    };
  }, [retryCount]);

  // ============================================
  // REFRESH CERTIFICATES
  // ============================================

  const handleRefresh = () => {
    setIsLoading(true);

    setErrorMessage("");

    setDownloadError("");

    setRetryCount((previous) => previous + 1);
  };

  // ============================================
  // DOWNLOAD CERTIFICATE
  // ============================================

  const handleDownload = async (certificate: Certificate) => {
    if (downloadingId || certificate.status !== "valid") {
      return;
    }

    setDownloadingId(certificate.verificationId);

    setDownloadError("");

    let objectUrl: string | undefined;

    try {
      const pdf = await certificateService.downloadCertificate(certificate.verificationId);

      objectUrl = URL.createObjectURL(pdf);

      const link = document.createElement("a");

      link.href = objectUrl;

      link.download = `educate-certificate-${certificate.verificationId}.pdf`;

      document.body.appendChild(link);

      link.click();

      link.remove();
    } catch (error) {
      setDownloadError(getApiErrorMessage(error));
    } finally {
      setDownloadingId(null);

      if (objectUrl) {
        const generatedUrl = objectUrl;

        window.setTimeout(() => {
          URL.revokeObjectURL(generatedUrl);
        }, 1000);
      }
    }
  };

  const validCount = certificates.filter((certificate) => certificate.status === "valid").length;

  const learningPath = role === "teacher" ? "/teacher/my-learning" : "/student/my-courses";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* PAGE HEADER */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Certificates</h1>

            <p className="mt-2 text-sm text-slate-500">
              View, download and share your earned course certificates.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || downloadingId !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* LOADING STATE */}

        {isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />

            <p className="text-sm text-slate-500">Loading certificates...</p>
          </div>
        ) : errorMessage ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
            <h2 className="font-semibold text-red-700">Unable to load certificates</h2>

            <p className="mt-2 text-sm text-red-600">{errorMessage}</p>

            <button
              type="button"
              onClick={handleRefresh}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        ) : certificates.length === 0 ? (
          /* EMPTY STATE */

          <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <div className="mb-4 rounded-full bg-indigo-50 p-5">
              <Award size={42} className="text-indigo-600" />
            </div>

            <h2 className="text-xl font-semibold">No certificates yet</h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Complete all lessons and required assignments in a course to earn your certificate.
            </p>

            <Link
              to={learningPath}
              className="mt-6 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Continue learning
            </Link>
          </div>
        ) : (
          <>
            {/* CERTIFICATE SUMMARY */}

            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <Award size={20} />
              </div>

              <p className="text-sm font-medium text-slate-600">
                {validCount} valid {validCount === 1 ? "certificate" : "certificates"} earned
              </p>
            </div>

            {downloadError && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {downloadError}
              </div>
            )}

            {/* CERTIFICATE CARDS */}

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {certificates.map((certificate) => {
                const isRevoked = certificate.status === "revoked";

                const isDownloading = downloadingId === certificate.verificationId;

                return (
                  <article
                    key={certificate.verificationId}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {/* CERTIFICATE PREVIEW */}

                    <div className="relative aspect-[1.48] overflow-hidden bg-[#faf7ee] p-3">
                      <div className="flex h-full min-w-0 flex-col items-center justify-center overflow-hidden border border-[#b69b57] px-3 py-4 text-center">
                        <p className="text-xs font-bold tracking-[0.23em] text-slate-800">
                          EDUCATE
                        </p>

                        <Award className="my-2 shrink-0 text-[#b69b57]" size={28} />

                        <p className="font-serif text-sm font-semibold uppercase tracking-wide text-slate-800">
                          Certificate of Completion
                        </p>

                        <p className="mt-3 line-clamp-2 break-words font-serif text-xl font-bold italic text-[#987638]">
                          {certificate.learnerName}
                        </p>

                        <p className="mt-2 line-clamp-2 break-words text-xs font-medium text-slate-700">
                          {certificate.courseTitle}
                        </p>
                      </div>

                      {isRevoked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
                          <span className="-rotate-12 rounded border-2 border-red-600 bg-white px-5 py-2 text-xl font-bold tracking-wider text-red-600">
                            REVOKED
                          </span>
                        </div>
                      )}
                    </div>

                    {/* CERTIFICATE DETAILS */}

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="min-w-0 break-words text-base font-bold leading-6">
                          {certificate.courseTitle}
                        </h2>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isRevoked
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isRevoked ? <ShieldX size={13} /> : <ShieldCheck size={13} />}

                          {isRevoked ? "Revoked" : "Valid"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        Issued on {formatDate(certificate.issuedAt)}
                      </p>

                      {/* CERTIFICATE ACTIONS */}

                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isRevoked || downloadingId !== null}
                          onClick={() => void handleDownload(certificate)}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Download size={16} />
                          )}

                          {isDownloading ? "Downloading..." : "Download PDF"}
                        </button>

                        <Link
                          to={`/certificates/verify/${certificate.verificationId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium transition hover:bg-slate-50"
                        >
                          <ExternalLink size={15} />
                          Verify
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
