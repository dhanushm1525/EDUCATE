export interface DownloadCertificateResult {
    filename: string;

    buffer: Buffer;
}

export interface IDownloadCertificateUseCase {
    execute(
        userId: string,

        verificationId: string,
    ): Promise<DownloadCertificateResult>;
}