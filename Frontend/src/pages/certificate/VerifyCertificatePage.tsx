import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Award, ShieldCheck, ShieldX, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { certificateService } from "../../services/certificate.service";
import { getApiErrorMessage } from "../../utils/apiError";
import type { CertificateVerification } from "../../types/certificate";

interface VerificationResult {
  verificationId: string;
  certificate: CertificateVerification | null;
  errorMessage: string;
}

const formatDate = (date: string) =>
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

  // ============================================
  // VERIFY CERTIFICATE
  // ============================================

  useEffect(() => {
    if (!verificationId) {
      return;
    }

    let active = true;

    const verifyCertificate = async () => {
      try {
        const certificate = await certificateService.verifyCertificate(verificationId);
        if (active) {
          setResult({
            verificationId,
            certificate,
            errorMessage: "",
          });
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
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-2xl">
        {/* PLATFORM BRAND */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <Award size={30} className="text-indigo-600" />
            <span className="text-2xl font-bold tracking-wider">EDUCATE</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">Official certificate verification</p>
        </div>

        {/* MAIN VERIFICATION CARD */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-4 p-8">
              <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
              <p className="text-slate-500">Verifying certificate...</p>
            </div>
          ) : !certificate ? (
            <div className="flex flex-col items-center p-10 text-center">
              <div className="rounded-full bg-red-50 p-5 text-red-600">
                <AlertCircle size={40} />
              </div>
              <h1 className="mt-5 text-2xl font-bold">Unable to verify certificate</h1>
              <p role="alert" className="mt-3 text-sm leading-6 text-slate-500">
                {currentResult?.errorMessage || "A valid certificate ID is required."}
              </p>
              {verificationId && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-6 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Try again
                </button>
              )}
            </div>
          ) : (
            <>
              {/* VERIFICATION STATUS */}
              <div
                className={`flex flex-col items-center px-6 py-10 text-center ${
                  isValid ? "bg-emerald-50" : "bg-red-50"
                }`}
              >
                <div
                  className={`rounded-full p-5 ${
                    isValid ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  }`}
                >
                  {isValid ? <ShieldCheck size={44} /> : <ShieldX size={44} />}
                </div>

                <h1
                  className={`mt-5 text-2xl font-bold ${
                    isValid ? "text-emerald-800" : "text-red-800"
                  }`}
                >
                  {isValid ? "Certificate verified" : "Certificate revoked"}
                </h1>

                <p className={`mt-2 text-sm ${isValid ? "text-emerald-700" : "text-red-700"}`}>
                  {isValid
                    ? "This certificate is authentic and valid."
                    : "This certificate is no longer valid."}
                </p>
              </div>

              {/* PUBLIC CERTIFICATE DETAILS */}
              <div className="space-y-6 p-6 sm:p-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Issued to
                  </p>
                  <h2 className="mt-2 break-words text-2xl font-bold">{certificate.learnerName}</h2>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Course completed
                  </p>
                  <h2 className="mt-2 break-words text-lg font-semibold">
                    {certificate.courseTitle}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-slate-500">Issued on</p>
                    <p className="mt-1 font-semibold">{formatDate(certificate.issuedAt)}</p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Issued by</p>
                    <p className="mt-1 font-semibold">EDUCATE</p>
                  </div>

                  {certificate.revokedAt && (
                    <div>
                      <p className="text-sm text-slate-500">Revoked on</p>
                      <p className="mt-1 font-semibold text-red-700">
                        {formatDate(certificate.revokedAt)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Certificate ID
                  </p>
                  <p className="mt-2 break-all font-mono text-sm text-slate-700">
                    {certificate.verificationId}
                  </p>
                </div>
              </div>
            </>
          )}
        </section>

        <div className="mt-6 text-center">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft size={16} />
            Explore EDUCATE courses
          </Link>
        </div>
      </div>
    </main>
  );
}
