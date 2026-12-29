import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Award,
  ShieldCheck,
  ShieldX,
  Loader2,
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  GraduationCap,
  RefreshCw,
  Fingerprint,
} from "lucide-react";
import { certificateService } from "../../services/certificate.service";
import { getApiErrorMessage } from "../../utils/apiError";
import type { CertificateVerification } from "../../types/certificate";

interface VerificationResult {
  verificationId: string;
  certificate: CertificateVerification | null;
  errorMessage: string;
}

const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export default function VerifyCertificatePage() {
  const { verificationId } = useParams<{ verificationId: string }>();
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // VERIFY CERTIFICATE
  useEffect(() => {
    if (!verificationId) {
      return;
    }

    let active = true;

    const verifyCertificate = async () => {
      try {
        const certificate = await certificateService.verifyCertificate(verificationId);
        if (active) {
          setResult({ verificationId, certificate, errorMessage: "" });
        }
      } catch (error) {
        if (active) {
          setResult({
            verificationId,
            certificate: null,
            errorMessage: getApiErrorMessage(error),
          });
        }
      }
    };

    void verifyCertificate();

    return () => {
      active = false;
    };
  }, [verificationId, retryCount]);

  const currentResult = result?.verificationId === verificationId ? result : null;
  const certificate = currentResult?.certificate ?? null;
  const isLoading = Boolean(verificationId) && currentResult === null;
  const isValid = certificate?.status === "valid";

  const handleRetry = () => {
    setResult(null);
    setRetryCount((previous) => previous + 1);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl">
        {/* EDUCATE BRANDING */}
        <header className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center justify-center gap-2">
            <Award size={32} className="text-indigo-600" />
            <span className="text-2xl font-black tracking-wider text-indigo-600">EDUCATE</span>
          </Link>
          <p className="mt-3 text-sm font-medium text-slate-500">
            Official certificate verification
          </p>
        </header>

        {/* MAIN VERIFICATION CARD */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <div
              role="status"
              className="flex min-h-72 flex-col items-center justify-center gap-4 p-8"
            >
              <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
              <p className="text-sm font-medium text-slate-600">Verifying certificate...</p>
            </div>
          ) : !certificate ? (
            <div className="flex flex-col items-center px-5 py-12 text-center sm:px-10">
              <div className="rounded-full bg-amber-50 p-5 text-amber-600">
                <AlertCircle size={42} />
              </div>
              <h1 className="mt-5 text-2xl font-bold">Unable to verify certificate</h1>
              <p role="alert" className="mt-3 max-w-md text-sm leading-6 text-slate-500">
                {currentResult?.errorMessage || "A valid certificate ID is required."}
              </p>
              {verificationId && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <RefreshCw size={16} />
                  Try again
                </button>
              )}
            </div>
          ) : (
            <>
              {/* STATUS BANNER */}
              <div
                className={`flex flex-col items-center border-b px-5 py-10 text-center sm:px-8 ${
                  isValid ? "border-emerald-100 bg-emerald-50" : "border-red-100 bg-red-50"
                }`}
              >
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-full ${
                    isValid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {isValid ? <ShieldCheck size={42} /> : <ShieldX size={42} />}
                </div>

                <h1
                  className={`mt-5 text-2xl font-bold sm:text-3xl ${
                    isValid ? "text-emerald-800" : "text-red-800"
                  }`}
                >
                  {isValid ? "Certificate verified" : "Certificate revoked"}
                </h1>

                <p
                  className={`mt-3 max-w-md text-sm leading-6 ${
                    isValid ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {isValid
                    ? "This is an authentic and valid certificate issued by EDUCATE."
                    : "This certificate has been revoked and is no longer valid."}
                </p>
              </div>

              {/* PUBLIC CERTIFICATE DETAILS */}
              <div className="space-y-6 p-5 sm:p-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Issued to
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-bold text-[#172B47] sm:text-3xl [overflow-wrap:anywhere]">
                    {certificate.learnerName}
                  </h2>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Course completed
                  </p>
                  <div className="mt-3 flex items-start gap-3">
                    <div className="shrink-0 rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                      <GraduationCap size={22} />
                    </div>
                    <h2 className="min-w-0 pt-1 text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]">
                      {certificate.courseTitle}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-lg bg-slate-100 p-2.5 text-slate-600">
                      <CalendarDays size={19} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-slate-500">Issued on</p>
                      <p className="mt-1 font-semibold">{formatDate(certificate.issuedAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-lg bg-slate-100 p-2.5 text-slate-600">
                      <Award size={19} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Issued by</p>
                      <p className="mt-1 font-semibold">EDUCATE</p>
                    </div>
                  </div>
                </div>

                {!isValid && certificate.revokedAt && (
                  <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
                    <ShieldX size={20} className="mt-0.5 shrink-0 text-red-600" />
                    <div>
                      <p className="text-sm font-semibold text-red-700">Revoked on</p>
                      <p className="mt-1 text-sm text-red-600">
                        {formatDate(certificate.revokedAt)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <Fingerprint size={21} className="mt-0.5 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Certificate ID
                    </p>
                    <p className="mt-2 break-all font-mono text-sm text-slate-700">
                      {certificate.verificationId}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                  <span className="text-xs text-slate-500">Status retrieved from EDUCATE.</span>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <RefreshCw size={14} />
                    Check again
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <div className="mt-8 text-center">
          <Link
            to="/courses"
            className="inline-flex items-center justify-center gap-2 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
          >
            <ArrowLeft size={16} />
            Explore EDUCATE courses
          </Link>
        </div>
      </div>
    </main>
  );
}
