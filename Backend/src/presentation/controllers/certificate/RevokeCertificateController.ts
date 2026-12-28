import {
  Request,
  Response,
  NextFunction,
} from "express";

import { IRevokeCertificateUseCase } from "../../../application/interfaces/certificate/IRevokeCertificateUseCase";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

export class RevokeCertificateController {
  constructor(
    private readonly _useCase:
      IRevokeCertificateUseCase,
  ) {}

  async handle(
    req: Request,

    res: Response,

    next: NextFunction,
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(
          "Unauthorized",
          HttpStatusCode.UNAUTHORIZED,
        );
      }

      const { verificationId } = req.params;

      const reason: unknown =
        req.body?.reason;

      if (
        typeof verificationId !== "string" ||
        typeof reason !== "string"
      ) {
        throw new AppError(
          "Invalid certificate revocation request",
          HttpStatusCode.BAD_REQUEST,
        );
      }

      const result =
        await this._useCase.execute({
          verificationId,

          adminId:
            req.user.userId,

          reason,
        });

      res.status(HttpStatusCode.OK).json({
        success: true,

        message:
          result.alreadyRevoked
            ? "Certificate is already revoked"
            : "Certificate revoked successfully",

        data:
          result,
      });
    } catch (error) {
      next(error);
    }
  }
}