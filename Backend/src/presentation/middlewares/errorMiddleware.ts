import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

import { Request, Response, NextFunction } from "express";

import { ZodError } from "zod";

import { AppError } from "../../shared/errors/AppError";

import { errorResponse } from "../../shared/response/apiResponse";

import { ILogger } from "../../application/interfaces/services/ILogger";

// ============================================
// SAFE ERROR TOKEN
// ============================================

function getSafeErrorToken(
  value: unknown,
): string | undefined {
  if (
    typeof value === "string" &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(value)
  ) {
    return value;
  }

  return undefined;
}

// ============================================
// GLOBAL ERROR MIDDLEWARE
// ============================================

export const errorMiddleware = (logger: ILogger) => {
  return (
    error: unknown,

    req: Request,

    res: Response,

    next: NextFunction,
  ) => {
    // ============================================
    // HANDLE RESPONSE ALREADY SENT
    // ============================================

    if (res.headersSent) {
      return next(error);
    }

    // ============================================
    // HANDLE VALIDATION ERRORS
    // ============================================

    if (error instanceof ZodError) {
      return errorResponse(
        res,

        HttpStatusCode.BAD_REQUEST,

        "Validation failed",

        error.flatten(),
      );
    }

    // ============================================
    // HANDLE APPLICATION ERRORS
    // ============================================

    if (error instanceof AppError) {
      return errorResponse(
        res,

        error.statusCode,

        error.message,
      );
    }

    // ============================================
    // EXTRACT STRUCTURED ERROR DETAILS
    // ============================================

    const details =
      typeof error === "object" && error !== null
        ? (error as Record<string, unknown>)
        : null;

    const nestedError =
      details &&
        typeof details.error === "object" &&
        details.error !== null
        ? (details.error as Record<string, unknown>)
        : null;

    // ============================================
    // LOG UNEXPECTED SERVER ERRORS
    // ============================================

    logger.error("Unexpected server error", {
      method: req.method,

      path: req.path,

      errorMessage:
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "Non-Error object thrown",

      errorName:
        error instanceof Error
          ? error.name
          : undefined,

      errorCode:
        getSafeErrorToken(nestedError?.code) ??
        getSafeErrorToken(details?.code),

      gatewayStatusCode:
        typeof details?.statusCode === "number"
          ? details.statusCode
          : undefined,

      gatewayErrorSource:
        getSafeErrorToken(nestedError?.source),

      gatewayErrorStep:
        getSafeErrorToken(nestedError?.step),

      gatewayErrorReason:
        getSafeErrorToken(nestedError?.reason),

      stack:
        error instanceof Error
          ? error.stack
          : undefined,
    });

    // ============================================
    // RETURN SAFE CLIENT RESPONSE
    // ============================================

    return errorResponse(
      res,

      HttpStatusCode.INTERNAL_SERVER_ERROR,

      "Internal Server error",
    );
  };
};