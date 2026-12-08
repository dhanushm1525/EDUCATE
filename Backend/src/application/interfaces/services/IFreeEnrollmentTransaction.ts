import { Enrollment } from "../../../domain/entities/Enrollment";

export interface CompleteFreeEnrollmentInput {
    userId: string;
    courseId: string;
}

export interface IFreeEnrollmentTransaction {
    execute(
        input: CompleteFreeEnrollmentInput,
    ): Promise<Enrollment>;
}