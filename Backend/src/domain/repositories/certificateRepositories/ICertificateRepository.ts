import { Certificate } from "../../entities/Certificate";

// ============================================
// ADMIN CERTIFICATE LIST QUERY
// ============================================

export interface CertificateListQuery {
  page: number;

  limit: number;

  search?: string;

  status?: "valid" | "revoked";
}

// ============================================
// ADMIN CERTIFICATE LIST RESULT
// ============================================

export interface CertificateListResult {
  certificates: Certificate[];

  total: number;
}

// ============================================
// CERTIFICATE REPOSITORY
// ============================================

export interface ICertificateRepository {
  createIfAbsent(
    certificate: Certificate,
  ): Promise<Certificate>;

  findByUserAndCourse(
    userId: string,

    courseId: string,
  ): Promise<Certificate | null>;

  findByUserId(
    userId: string,
  ): Promise<Certificate[]>;

  findByVerificationId(
    verificationId: string,
  ): Promise<Certificate | null>;

  findAll(
    query: CertificateListQuery,
  ): Promise<CertificateListResult>;

  revoke(
    verificationId: string,

    revokedBy: string,

    revocationReason: string,

    revokedAt: Date,
  ): Promise<Certificate | null>;
}