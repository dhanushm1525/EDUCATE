import { WrittenAssignment } from "../../entities/WrittenAssignment";

export interface IWrittenAssignmentRepository {
    create(assignment: WrittenAssignment): Promise<WrittenAssignment>;

    findById(assignmentId: string): Promise<WrittenAssignment | null>;

    findByLessonId(lessonId: string): Promise<WrittenAssignment[]>;

    findByLessonIds(lessonIds: string[]): Promise<WrittenAssignment[]>;

    update(
        assignmentId: string,
        assignment: Partial<WrittenAssignment>
    ): Promise<WrittenAssignment | null>;

    delete(assignmentId: string): Promise<boolean>;
}