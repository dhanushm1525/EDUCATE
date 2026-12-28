import { Certificate } from "../../../domain/entities/Certificate";

export interface ICertificatePdfGenerator {
  generate(
    certificate: Certificate,
  ): Promise<Buffer>;
}