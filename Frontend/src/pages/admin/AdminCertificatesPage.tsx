import { useState, type FormEvent } from "react";

import { Search, ShieldCheck, ShieldX, Loader2, Award } from "lucide-react";

import { certificateService } from "../../services/certificate.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type { CertificateVerification } from "../../types/certificate";

const UUID_PATTERN = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",

    month: "long",

    year: "numeric",

    timeZone: "UTC",
  });

export default function AdminCertificatesPage() {
  const [verificationId, setVerificationId] = useState("");

  const [certificate, setCertificate] = useState<CertificateVerification | null>(null);

  const [reason, setReason] = useState("");

  const [isSearching, setIsSearching] = useState(false);

  const [isRevoking, setIsRevoking] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  // ============================================
  // FIND CERTIFICATE
  // ============================================

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSearching || isRevoking) {
      return;
    }

    setErrorMessage("");

    setSuccessMessage("");

    setCertificate(null);

    setReason("");

    const normalizedId = verificationId.trim();

    if (!UUID_PATTERN.test(normalizedId)) {
      setErrorMessage("Enter a valid certificate verification ID.");

      return;
    }

    setIsSearching(true);

    try {
      const result = await certificateService.verifyCertificate(normalizedId);

      setCertificate(result);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSearching(false);
    }
  };

  // ============================================
  // REVOKE CERTIFICATE
  // ============================================

  const handleRevoke = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!certificate || certificate.status !== "valid" || isRevoking || isSearching) {
      return;
    }

    const normalizedReason = reason.trim();

    if (!normalizedReason || normalizedReason.length > 500) {
      setErrorMessage("Enter a revocation reason of up to 500 characters.");

      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to revoke this certificate? This action cannot currently be undone.",
    );

    if (!confirmed) {
      return;
    }

    setIsRevoking(true);

    setErrorMessage("");

    setSuccessMessage("");

    try {
      const result = await certificateService.revokeCertificate(
        certificate.verificationId,

        normalizedReason,
      );

      setCertificate({
        ...certificate,

        status: "revoked",

        revokedAt: result.revokedAt,
      });

      setSuccessMessage(
        result.alreadyRevoked
          ? "Certificate is already revoked."
          : "Certificate revoked successfully.",
      );

      setReason("");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsRevoking(false);
    }
  };

  const isRevoked = certificate?.status === "revoked";

  return (
    <main className="min-h-[70vh] min-w-0 rounded-xl bg-slate-50 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-4xl">
        {/* PAGE HEADER */}

        <div className="mb-8">
          <div className="mb-3 inline-flex rounded-xl bg-indigo-100 p-3 text-indigo-700">
            <Award size={26} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Manage Certificates</h1>

          <p className="mt-2 text-sm text-slate-500">
            Look up a certificate and revoke it when necessary.
          </p>
        </div>

        {/* CERTIFICATE SEARCH */}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSearch}>
            <label htmlFor="verificationId" className="text-sm font-semibold">
              Certificate verification ID
            </label>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="verificationId"
                type="text"
                value={verificationId}
                onChange={(event) => setVerificationId(event.target.value)}
                maxLength={36}
                disabled={isSearching || isRevoking}
                placeholder="Enter certificate verification ID"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                required
              />

              <button
                type="submit"
                disabled={isSearching || isRevoking || !verificationId.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSearching ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Search size={18} />
                )}
                Search
              </button>
            </div>
          </form>
        </section>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {successMessage}
          </div>
        )}

        {/* CERTIFICATE DETAILS */}

        {certificate && (
          <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-6">
              <h2 className="text-lg font-semibold">Certificate details</h2>

              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
                  isRevoked ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {isRevoked ? <ShieldX size={16} /> : <ShieldCheck size={16} />}

                {isRevoked ? "Revoked" : "Valid"}
              </span>
            </div>

            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Learner name</p>

                <p className="mt-1 break-words font-semibold">{certificate.learnerName}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Course</p>

                <p className="mt-1 break-words font-semibold">{certificate.courseTitle}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Issued on</p>

                <p className="mt-1 font-semibold">{formatDate(certificate.issuedAt)}</p>
              </div>

              {certificate.revokedAt && (
                <div>
                  <p className="text-sm text-slate-500">Revoked on</p>

                  <p className="mt-1 font-semibold text-red-700">
                    {formatDate(certificate.revokedAt)}
                  </p>
                </div>
              )}

              <div className="sm:col-span-2">
                <p className="text-sm text-slate-500">Verification ID</p>

                <p className="mt-1 break-all font-mono text-sm">{certificate.verificationId}</p>
              </div>
            </div>

            {/* REVOCATION FORM */}

            {!isRevoked && (
              <form onSubmit={handleRevoke} className="border-t border-red-100 bg-red-50/50 p-6">
                <h3 className="font-semibold text-red-800">Revoke certificate</h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Revoking this certificate will make it invalid for public verification and prevent
                  further downloads.
                </p>

                <label htmlFor="revocationReason" className="mt-5 block text-sm font-medium">
                  Revocation reason
                </label>

                <textarea
                  id="revocationReason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={500}
                  rows={4}
                  disabled={isRevoking}
                  placeholder="Explain why this certificate must be revoked..."
                  className="mt-2 w-full resize-y rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                  required
                />

                <p className="mt-1 text-right text-xs text-slate-500">{reason.length}/500</p>

                <button
                  type="submit"
                  disabled={isRevoking || !reason.trim()}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {isRevoking ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ShieldX size={16} />
                  )}

                  {isRevoking ? "Revoking..." : "Revoke certificate"}
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
