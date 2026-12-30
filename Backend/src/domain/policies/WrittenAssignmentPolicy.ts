import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class WrittenAssignmentPolicy {
  // ============================================
  // VALIDATE TITLE
  // ============================================

  static validateTitle(title: string): void {
    if (!title.trim()) {
      throw new AppError(
        "Written assignment title is required",

        HttpStatusCode.BAD_REQUEST,
      );
    }
  }

  // ============================================
  // VALIDATE MAXIMUM MARKS
  // ============================================

  static validateMaxMarks(
    maxMarks: number,
  ): void {
    if (
      !Number.isFinite(maxMarks) ||
      maxMarks <= 0
    ) {
      throw new AppError(
        "Maximum marks must be greater than zero",

        HttpStatusCode.BAD_REQUEST,
      );
    }
  }

  // ============================================
  // VALIDATE WRITTEN ASSIGNMENT
  // ============================================

  static validate(
    title: string,

    maxMarks: number,
  ): void {
    this.validateTitle(title);

    this.validateMaxMarks(maxMarks);
  }
}