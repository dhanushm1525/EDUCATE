import { Certificate } from "../../entities/Certificate";

export interface ICertificateRepository {
    // Create a certificate, or return the existing
    // certificate for the same learner and course.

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

    revoke(
        verificationId: string,
        revokedBy: string,
        revocationReason: string,
        revokedAt: Date,
    ): Promise<Certificate | null>;
}