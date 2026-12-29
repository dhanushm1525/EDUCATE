import { apiClient } from "./apiClient";
import { API_ROUTES } from "../constants/apiRoutes";
import type {
  Certificate,
  CertificateVerification,
  CertificateApiResponse,
  RevokeCertificateResult,
  AdminCertificateQuery,
  AdminCertificateListResult,
} from "../types/certificate";

export const certificateService = {
  getMyCertificates: async (): Promise<Certificate[]> => {
    const response = await apiClient.get<
      CertificateApiResponse<Certificate[]>
    >(API_ROUTES.certificates.getMine);

    return response.data.data;
  },

  getAdminCertificates: async (
    query: AdminCertificateQuery,
  ): Promise<AdminCertificateListResult> => {
    const response = await apiClient.get<
      CertificateApiResponse<AdminCertificateListResult>
    >(API_ROUTES.certificates.getAll, {
      params: {
        page: query.page,
        limit: query.limit,
        search: query.search?.trim() || undefined,
        status: query.status !== "all" ? query.status : undefined,
      },
    });

    return response.data.data;
  },

  verifyCertificate: async (
    verificationId: string,
  ): Promise<CertificateVerification> => {
    const response = await apiClient.get<
      CertificateApiResponse<CertificateVerification>
    >(API_ROUTES.certificates.verify(verificationId));

    return response.data.data;
  },

  downloadCertificate: async (verificationId: string): Promise<Blob> => {
    const response = await apiClient.get<Blob>(
      API_ROUTES.certificates.download(verificationId),
      { responseType: "blob" },
    );

    return response.data;
  },

  revokeCertificate: async (
    verificationId: string,
    reason: string,
  ): Promise<RevokeCertificateResult> => {
    const response = await apiClient.patch<
      CertificateApiResponse<RevokeCertificateResult>
    >(API_ROUTES.certificates.revoke(verificationId), { reason });

    return response.data.data;
  },
};