import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export function validateFinancePagination(
    page: number,
    limit: number,
): void {

    if (
        !Number.isSafeInteger(page) ||
        page < 1 ||

        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 50 ||

        !Number.isSafeInteger(
            (page - 1) * limit,
        )
    ) {
        throw new AppError(
            "Invalid pagination parameters",
            HttpStatusCode.BAD_REQUEST,
        );
    }
}