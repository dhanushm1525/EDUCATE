import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { Certificate } from "../../domain/entities/Certificate";
import { ICertificatePdfGenerator } from "../../application/interfaces/services/ICertificatePdfGenerator";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const NON_LATIN_REGEX = /[^\u0020-\u007E\u00A0-\u00FF]/;

const COLORS = {
  navy: "#172B47",
  gold: "#B69B57",
  muted: "#64748B",
  background: "#FAF7EE",
  qrLight: "#FFFFFF",
} as const;

export class PdfKitCertificateGenerator implements ICertificatePdfGenerator {
  private readonly _verificationBaseUrl: URL;

  constructor(
    verificationBaseUrl: string,
    private readonly _customFontPath?: string,
  ) {
    const url = new URL(verificationBaseUrl);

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
    if (certificate.revokedAt) {
      throw new Error("Cannot generate a revoked certificate");
    }

    // ============================================
    // PREPARE VERIFICATION URL & QR CODE
    // ============================================

    const verificationUrl = new URL(
      encodeURIComponent(certificate.verificationId),
      this._verificationBaseUrl,
    ).toString();

    const qrCode = await QRCode.toDataURL(verificationUrl, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 300,
      type: "image/png",
      color: {
        dark: COLORS.navy,
        light: COLORS.qrLight,
      },
    });

    // ============================================
    // PREPARE CERTIFICATE TEXT
    // ============================================

    const learnerName = certificate.learnerName.replace(/\s+/g, " ").trim();
    const courseTitle = certificate.courseTitle.replace(/\s+/g, " ").trim();

    if (
      !this._customFontPath &&
      NON_LATIN_REGEX.test(`${learnerName} ${courseTitle}`)
    ) {
      throw new Error("A compatible Unicode certificate font is required");
    }

    const issuedDate = certificate.issuedAt.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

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
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.once("end", () => resolve(Buffer.concat(chunks)));
      doc.once("error", reject);

      try {
        const { width, height } = doc.page;
        const centerX = width / 2;

        // Background & borders
        doc.rect(0, 0, width, height).fill(COLORS.background);
        doc
          .lineWidth(3)
          .strokeColor(COLORS.gold)
          .rect(22, 22, width - 44, height - 44)
          .stroke();
        doc
          .lineWidth(1)
          .strokeColor(COLORS.gold)
          .rect(32, 32, width - 64, height - 64)
          .stroke();

        // Platform brand
        doc
          .font("Helvetica-Bold")
          .fontSize(23)
          .fillColor(COLORS.navy)
          .text("EDUCATE", 60, 60, {
            width: width - 120,
            align: "center",
            characterSpacing: 4,
          });

        doc
          .moveTo(centerX - 100, 101)
          .lineTo(centerX + 100, 101)
          .lineWidth(1.5)
          .strokeColor(COLORS.gold)
          .stroke();

        // Certificate heading
        doc
          .font("Times-Bold")
          .fontSize(30)
          .fillColor(COLORS.navy)
          .text("CERTIFICATE OF COMPLETION", 55, 120, {
            width: width - 110,
            align: "center",
          });

        // Recipient
        doc
          .font("Helvetica")
          .fontSize(13)
          .fillColor(COLORS.muted)
          .text("This is to certify that", 60, 179, {
            width: width - 120,
            align: "center",
          });

        this.drawFittedText(
          doc,
          learnerName,
          this._customFontPath ?? "Times-BoldItalic",
          38,
          60,
          207,
          width - 120,
          75,
          COLORS.gold,
        );

        // Course details
        doc
          .font("Helvetica")
          .fontSize(13)
          .fillColor(COLORS.muted)
          .text("has successfully completed the course", 60, 295, {
            width: width - 120,
            align: "center",
          });

        this.drawFittedText(
          doc,
          courseTitle,
          this._customFontPath ?? "Helvetica-Bold",
          25,
          60,
          324,
          width - 120,
          72,
          COLORS.navy,
        );

        // Date issued
        doc
          .font("Helvetica-Bold")
          .fontSize(14)
          .fillColor(COLORS.navy)
          .text(issuedDate, 70, 458, { width: 240, align: "center" });

        doc
          .moveTo(95, 482)
          .lineTo(285, 482)
          .lineWidth(1)
          .strokeColor(COLORS.gold)
          .stroke();

        doc
          .font("Helvetica")
          .fontSize(11)
          .fillColor(COLORS.muted)
          .text("Date issued", 70, 490, { width: 240, align: "center" });

        // Platform seal
        doc
          .circle(centerX, 465, 36)
          .lineWidth(2)
          .strokeColor(COLORS.gold)
          .stroke();
        doc
          .circle(centerX, 465, 30)
          .lineWidth(1)
          .strokeColor(COLORS.gold)
          .stroke();

        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor(COLORS.navy)
          .text("EDUCATE", centerX - 35, 460, { width: 70, align: "center" });

        // Verification QR code
        const qrX = width - 175;
        doc.image(qrCode, qrX, 407, {
          width: 100,
          height: 100,
          link: verificationUrl,
        });

        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(COLORS.muted)
          .text("Scan to verify", qrX - 15, 514, {
            width: 130,
            align: "center",
            link: verificationUrl,
          });

        // Verification ID footer
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(COLORS.muted)
          .text(
            `Certificate ID: ${certificate.verificationId}`,
            50,
            height - 54,
            {
              width: width - 100,
              align: "center",
              link: verificationUrl,
            },
          );

        doc.end();
      } catch (error: unknown) {
        doc.destroy();
        reject(error);
      }
    });
  }

  // ============================================
  // FIT TEXT WITHIN CERTIFICATE LAYOUT
  // ============================================

  private drawFittedText(
    doc: InstanceType<typeof PDFDocument>,
    text: string,
    font: string,
    initialFontSize: number,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
  ): void {
    doc.font(font);

    let fontSize = initialFontSize;
    doc.fontSize(fontSize);

    const options = {
      width,
      align: "center" as const,
      lineGap: 2,
    };

    while (doc.heightOfString(text, options) > height && fontSize > 12) {
      fontSize -= 1;
      doc.fontSize(fontSize);
    }

    const textHeight = doc.heightOfString(text, options);
    if (textHeight > height) {
      throw new Error("Certificate text exceeds the supported layout");
    }

    doc
      .fillColor(color)
      .text(text, x, y + (height - textHeight) / 2, options);
  }
}