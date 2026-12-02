import { WrittenAssignment } from "../../../domain/entities/WrittenAssignment";

export interface IGetWrittenAssignmentsByLessonUseCase {
    execute(
        lessonId: string,
        teacherId: string,
    ): Promise<WrittenAssignment[]>;
}