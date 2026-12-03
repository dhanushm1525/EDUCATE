
export interface IWrittenAssignmentFileKeyPolicy {
    createKey(
        courseId: string,
        writtenAssignmentId: string,
        userId: string,
    ): string;

    isOwnedByStudent(
        key: string,
        courseId: string,
        writtenAssignmentId: string,
        userId: string,
    ): boolean;
}
