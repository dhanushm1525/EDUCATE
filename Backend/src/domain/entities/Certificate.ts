export interface Certificate {
    // Internal database identity.

    certificateId?: string;

    // Public certificate verification identity.

    verificationId: string;

    // Certificate recipient and course references.

    userId: string;

    courseId: string;

    // Snapshot of the details at the time of issuance.

    learnerName: string;

    courseTitle: string;

    // Issuance information.

    issuedAt: Date;

    // Revocation information.

    revokedAt?: Date;

    revokedBy?: string;

    revocationReason?: string;

    createdAt: Date;

    updatedAt: Date;
}