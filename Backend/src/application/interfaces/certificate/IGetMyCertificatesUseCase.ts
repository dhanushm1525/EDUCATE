export interface MyCertificateDTO {
  verificationId: string;

  courseId: string;

  learnerName: string;

  courseTitle: string;

  issuedAt: Date;

  status: "valid" | "revoked";

  revokedAt?: Date;
}

export interface IGetMyCertificatesUseCase {
  execute(userId: string): Promise<MyCertificateDTO[]>;
}
