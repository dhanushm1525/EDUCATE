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
        const segments = key.split("/");

        if (segments.length !== 5) {
            return false;
        }

        const [folder, keyCourseId, keyAssignmentId, keyUserId, fileName] =
            segments;

        const uuidPdfPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;

        return (
            folder === "written-assignments" &&
            keyCourseId === courseId &&
            keyAssignmentId === writtenAssignmentId &&
            keyUserId === userId &&
            uuidPdfPattern.test(fileName)
        );
    }

}