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
  Copy,
  Check,
  AlertCircle,
  ArrowLeft,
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

const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const getVerificationPath = (verificationId: string): string =>
  `/certificates/verify/${encodeURIComponent(verificationId)}`;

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

function MyCertificatesContent({ role }: MyCertificatesPageProps) {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const learningPath = role === "teacher" ? "/teacher/my-learning" : "/student/my-courses";

  // LOAD CERTIFICATES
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

  const handleRefresh = () => {
    setIsLoading(true);
    setErrorMessage("");
    setActionError("");
    setCopiedId(null);
    setRetryCount((previous) => previous + 1);
  };

  const handleDownload = async (certificate: Certificate) => {
    if (downloadingId || certificate.status !== "valid") {
      return;
    }

    setDownloadingId(certificate.verificationId);
    setActionError("");

    let objectUrl: string | undefined;

    try {
      const pdf = await certificateService.downloadCertificate(certificate.verificationId);
      objectUrl = URL.createObjectURL(pdf);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `educate-certificate-${certificate.verificationId}.pdf`;
      document.body.appendChild(link);

      try {
        link.click();
      } finally {
        link.remove();
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error));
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

  const handleCopyVerificationLink = async (certificate: Certificate) => {
    setActionError("");
    setCopiedId(null);

    try {
      const verificationUrl = new URL(
        getVerificationPath(certificate.verificationId),
        window.location.origin,
      ).toString();

      if (!navigator.clipboard) {
        throw new Error("Clipboard is unavailable");
      }

      await navigator.clipboard.writeText(verificationUrl);
      setCopiedId(certificate.verificationId);
    } catch {
      setActionError(
        "Unable to copy the verification link. Open Verify and copy the URL from your browser.",
      );
    }
  };

  const validCount = certificates.filter((certificate) => certificate.status === "valid").length;
  const revokedCount = certificates.filter(
    (certificate) => certificate.status === "revoked",
  ).length;

  return (
    <main className="min-h-screen min-w-0 bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* PAGE HEADER */}
        <div className="mb-8">
          <Link
            to={learningPath}
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            My Learning
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My Certificates</h1>
              <p className="mt-2 text-sm text-slate-500">
                View, download and share your earned course certificates.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || downloadingId !== null}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* LOADING / ERROR / EMPTY / CONTENT STATES */}
        {isLoading ? (
          <div role="status" className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm text-slate-500">Loading certificates...</p>
          </div>
        ) : errorMessage ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
            <AlertCircle size={26} className="mb-3 text-red-600" />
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
            <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Total certificates</span>
                  <Award size={21} className="text-indigo-600" />
                </div>
                <p className="text-3xl font-bold">{certificates.length}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Valid certificates</span>
                  <ShieldCheck size={21} className="text-emerald-600" />
                </div>
                <p className="text-3xl font-bold text-emerald-600">{validCount}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Revoked certificates</span>
                  <ShieldX size={21} className="text-red-600" />
                </div>
                <p className="text-3xl font-bold text-red-600">{revokedCount}</p>
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle size={18} className="shrink-0" />
                {actionError}
              </div>
            )}

            {/* CERTIFICATE GRID */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] items-stretch gap-6">
              {certificates.map((certificate) => {
                const isRevoked = certificate.status === "revoked";
                const isValid = certificate.status === "valid";
                const isDownloading = downloadingId === certificate.verificationId;
                const isCopied = copiedId === certificate.verificationId;

                return (
                  <article
                    key={certificate.verificationId}
                    className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    {/* CERTIFICATE PREVIEW */}
                    <div className="relative min-h-[250px] overflow-hidden bg-[#FCFAF4] p-4">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 top-0 h-24 w-24 bg-[#172B47] [clip-path:polygon(0_0,100%_0,0_100%)]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 h-24 w-24 bg-[#172B47] [clip-path:polygon(100%_0,100%_100%,0_100%)]"
                      />

                      <div className="relative flex min-h-[218px] min-w-0 flex-col items-center justify-center border border-[#B69B57] px-4 py-5 text-center">
                        <p className="text-xs font-black tracking-[0.25em] text-[#172B47]">
                          EDUCATE
                        </p>
                        <Award size={32} className="my-3 shrink-0 text-[#B69B57]" />
                        <p className="font-serif text-lg font-semibold tracking-wide text-[#172B47]">
                          CERTIFICATE
                        </p>
                        <p className="mt-0.5 text-[9px] font-semibold tracking-[0.2em] text-[#917139]">
                          OF COMPLETION
                        </p>
                        <p className="mt-4 line-clamp-2 max-w-full font-serif text-xl font-bold italic text-[#172B47] [overflow-wrap:anywhere]">
                          {certificate.learnerName}
                        </p>
                        <div className="my-2 h-px w-20 bg-[#B69B57]" />
                        <p className="line-clamp-2 max-w-full text-xs font-medium text-slate-700 [overflow-wrap:anywhere]">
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

                    {/* CERTIFICATE INFORMATION */}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isValid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                          }`}
                        >
                          {isValid ? <ShieldCheck size={14} /> : <ShieldX size={14} />}
                          {isValid ? "Valid" : "Revoked"}
                        </span>
                      </div>

                      <h2 className="mt-3 text-base font-bold leading-6 [overflow-wrap:anywhere]">
                        {certificate.courseTitle}
                      </h2>

                      <p className="mt-2 text-sm text-slate-500">
                        Issued {formatDate(certificate.issuedAt)}
                      </p>

                      {isRevoked && (
                        <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">
                          This certificate has been revoked and is no longer valid.
                        </p>
                      )}

                      {/* CERTIFICATE ACTIONS */}
                      <div className="mt-auto pt-5">
                        <button
                          type="button"
                          disabled={!isValid || downloadingId !== null}
                          onClick={() => void handleDownload(certificate)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <Loader2 size={17} className="animate-spin" />
                          ) : (
                            <Download size={17} />
                          )}
                          {isDownloading ? "Downloading..." : "Download PDF"}
                        </button>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <Link
                            to={getVerificationPath(certificate.verificationId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            <ExternalLink size={15} />
                            Verify
                          </Link>

                          <button
                            type="button"
                            onClick={() => void handleCopyVerificationLink(certificate)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-2 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            {isCopied ? (
                              <Check size={15} className="text-emerald-600" />
                            ) : (
                              <Copy size={15} />
                            )}
                            {isCopied ? "Copied" : "Copy link"}
                          </button>
                        </div>

                        {isCopied && (
                          <p role="status" className="mt-2 text-xs text-emerald-700">
                            Verification link copied to clipboard.
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
