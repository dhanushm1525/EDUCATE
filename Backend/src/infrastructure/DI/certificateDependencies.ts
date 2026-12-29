import { env } from "../config/env";

// ============================================
// INFRASTRUCTURE SERVICES
// ============================================

import { PdfKitCertificateGenerator } from "../services/PdfKitCertificateGenerator";

// ============================================
// APPLICATION USE CASES
// ============================================

import { GetMyCertificatesUseCase } from "../../application/use-cases/certificate/GetMyCertificatesUseCase";

import { VerifyCertificateUseCase } from "../../application/use-cases/certificate/VerifyCertificateUseCase";

import { DownloadCertificateUseCase } from "../../application/use-cases/certificate/DownloadCertificateUseCase";

import { RevokeCertificateUseCase } from "../../application/use-cases/certificate/RevokeCertificateUseCase";

import { GetAdminCertificatesUseCase } from "../../application/use-cases/certificate/GetAdminCertificatesUseCase";

// ============================================
// CONTROLLERS
// ============================================

import { GetMyCertificatesController } from "../../presentation/controllers/certificate/GetMyCertificatesController";

import { VerifyCertificateController } from "../../presentation/controllers/certificate/VerifyCertificateController";

import { DownloadCertificateController } from "../../presentation/controllers/certificate/DownloadCertificateController";

import { RevokeCertificateController } from "../../presentation/controllers/certificate/RevokeCertificateController";

import { GetAdminCertificatesController } from "../../presentation/controllers/certificate/GetAdminCertificatesController";

// ============================================
// SHARED DEPENDENCIES
// ============================================

import { certificateRepository } from "./repositoryDependencies";

import {
  getMyCourseProgressUseCase,
  certificateIssuanceService,
} from "./courseProgressDependencies";

// ============================================
// CERTIFICATE VERIFICATION URL
// ============================================

const certificateVerificationBaseUrl = new URL(
  "/certificates/verify/",

  env.clientUrl,
).toString();

// ============================================
// CERTIFICATE PDF GENERATOR
// ============================================

const certificatePdfGenerator =
  new PdfKitCertificateGenerator(
    certificateVerificationBaseUrl,

    env.certificateFontPath,
  );

// ============================================
// GET MY CERTIFICATES
// ============================================

const getMyCertificatesUseCase =
  new GetMyCertificatesUseCase(
    certificateRepository,

    getMyCourseProgressUseCase,

    certificateIssuanceService,
  );

// ============================================
// VERIFY CERTIFICATE
// ============================================

const verifyCertificateUseCase =
  new VerifyCertificateUseCase(
    certificateRepository,
  );

// ============================================
// DOWNLOAD CERTIFICATE
// ============================================

const downloadCertificateUseCase =
  new DownloadCertificateUseCase(
    certificateRepository,

    certificatePdfGenerator,
  );

// ============================================
// REVOKE CERTIFICATE
// ============================================

const revokeCertificateUseCase =
  new RevokeCertificateUseCase(
    certificateRepository,
  );

// ============================================
// GET ADMIN CERTIFICATES
// ============================================

const getAdminCertificatesUseCase =
  new GetAdminCertificatesUseCase(
    certificateRepository,
  );

// ============================================
// CERTIFICATE CONTROLLERS
// ============================================

export const certificateControllers = {
  getMine:
    new GetMyCertificatesController(
      getMyCertificatesUseCase,
    ),

  verify:
    new VerifyCertificateController(
      verifyCertificateUseCase,
    ),

  download:
    new DownloadCertificateController(
      downloadCertificateUseCase,
    ),

  revoke:
    new RevokeCertificateController(
      revokeCertificateUseCase,
    ),

  getAll:
    new GetAdminCertificatesController(
      getAdminCertificatesUseCase,
    ),
};