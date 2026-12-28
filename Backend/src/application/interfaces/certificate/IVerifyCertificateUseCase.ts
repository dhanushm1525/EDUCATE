export interface CertificateVerificationDTO {
  verificationId: string;

  learnerName: string;

  courseTitle: string;

  issuedAt: Date;

  status: "valid" | "revoked";

  revokedAt?: Date;
}

export interface IVerifyCertificateUseCase {
  execute(
    verificationId: string,
  ): Promise<CertificateVerificationDTO>;
}