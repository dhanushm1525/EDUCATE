import { useEffect, useRef, useState, type FormEvent } from "react";

import { Link } from "react-router-dom";

import {
  Search,
  ShieldCheck,
  ShieldX,
  Loader2,
  Award,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  AlertCircle,
} from "lucide-react";

import { Modal } from "../../components/common/ui/Modal";

import { certificateService } from "../../services/certificate.service";

import { getApiErrorMessage } from "../../utils/apiError";

import type {
  AdminCertificate,
  AdminCertificateListResult,
  CertificateStatusFilter,
} from "../../types/certificate";

// ============================================
// CONSTANTS
// ============================================

const PAGE_SIZE = 10;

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
// ADMIN CERTIFICATES PAGE
// ============================================

export default function AdminCertificatesPage() {
  // Search and pagination

  const [searchInput, setSearchInput] = useState("");

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<CertificateStatusFilter>("all");

  const [page, setPage] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  // Certificate listing

  const [result, setResult] = useState<AdminCertificateListResult | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");

  // Selected certificate

  const [selectedCertificate, setSelectedCertificate] = useState<AdminCertificate | null>(null);

  const [reason, setReason] = useState("");

  const [isRevoking, setIsRevoking] = useState(false);

  const [actionError, setActionError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  // Revocation confirmation

  const [pendingRevocation, setPendingRevocation] = useState<{
    certificate: AdminCertificate;
    reason: string;
  } | null>(null);

  const revocationInFlightRef = useRef(false);

  // ============================================
  // LOAD CERTIFICATES
  // ============================================

  useEffect(() => {
    let active = true;

    const loadCertificates = async () => {
      try {
        const response = await certificateService.getAdminCertificates({
          page,
          limit: PAGE_SIZE,
          search,
          status,
        });

        if (active) {
          setResult(response);
          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setResult(null);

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
  }, [page, search, status, reloadKey]);

  // ============================================
  // CLEAR SELECTION
  // ============================================

  const clearSelection = () => {
    setSelectedCertificate(null);
    setPendingRevocation(null);
    setReason("");
    setActionError("");
  };

  // ============================================
  // PREPARE LIST RELOAD
  // ============================================

  const prepareReload = () => {
    setIsLoading(true);
    setResult(null);
    setErrorMessage("");
    clearSelection();
  };

  // ============================================
  // SEARCH CERTIFICATES
  // ============================================

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading || isRevoking) {
      return;
    }

    prepareReload();

    setSuccessMessage("");

    setSearch(searchInput.trim());

    setPage(1);

    setReloadKey((previous) => previous + 1);
  };

  // ============================================
  // RESET FILTERS
  // ============================================

  const handleResetFilters = () => {
    if (isLoading || isRevoking) {
      return;
    }

    prepareReload();

    setSuccessMessage("");

    setSearchInput("");

    setSearch("");

    setStatus("all");

    setPage(1);

    setReloadKey((previous) => previous + 1);
  };

  // ============================================
  // CHANGE STATUS FILTER
  // ============================================

  const handleStatusChange = (nextStatus: CertificateStatusFilter) => {
    if (isLoading || isRevoking || nextStatus === status) {
      return;
    }

    prepareReload();

    setSuccessMessage("");

    setStatus(nextStatus);

    setPage(1);
  };

  // ============================================
  // CHANGE PAGE
  // ============================================

  const handlePageChange = (nextPage: number) => {
    if (isLoading || isRevoking || nextPage < 1 || nextPage === page) {
      return;
    }

    prepareReload();

    setSuccessMessage("");

    setPage(nextPage);
  };

  // ============================================
  // REFRESH CERTIFICATES
  // ============================================

  const handleRefresh = () => {
    if (isRevoking || isLoading) {
      return;
    }

    prepareReload();

    setSuccessMessage("");

    setReloadKey((previous) => previous + 1);
  };

  // ============================================
  // SELECT CERTIFICATE
  // ============================================

  const handleSelectCertificate = (certificate: AdminCertificate) => {
    if (isLoading || isRevoking) {
      return;
    }

    setSelectedCertificate(certificate);

    setPendingRevocation(null);

    setReason("");

    setActionError("");

    setSuccessMessage("");
  };

  // ============================================
  // OPEN REVOCATION CONFIRMATION
  // ============================================

  const handleRevoke = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !selectedCertificate ||
      selectedCertificate.status !== "valid" ||
      isRevoking ||
      isLoading ||
      revocationInFlightRef.current
    ) {
      return;
    }

    const normalizedReason = reason.trim();

    if (!normalizedReason || normalizedReason.length > 500) {
      setActionError("Enter a revocation reason of up to 500 characters.");

      return;
    }

    setActionError("");

    setPendingRevocation({
      certificate: selectedCertificate,
      reason: normalizedReason,
    });
  };

  // ============================================
  // CONFIRM CERTIFICATE REVOCATION
  // ============================================

  const handleConfirmRevoke = async () => {
    if (
      !pendingRevocation ||
      pendingRevocation.certificate.status !== "valid" ||
      isRevoking ||
      isLoading ||
      revocationInFlightRef.current
    ) {
      return;
    }

    revocationInFlightRef.current = true;

    setIsRevoking(true);

    setActionError("");

    setSuccessMessage("");

    try {
      const response = await certificateService.revokeCertificate(
        pendingRevocation.certificate.verificationId,
        pendingRevocation.reason,
      );

      setSuccessMessage(
        response.alreadyRevoked
          ? "Certificate is already revoked."
          : "Certificate revoked successfully.",
      );

      prepareReload();

      setPage(1);

      setReloadKey((previous) => previous + 1);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      revocationInFlightRef.current = false;

      setIsRevoking(false);

      setPendingRevocation(null);
    }
  };

  // ============================================
  // DERIVED STATE
  // ============================================

  const certificates = result?.certificates ?? [];

  const pagination = result?.pagination;

  const isBusy = isLoading || isRevoking;

  // ============================================
  // RENDER PAGE
  // ============================================

  return (
    <main className="min-h-[70vh] min-w-0 rounded-xl bg-slate-50 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-7xl">
        {/* PAGE HEADER */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex rounded-xl bg-indigo-100 p-3 text-indigo-700">
              <Award size={26} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight">Manage Certificates</h1>

            <p className="mt-2 text-sm text-slate-500">
              Search, verify and manage issued course certificates.
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium transition hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* SEARCH AND FILTERS */}

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="certificateSearch" className="sr-only">
                Search certificates
              </label>

              <Search
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="certificateSearch"
                type="text"
                value={searchInput}
                maxLength={100}
                disabled={isBusy}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search learner, course or certificate ID"
                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Search size={17} />
              Search
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label htmlFor="certificateStatus" className="text-sm font-medium text-slate-600">
              Certificate status
            </label>

            <select
              id="certificateStatus"
              value={status}
              disabled={isBusy}
              onChange={(event) =>
                handleStatusChange(event.target.value as CertificateStatusFilter)
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="all">All certificates</option>

              <option value="valid">Valid</option>

              <option value="revoked">Revoked</option>
            </select>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleResetFilters}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Reset filters
            </button>
          </div>
        </section>

        {/* SUCCESS MESSAGE */}

        {successMessage && (
          <div
            role="status"
            className="mt-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <ShieldCheck size={19} className="shrink-0" />

            {successMessage}
          </div>
        )}

        {/* CERTIFICATE LIST */}

        <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <h2 className="font-semibold">Issued certificates</h2>

            {!isLoading && pagination && (
              <span className="text-sm text-slate-500">
                {pagination.total} matching{" "}
                {pagination.total === 1 ? "certificate" : "certificates"}
              </span>
            )}
          </div>

          {isLoading ? (
            /* Loading state */

            <div role="status" className="flex min-h-60 flex-col items-center justify-center gap-3">
              <Loader2 size={32} className="animate-spin text-indigo-600" />

              <p className="text-sm text-slate-500">Loading certificates...</p>
            </div>
          ) : errorMessage ? (
            /* Error state */

            <div role="alert" className="p-6 text-center">
              <AlertCircle size={32} className="mx-auto text-red-600" />

              <p className="mt-3 font-semibold text-red-700">Unable to load certificates</p>

              <p className="mt-2 text-sm text-red-600">{errorMessage}</p>

              <button
                type="button"
                onClick={handleRefresh}
                className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Try again
              </button>
            </div>
          ) : certificates.length === 0 ? (
            /* Empty state */

            <div className="p-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Award size={32} />
              </div>

              <h3 className="text-lg font-semibold">No certificates found</h3>

              <p className="mt-2 text-sm text-slate-500">
                {search || status !== "all"
                  ? "Try a different search or status filter."
                  : "No certificates are available on this page."}
              </p>

              {(search || status !== "all") && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-100"
                >
                  Show all certificates
                </button>
              )}
            </div>
          ) : (
            /* Certificate table */

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-4">
                      Learner
                    </th>

                    <th scope="col" className="px-5 py-4">
                      Course
                    </th>

                    <th scope="col" className="px-5 py-4">
                      Issued on
                    </th>

                    <th scope="col" className="px-5 py-4">
                      Verification ID
                    </th>

                    <th scope="col" className="px-5 py-4">
                      Status
                    </th>

                    <th scope="col" className="px-5 py-4 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {certificates.map((certificate) => {
                    const isRevoked = certificate.status === "revoked";

                    const isSelected =
                      selectedCertificate?.verificationId === certificate.verificationId;

                    return (
                      <tr
                        key={certificate.verificationId}
                        className={isSelected ? "bg-indigo-50" : "transition hover:bg-slate-50"}
                      >
                        <td className="max-w-48 px-5 py-4 font-medium [overflow-wrap:anywhere]">
                          {certificate.learnerName}
                        </td>

                        <td className="max-w-56 px-5 py-4 text-slate-600 [overflow-wrap:anywhere]">
                          {certificate.courseTitle}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(certificate.issuedAt)}
                        </td>

                        <td className="px-5 py-4">
                          <p className="max-w-40 break-all font-mono text-xs text-slate-500">
                            {certificate.verificationId}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`
                              inline-flex items-center
                              gap-1.5 whitespace-nowrap
                              rounded-full px-2.5 py-1
                              text-xs font-semibold
                              ${
                                isRevoked
                                  ? "bg-red-100 text-red-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }
                            `}
                          >
                            {isRevoked ? <ShieldX size={14} /> : <ShieldCheck size={14} />}

                            {isRevoked ? "Revoked" : "Valid"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Link
                              to={`/certificates/verify/${encodeURIComponent(
                                certificate.verificationId,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Verify certificate for ${certificate.learnerName}`}
                              title="Public verification"
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <ExternalLink size={16} />
                            </Link>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSelectCertificate(certificate)}
                              className="whitespace-nowrap rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
                            >
                              View details
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}

          {!isLoading && pagination && (pagination.totalPages > 1 || page > 1) && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-4">
              <p className="text-sm text-slate-500">
                Page {page} of {Math.max(1, pagination.totalPages)}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isBusy}
                  onClick={() => handlePageChange(page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= pagination.totalPages || isBusy}
                  onClick={() => handlePageChange(page + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ========================================
            SELECTED CERTIFICATE DETAILS
        ======================================== */}

        {selectedCertificate && (
          <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-5">
              <h2 className="text-lg font-semibold">Certificate details</h2>

              <button
                type="button"
                disabled={isRevoking}
                onClick={clearSelection}
                aria-label="Close certificate details"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-sm text-slate-500">Learner name</p>

                <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
                  {selectedCertificate.learnerName}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Course</p>

                <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
                  {selectedCertificate.courseTitle}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Issued on</p>

                <p className="mt-1 font-semibold">{formatDate(selectedCertificate.issuedAt)}</p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Certificate status</p>

                <p
                  className={`
                    mt-1 font-semibold
                    ${selectedCertificate.status === "valid" ? "text-emerald-600" : "text-red-600"}
                  `}
                >
                  {selectedCertificate.status === "valid" ? "Valid" : "Revoked"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-sm text-slate-500">Verification ID</p>

                <p className="mt-1 break-all font-mono text-sm">
                  {selectedCertificate.verificationId}
                </p>
              </div>
            </div>

            {/* Existing revocation details */}

            {selectedCertificate.status === "revoked" && (
              <div className="border-t border-red-100 bg-red-50 p-5 sm:p-6">
                <h3 className="flex items-center gap-2 font-semibold text-red-700">
                  <ShieldX size={19} />
                  Certificate revoked
                </h3>

                {selectedCertificate.revokedAt && (
                  <p className="mt-3 text-sm text-red-700">
                    Revoked on {formatDate(selectedCertificate.revokedAt)}
                  </p>
                )}

                <p className="mt-4 text-sm font-semibold text-slate-700">Revocation reason</p>

                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]">
                  {selectedCertificate.revocationReason || "No reason recorded."}
                </p>
              </div>
            )}

            {/* Revocation form */}

            {selectedCertificate.status === "valid" && (
              <form
                onSubmit={handleRevoke}
                className="border-t border-red-100 bg-red-50/50 p-5 sm:p-6"
              >
                <h3 className="flex items-center gap-2 font-semibold text-red-800">
                  <ShieldX size={19} />
                  Revoke certificate
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Revoking this certificate makes it invalid for public verification and prevents
                  future downloads.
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

                {actionError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    <AlertCircle size={17} className="shrink-0" />

                    {actionError}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={isBusy || !reason.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShieldX size={17} />
                    Revoke certificate
                  </button>

                  <button
                    type="button"
                    disabled={isRevoking}
                    onClick={clearSelection}
                    className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* ========================================
            REVOCATION CONFIRMATION MODAL
        ======================================== */}

        <Modal
          open={pendingRevocation !== null}
          onClose={() => {
            if (!revocationInFlightRef.current) {
              setPendingRevocation(null);
            }
          }}
          title="Revoke certificate?"
          description="The certificate will become invalid for public verification and future downloads."
          theme="light"
          width="md"
          closeDisabled={isRevoking}
        >
          {pendingRevocation && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                <ShieldX size={24} className="shrink-0 text-red-600" />

                <div>
                  <p className="text-sm font-semibold text-red-800">Permanent revocation</p>

                  <p className="mt-1 text-sm leading-6 text-red-700">
                    This action cannot currently be undone.
                  </p>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">Learner</p>

                  <p className="mt-1 font-semibold text-slate-900 [overflow-wrap:anywhere]">
                    {pendingRevocation.certificate.learnerName}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Course</p>

                  <p className="mt-1 text-sm font-medium text-slate-700 [overflow-wrap:anywhere]">
                    {pendingRevocation.certificate.courseTitle}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">Revocation reason</p>

                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 [overflow-wrap:anywhere]">
                    {pendingRevocation.reason}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isRevoking}
                  onClick={() => setPendingRevocation(null)}
                  className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isRevoking}
                  onClick={() => void handleConfirmRevoke()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {isRevoking ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <ShieldX size={17} />
                  )}

                  {isRevoking ? "Revoking..." : "Revoke certificate"}
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </main>
  );
}
