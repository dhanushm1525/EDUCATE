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