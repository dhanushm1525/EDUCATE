
import { AppError } from "../../shared/errors/AppError";
import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class WrittenAssignmentPolicy {
    static validateTitle(title: string): void {
        if (!title.trim()) {
            throw new AppError(
                "Written assignment title is required",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateMaxMarks(maxMarks: number): void {
        if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
            throw new AppError(
                "Maximum marks must be greater than zero",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validateDueDate(dueDate?: Date | null): void {
        if (dueDate === undefined || dueDate === null) {
            return;
        }

        if (!(dueDate instanceof Date) || Number.isNaN(dueDate.getTime())) {
            throw new AppError(
                "Invalid written assignment deadline",
                HttpStatusCode.BAD_REQUEST,
            );
        }

        if (dueDate.getTime() <= Date.now()) {
            throw new AppError(
                "Written assignment deadline must be in the future",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    static validate(
        title: string,
        maxMarks: number,
        dueDate?: Date | null,
    ): void {
        this.validateTitle(title);
        this.validateMaxMarks(maxMarks);
        this.validateDueDate(dueDate);
    }
}
