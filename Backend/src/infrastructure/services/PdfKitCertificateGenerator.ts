import PDFDocument from "pdfkit";
import QRCode from "qrcode";

import { Certificate } from "../../domain/entities/Certificate";

import { ICertificatePdfGenerator } from "../../application/interfaces/services/ICertificatePdfGenerator";

// ============================================
// VERIFICATION URL CONFIGURATION
// ============================================

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

const NON_LATIN_REGEX = /[^\u0020-\u007E\u00A0-\u00FF]/;

// ============================================
// CERTIFICATE COLOR PALETTE
// ============================================

const COLORS = {
  navy: "#172B47",

  gold: "#B69B57",

  darkGold: "#917139",

  lightGold: "#E5CF96",

  muted: "#64748B",

  background: "#FCFAF4",

  white: "#FFFFFF",
} as const;

type CertificateDocument = InstanceType<typeof PDFDocument>;

// ============================================
// PDF CERTIFICATE GENERATOR
// ============================================

export class PdfKitCertificateGenerator implements ICertificatePdfGenerator {
  private readonly _verificationBaseUrl: URL;

  constructor(
    verificationBaseUrl: string,

    private readonly _customFontPath?: string,
  ) {
    const url = new URL(verificationBaseUrl);

    // ============================================
    // VALIDATE VERIFICATION URL
    // ============================================

    if (
      !ALLOWED_PROTOCOLS.has(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new Error("Invalid certificate verification base URL");
    }

    // Allow HTTP only for local development.

    if (url.protocol !== "https:" && !LOCAL_HOSTS.has(url.hostname)) {
      throw new Error("Certificate verification requires HTTPS");
    }

    if (!url.pathname.endsWith("/")) {
      url.pathname += "/";
    }

    this._verificationBaseUrl = url;
  }

  // ============================================
  // GENERATE CERTIFICATE PDF
  // ============================================

  async generate(certificate: Certificate): Promise<Buffer> {
    // ============================================
    // PREVENT REVOKED CERTIFICATE DOWNLOAD
    // ============================================

    if (certificate.revokedAt) {
      throw new Error("Cannot generate a revoked certificate");
    }

    // ============================================
    // PREPARE VERIFICATION URL
    // ============================================

    const verificationUrl = new URL(
      encodeURIComponent(certificate.verificationId),

      this._verificationBaseUrl,
    ).toString();

    // ============================================
    // GENERATE VERIFICATION QR CODE
    // ============================================

    const qrCode = await QRCode.toDataURL(
      verificationUrl,

      {
        errorCorrectionLevel: "M",

        margin: 4,

        width: 400,

        type: "image/png",

        color: {
          dark: COLORS.navy,

          light: COLORS.white,
        },
      },
    );

    // ============================================
    // PREPARE CERTIFICATE DETAILS
    // ============================================

    const learnerName = certificate.learnerName.replace(/\s+/g, " ").trim();

    const courseTitle = certificate.courseTitle.replace(/\s+/g, " ").trim();

    if (!learnerName || !courseTitle) {
      throw new Error("Invalid certificate learner or course details");
    }

    // ============================================
    // VALIDATE FONT COMPATIBILITY
    // ============================================

    if (!this._customFontPath && NON_LATIN_REGEX.test(`${learnerName} ${courseTitle}`)) {
      throw new Error("A compatible Unicode certificate font is required");
    }

    // ============================================
    // FORMAT ISSUED DATE
    // ============================================

    const issuedDate = certificate.issuedAt.toLocaleDateString(
      "en-GB",

      {
        day: "numeric",

        month: "long",

        year: "numeric",

        timeZone: "UTC",
      },
    );

    // ============================================
    // GENERATE PDF IN MEMORY
    // ============================================

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: "A4",

        layout: "landscape",

        margin: 0,

        info: {
          Title: "EDUCATE Certificate of Completion",

          Author: "EDUCATE",

          Subject: courseTitle,
        },
      });

      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      doc.once("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.once("error", reject);

      try {
        const { width, height } = doc.page;

        const centerX = width / 2;

        // ============================================
        // DRAW CERTIFICATE BACKGROUND
        // ============================================

        this.drawBackground(
          doc,

          width,

          height,
        );

        // ============================================
        // EDUCATE BRANDING
        // ============================================

        doc
          .font("Helvetica-Bold")
          .fontSize(24)
          .fillColor(COLORS.navy)
          .text("EDUCATE", 80, 58, {
            width: width - 160,

            align: "center",

            characterSpacing: 6,
          });

        // Gold separator below platform name.

        doc
          .moveTo(centerX - 55, 98)
          .lineTo(centerX + 55, 98)
          .lineWidth(1.5)
          .strokeColor(COLORS.gold)
          .stroke();

        // ============================================
        // CERTIFICATE HEADING
        // ============================================

        doc
          .font("Times-Roman")
          .fontSize(43)
          .fillColor(COLORS.navy)
          .text("CERTIFICATE", 80, 111, {
            width: width - 160,

            align: "center",

            characterSpacing: 3,
          });

        doc
          .font("Helvetica-Bold")
          .fontSize(14)
          .fillColor(COLORS.darkGold)
          .text("OF COMPLETION", 80, 161, {
            width: width - 160,

            align: "center",

            characterSpacing: 5,
          });

        // ============================================
        // RECIPIENT INTRODUCTION
        // ============================================

        doc
          .font("Helvetica")
          .fontSize(13)
          .fillColor(COLORS.muted)
          .text(
            "This certificate is proudly presented to",

            80,

            205,

            {
              width: width - 160,

              align: "center",
            },
          );

        // ============================================
        // LEARNER NAME
        // ============================================

        this.drawFittedText(
          doc,

          learnerName,

          this._customFontPath ?? "Times-BoldItalic",

          44,

          85,

          229,

          width - 170,

          68,

          COLORS.navy,
        );

        // Gold separator below learner name.

        doc
          .moveTo(centerX - 180, 302)
          .lineTo(centerX + 180, 302)
          .lineWidth(0.8)
          .strokeColor(COLORS.gold)
          .stroke();

        // ============================================
        // COURSE INTRODUCTION
        // ============================================

        doc
          .font("Helvetica")
          .fontSize(13)
          .fillColor(COLORS.muted)
          .text(
            "for successfully completing the course",

            85,

            318,

            {
              width: width - 170,

              align: "center",
            },
          );

        // ============================================
        // COURSE TITLE
        // ============================================

        this.drawFittedText(
          doc,

          courseTitle,

          this._customFontPath ?? "Helvetica-Bold",

          26,

          85,

          343,

          width - 170,

          65,

          COLORS.navy,
        );

        // ============================================
        // DATE ISSUED
        // ============================================

        this.drawIssuedDate(
          doc,

          issuedDate,
        );

        // ============================================
        // CERTIFICATE SEAL
        // ============================================

        this.drawCertificateSeal(
          doc,

          centerX,

          460,
        );

        // ============================================
        // VERIFICATION QR CODE
        // ============================================

        this.drawVerificationQrCode(
          doc,

          qrCode,

          verificationUrl,

          width,
        );

        // ============================================
        // CERTIFICATE ID
        // ============================================

        this.drawFittedText(
          doc,

          `Certificate ID: ${certificate.verificationId}`,

          "Helvetica",

          11,

          90,

          height - 58,

          width - 180,

          18,

          COLORS.muted,

          verificationUrl,
        );

        // ============================================
        // FINALIZE DOCUMENT
        // ============================================

        doc.end();
      } catch (error: unknown) {
        doc.destroy();

        reject(error);
      }
    });
  }

  // ============================================
  // DRAW BACKGROUND AND DECORATIVE BORDERS
  // ============================================

  private drawBackground(
    doc: CertificateDocument,

    width: number,

    height: number,
  ): void {
    // Certificate background.

    doc.rect(0, 0, width, height).fill(COLORS.background);

    // ============================================
    // TOP LEFT NAVY ACCENT
    // ============================================

    doc.moveTo(0, 0).lineTo(200, 0).lineTo(0, 200).closePath().fill(COLORS.navy);

    // Gold accent strip.

    doc.moveTo(200, 0).lineTo(213, 0).lineTo(0, 213).lineTo(0, 200).closePath().fill(COLORS.gold);

    // ============================================
    // BOTTOM RIGHT NAVY ACCENT
    // ============================================

    doc
      .moveTo(width, height)
      .lineTo(width - 200, height)
      .lineTo(width, height - 200)
      .closePath()
      .fill(COLORS.navy);

    // Gold accent strip.

    doc
      .moveTo(width - 200, height)
      .lineTo(width - 213, height)
      .lineTo(width, height - 213)
      .lineTo(width, height - 200)
      .closePath()
      .fill(COLORS.gold);

    // ============================================
    // OUTER GOLD BORDER
    // ============================================

    doc
      .lineWidth(2)
      .strokeColor(COLORS.gold)
      .rect(
        22,

        22,

        width - 44,

        height - 44,
      )
      .stroke();

    // ============================================
    // INNER GOLD BORDER
    // ============================================

    doc
      .lineWidth(0.7)
      .strokeColor(COLORS.gold)
      .rect(
        30,

        30,

        width - 60,

        height - 60,
      )
      .stroke();
  }

  // ============================================
  // DRAW ISSUED DATE
  // ============================================

  private drawIssuedDate(
    doc: CertificateDocument,

    issuedDate: string,
  ): void {
    doc.font("Helvetica-Bold").fontSize(14).fillColor(COLORS.navy).text(issuedDate, 85, 447, {
      width: 226,

      align: "center",
    });

    doc.moveTo(119, 476).lineTo(277, 476).lineWidth(0.8).strokeColor(COLORS.gold).stroke();

    doc.font("Helvetica").fontSize(10).fillColor(COLORS.muted).text("DATE ISSUED", 85, 486, {
      width: 226,

      align: "center",

      characterSpacing: 1.5,
    });
  }

  // ============================================
  // DRAW CERTIFICATE SEAL
  // ============================================

  private drawCertificateSeal(
    doc: CertificateDocument,

    centerX: number,

    centerY: number,
  ): void {
    // ============================================
    // LEFT RIBBON
    // ============================================

    doc
      .moveTo(centerX - 24, centerY + 20)
      .lineTo(centerX - 37, centerY + 62)
      .lineTo(centerX - 16, centerY + 53)
      .lineTo(centerX - 3, centerY + 67)
      .lineTo(centerX + 8, centerY + 20)
      .closePath()
      .fill(COLORS.darkGold);

    // ============================================
    // RIGHT RIBBON
    // ============================================

    doc
      .moveTo(centerX + 24, centerY + 20)
      .lineTo(centerX + 37, centerY + 62)
      .lineTo(centerX + 16, centerY + 53)
      .lineTo(centerX + 3, centerY + 67)
      .lineTo(centerX - 8, centerY + 20)
      .closePath()
      .fill(COLORS.darkGold);

    // ============================================
    // OUTER SEAL
    // ============================================

    doc.circle(centerX, centerY, 39).fill(COLORS.gold);

    // ============================================
    // INNER SEAL
    // ============================================

    doc
      .circle(centerX, centerY, 32)
      .fillColor(COLORS.lightGold)
      .strokeColor(COLORS.darkGold)
      .lineWidth(1)
      .fillAndStroke();

    // ============================================
    // INNER DECORATIVE RING
    // ============================================

    doc.circle(centerX, centerY, 26).lineWidth(0.8).strokeColor(COLORS.darkGold).stroke();

    // ============================================
    // COMPLETION CHECK MARK
    // ============================================

    doc.save();

    doc
      .moveTo(centerX - 14, centerY)
      .lineTo(centerX - 4, centerY + 10)
      .lineTo(centerX + 16, centerY - 12)
      .lineWidth(4)
      .lineCap("round")
      .lineJoin("round")
      .strokeColor(COLORS.darkGold)
      .stroke();

    doc.restore();
  }

  // ============================================
  // DRAW VERIFICATION QR CODE
  // ============================================

  private drawVerificationQrCode(
    doc: CertificateDocument,

    qrCode: string,

    verificationUrl: string,

    pageWidth: number,
  ): void {
    const qrSize = 88;

    const qrX = pageWidth - 200;

    const qrY = 415;

    // ============================================
    // QR CODE FRAME
    // ============================================

    doc
      .rect(
        qrX - 3,

        qrY - 3,

        qrSize + 6,

        qrSize + 6,
      )
      .fillColor(COLORS.white)
      .strokeColor(COLORS.gold)
      .lineWidth(0.8)
      .fillAndStroke();

    // ============================================
    // QR CODE IMAGE
    // ============================================

    doc.image(
      qrCode,

      qrX,

      qrY,

      {
        width: qrSize,

        height: qrSize,

        link: verificationUrl,
      },
    );

    // ============================================
    // VERIFICATION LABEL
    // ============================================

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(COLORS.muted)
      .text(
        "Scan to verify",

        qrX - 20,

        qrY + qrSize + 10,

        {
          width: qrSize + 40,

          align: "center",

          link: verificationUrl,
        },
      );
  }

  // ============================================
  // FIT TEXT WITHIN CERTIFICATE LAYOUT
  // ============================================

  private drawFittedText(
    doc: CertificateDocument,

    text: string,

    font: string,

    initialFontSize: number,

    x: number,

    y: number,

    width: number,

    height: number,

    color: string,

    link?: string,
  ): void {
    doc.font(font);

    let fontSize = initialFontSize;

    const minimumFontSize = Math.min(
      initialFontSize,

      12,
    );

    doc.fontSize(fontSize);

    const options = {
      width,

      align: "center" as const,

      lineGap: 2,
    };

    // ============================================
    // REDUCE FONT SIZE IF NECESSARY
    // ============================================

    while (doc.heightOfString(text, options) > height && fontSize > minimumFontSize) {
      fontSize -= 1;

      doc.fontSize(fontSize);
    }

    // ============================================
    // VALIDATE FINAL TEXT HEIGHT
    // ============================================

    const textHeight = doc.heightOfString(text, options);

    if (textHeight > height) {
      throw new Error("Certificate text exceeds the supported layout");
    }

    // ============================================
    // DRAW CENTERED TEXT
    // ============================================

    doc.fillColor(color).text(
      text,

      x,

      y + (height - textHeight) / 2,

      {
        ...options,

        ...(link ? { link } : {}),
      },
    );
  }
}
