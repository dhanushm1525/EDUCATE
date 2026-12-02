import { randomUUID } from "crypto";

import { IWrittenAssignmentFileKeyPolicy } from "../../domain/policies/WrittenAssignmentFileKeyPolicy";

export class S3WrittenAssignmentFileKeyPolicy
    implements IWrittenAssignmentFileKeyPolicy {
    createKey(
        courseId: string,
        writtenAssignmentId: string,
        userId: string,
    ): string {
        return [
            "written-assignments",
            courseId,
            writtenAssignmentId,
            userId,
            `${randomUUID()}.pdf`,
        ].join("/");
    }

    isOwnedByStudent(
        key: string,
        courseId: string,
        writtenAssignmentId: string,
        userId: string,
    ): boolean {
        const expectedPrefix = [
            "written-assignments",
            courseId,
            writtenAssignmentId,
            userId,
            "",
        ].join("/");

        return (
            key.startsWith(expectedPrefix) &&
            key.toLowerCase().endsWith(".pdf")
        );
    }
}