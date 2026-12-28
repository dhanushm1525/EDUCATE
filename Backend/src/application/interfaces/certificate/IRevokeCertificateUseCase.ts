export interface RevokeCertificateInput {
  verificationId: string;

  adminId: string;

  reason: string;
}

export interface RevokeCertificateResult {
  verificationId: string;

  status: "revoked";

  revokedAt: Date;

  alreadyRevoked: boolean;
}

export interface IRevokeCertificateUseCase {
  execute(
    input: RevokeCertificateInput,
  ): Promise<RevokeCertificateResult>;
}