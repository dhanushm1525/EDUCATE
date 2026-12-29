export type CertificateStatus =
  | "valid"
  | "revoked";

// ============================================
// PUBLIC CERTIFICATE DETAILS
// ============================================

export interface CertificateVerification {
  verificationId: string;

  learnerName: string;

  courseTitle: string;

  issuedAt: string;

  status: CertificateStatus;

  revokedAt?: string;
}

// ============================================
// LEARNER CERTIFICATE
// ============================================

export interface Certificate
  extends CertificateVerification {
  courseId: string;
}

// ============================================
// ADMIN CERTIFICATE DETAILS
// ============================================

export interface AdminCertificate
  extends CertificateVerification {
  revocationReason?: string;
}

// ============================================
// ADMIN CERTIFICATE STATUS FILTER
// ============================================

export type CertificateStatusFilter =
  | CertificateStatus
  | "all";

// ============================================
// ADMIN CERTIFICATE QUERY
// ============================================

export interface AdminCertificateQuery {
  page: number;

  limit: number;

  search?: string;

  status?: CertificateStatusFilter;
}

// ============================================
// ADMIN CERTIFICATE LIST RESULT
// ============================================

export interface AdminCertificateListResult {
  certificates: AdminCertificate[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}

// ============================================
// CERTIFICATE REVOCATION RESULT
// ============================================

export interface RevokeCertificateResult {
  verificationId: string;

  status: "revoked";

  revokedAt: string;

  alreadyRevoked: boolean;
}

// ============================================
// API RESPONSE
// ============================================

export interface CertificateApiResponse<T> {
  success: boolean;

  message: string;

  data: T;
}