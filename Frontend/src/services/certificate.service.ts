import { apiClient } from "./apiClient";

import { API_ROUTES } from "../constants/apiRoutes";

import type {
  Certificate,
  CertificateVerification,
  CertificateApiResponse,
  RevokeCertificateResult,
} from "../types/certificate";

export const certificateService = {
  // ============================================
  // GET MY CERTIFICATES
  // ============================================

  getMyCertificates: async (): Promise<Certificate[]> => {
    const response =
      await apiClient.get<
        CertificateApiResponse<Certificate[]>
      >(
        API_ROUTES.certificates.getMine,
      );

    return response.data.data;
  },

  // ============================================
  // PUBLIC CERTIFICATE VERIFICATION
  // ============================================

  verifyCertificate: async (
    verificationId: string,
  ): Promise<CertificateVerification> => {
    const response =
      await apiClient.get<
        CertificateApiResponse<CertificateVerification>
      >(
        API_ROUTES.certificates.verify(
          verificationId,
        ),
      );

    return response.data.data;
  },

  // ============================================
  // DOWNLOAD CERTIFICATE PDF
  // ============================================

  downloadCertificate: async (
    verificationId: string,
  ): Promise<Blob> => {
    const response =
      await apiClient.get<Blob>(
        API_ROUTES.certificates.download(
          verificationId,
        ),
        {
          responseType: "blob",
        },
      );

    return response.data;
  },

  // ============================================
  // ADMIN: REVOKE CERTIFICATE
  // ============================================

  revokeCertificate: async (
    verificationId: string,

    reason: string,
  ): Promise<RevokeCertificateResult> => {
    const response =
      await apiClient.patch<
        CertificateApiResponse<RevokeCertificateResult>
      >(
        API_ROUTES.certificates.revoke(
          verificationId,
        ),
        {
          reason,
        },
      );

    return response.data.data;
  },
};