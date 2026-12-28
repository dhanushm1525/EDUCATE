import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

// ============================================
// CERTIFICATE DOCUMENT
// ============================================

export interface CertificateDocument extends Document {
    verificationId: string;

    userId: Types.ObjectId;

    courseId: Types.ObjectId;

    learnerName: string;

    courseTitle: string;

    issuedAt: Date;

    revokedAt?: Date;

    revokedBy?: Types.ObjectId;

    revocationReason?: string;

    createdAt: Date;

    updatedAt: Date;
}

// ============================================
// CERTIFICATE SCHEMA
// ============================================

const certificateSchema = new Schema<CertificateDocument>(
    {
        verificationId: {
            type: String,

            required: true,

            unique: true,

            immutable: true,

            trim: true,

            lowercase: true,

            match:
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        },

        // ============================================
        // CERTIFICATE REFERENCES
        // ============================================

        userId: {
            type: Schema.Types.ObjectId,

            ref: "User",

            required: true,

            immutable: true,
        },

        courseId: {
            type: Schema.Types.ObjectId,

            ref: "Course",

            required: true,

            immutable: true,
        },

        // ============================================
        // CERTIFICATE SNAPSHOT
        // ============================================

        learnerName: {
            type: String,

            required: true,

            trim: true,

            immutable: true,
        },

        courseTitle: {
            type: String,

            required: true,

            trim: true,

            immutable: true,
        },

        // ============================================
        // ISSUANCE INFORMATION
        // ============================================

        issuedAt: {
            type: Date,

            required: true,

            default: Date.now,

            immutable: true,
        },

        // ============================================
        // REVOCATION INFORMATION
        // ============================================

        revokedAt: {
            type: Date,
        },

        revokedBy: {
            type: Schema.Types.ObjectId,

            ref: "User",
        },

        revocationReason: {
            type: String,

            trim: true,

            maxlength: 500,
        },
    },
    {
        timestamps: true,
    },
);

// ============================================
// VALIDATE REVOCATION CONSISTENCY
// ============================================

certificateSchema.pre("validate", function () {
    const hasRevocationInformation =
        this.revokedAt !== undefined ||
        this.revokedBy !== undefined ||
        this.revocationReason !== undefined;

    if (
        hasRevocationInformation &&
        (
            !this.revokedAt ||
            !this.revokedBy ||
            !this.revocationReason?.trim()
        )
    ) {
        this.invalidate(
            "revocationReason",

            "Certificate revocation requires an administrator, timestamp and reason",
        );
    }
});

// ============================================
// PREVENT DUPLICATE CERTIFICATES
// ============================================

certificateSchema.index(
    {
        userId: 1,

        courseId: 1,
    },
    {
        unique: true,
    },
);

// ============================================
// EXPORT CERTIFICATE MODEL
// ============================================

export const CertificateModel =
    model<CertificateDocument>(
        "Certificate",

        certificateSchema,
    );