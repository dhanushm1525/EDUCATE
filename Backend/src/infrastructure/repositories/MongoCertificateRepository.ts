import { Certificate } from "../../domain/entities/Certificate";

import {
  ICertificateRepository,
  CertificateListQuery,
  CertificateListResult,
} from "../../domain/repositories/certificateRepositories/ICertificateRepository";

import {
  CertificateDocument,
  CertificateModel,
} from "../database/models/CertificateModel";

// ============================================
// MONGO CERTIFICATE REPOSITORY
// ============================================

export class MongoCertificateRepository
  implements ICertificateRepository {
  // ============================================
  // CREATE CERTIFICATE
  // ============================================

  async createIfAbsent(
    certificate: Certificate,
  ): Promise<Certificate> {
    try {
      const document =
        await CertificateModel.create({
          verificationId:
            certificate.verificationId,

          userId: certificate.userId,

          courseId: certificate.courseId,

          learnerName:
            certificate.learnerName,

          courseTitle:
            certificate.courseTitle,

          issuedAt: certificate.issuedAt,
        });

      return this.toDomain(document);
    } catch (error: unknown) {
      // ============================================
      // HANDLE DUPLICATE CERTIFICATE ISSUANCE
      // ============================================

      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        const existingCertificate =
          await this.findByUserAndCourse(
            certificate.userId,

            certificate.courseId,
          );

        if (existingCertificate) {
          return existingCertificate;
        }
      }

      throw error;
    }
  }

  // ============================================
  // FIND CERTIFICATE BY USER AND COURSE
  // ============================================

  async findByUserAndCourse(
    userId: string,

    courseId: string,
  ): Promise<Certificate | null> {
    const document =
      await CertificateModel.findOne({
        userId,

        courseId,
      }).exec();

    return document
      ? this.toDomain(document)
      : null;
  }

  // ============================================
  // FIND LEARNER CERTIFICATES
  // ============================================

  async findByUserId(
    userId: string,
  ): Promise<Certificate[]> {
    const documents =
      await CertificateModel.find({
        userId,
      })
        .sort({
          issuedAt: -1,
        })
        .exec();

    return documents.map((document) =>
      this.toDomain(document),
    );
  }

  // ============================================
  // FIND CERTIFICATE BY VERIFICATION ID
  // ============================================

  async findByVerificationId(
    verificationId: string,
  ): Promise<Certificate | null> {
    const document =
      await CertificateModel.findOne({
        verificationId:
          verificationId.toLowerCase(),
      }).exec();

    return document
      ? this.toDomain(document)
      : null;
  }

  // ============================================
  // ADMIN: FIND ALL CERTIFICATES
  // ============================================

  async findAll(
    query: CertificateListQuery,
  ): Promise<CertificateListResult> {
    const { page, limit, search, status } =
      query;

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 50
    ) {
      throw new Error(
        "Invalid certificate pagination",
      );
    }

    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(skip)) {
      throw new Error(
        "Invalid certificate page",
      );
    }

    // ============================================
    // PREPARE SEARCH
    // ============================================

    const normalizedSearch =
      search?.trim() ?? "";

    // Escape regular expression characters so
    // search input is treated as literal text.

    const escapedSearch =
      normalizedSearch.replace(
        /[.*+?^${}()|[\]\\]/g,

        "\\$&",
      );

    // ============================================
    // BUILD STATUS AND SEARCH FILTERS
    // ============================================

    const filter = {
      ...(status === "valid"
        ? {
          revokedAt: {
            $exists: false,
          },
        }
        : {}),

      ...(status === "revoked"
        ? {
          revokedAt: {
            $exists: true,
          },
        }
        : {}),

      ...(normalizedSearch
        ? {
          $or: [
            {
              learnerName: {
                $regex: escapedSearch,

                $options: "i",
              },
            },

            {
              courseTitle: {
                $regex: escapedSearch,

                $options: "i",
              },
            },

            {
              verificationId: {
                $regex: escapedSearch,

                $options: "i",
              },
            },
          ],
        }
        : {}),
    };

    // ============================================
    // EXECUTE PAGINATED DATABASE QUERY
    // ============================================

    const [documents, total] =
      await Promise.all([
        CertificateModel.find(filter)
          .sort({
            issuedAt: -1,

            _id: -1,
          })
          .skip(skip)
          .limit(limit)
          .exec(),

        CertificateModel.countDocuments(
          filter,
        ).exec(),
      ]);

    // ============================================
    // RETURN DOMAIN RESULT
    // ============================================

    return {
      certificates: documents.map(
        (document) =>
          this.toDomain(document),
      ),

      total,
    };
  }

  // ============================================
  // REVOKE CERTIFICATE
  // ============================================

  async revoke(
    verificationId: string,

    revokedBy: string,

    revocationReason: string,

    revokedAt: Date,
  ): Promise<Certificate | null> {
    const reason =
      revocationReason.trim();

    if (
      !/^[a-f\d]{24}$/i.test(revokedBy) ||
      !reason ||
      reason.length > 500 ||
      !(revokedAt instanceof Date) ||
      !Number.isFinite(revokedAt.getTime())
    ) {
      throw new Error(
        "Invalid certificate revocation details",
      );
    }

    const document =
      await CertificateModel.findOneAndUpdate(
        {
          verificationId:
            verificationId.toLowerCase(),

          revokedAt: {
            $exists: false,
          },
        },

        {
          $set: {
            revokedAt,

            revokedBy,

            revocationReason: reason,
          },
        },

        {
          returnDocument: "after",

          runValidators: true,
        },
      ).exec();

    return document
      ? this.toDomain(document)
      : null;
  }

  // ============================================
  // MAP DATABASE DOCUMENT TO DOMAIN ENTITY
  // ============================================

  private toDomain(
    document: CertificateDocument,
  ): Certificate {
    return {
      certificateId:
        document._id.toString(),

      verificationId:
        document.verificationId,

      userId:
        document.userId.toString(),

      courseId:
        document.courseId.toString(),

      learnerName:
        document.learnerName,

      courseTitle:
        document.courseTitle,

      issuedAt:
        document.issuedAt,

      revokedAt:
        document.revokedAt,

      revokedBy:
        document.revokedBy?.toString(),

      revocationReason:
        document.revocationReason,

      createdAt:
        document.createdAt,

      updatedAt:
        document.updatedAt,
    };
  }
}