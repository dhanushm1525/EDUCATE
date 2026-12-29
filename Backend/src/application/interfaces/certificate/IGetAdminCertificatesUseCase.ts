// ============================================
// ADMIN CERTIFICATE LIST INPUT
// ============================================

export interface GetAdminCertificatesInput {
    page?: number;

    limit?: number;

    search?: string;

    status?: string;
}

// ============================================
// ADMIN CERTIFICATE DETAILS
// ============================================

export interface AdminCertificateDTO {
    verificationId: string;

    learnerName: string;

    courseTitle: string;

    status: "valid" | "revoked";

    issuedAt: Date;

    revokedAt?: Date;

    revocationReason?: string;
}

// ============================================
// ADMIN CERTIFICATE LIST RESULT
// ============================================

export interface GetAdminCertificatesResult {
    certificates: AdminCertificateDTO[];

    pagination: {
        page: number;

        limit: number;

        total: number;

        totalPages: number;
    };
}

// ============================================
// USE CASE CONTRACT
// ============================================

export interface IGetAdminCertificatesUseCase {
    execute(
        input: GetAdminCertificatesInput,
    ): Promise<GetAdminCertificatesResult>;
}