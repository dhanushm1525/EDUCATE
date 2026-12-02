
import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";
import { CreateWrittenAssignmentDTO } from "../dtos/writtenAssignment/CreateWrittenAssignmentDTO";

export class WrittenAssignmentCreationMapper {
  static toEntity(dto: CreateWrittenAssignmentDTO): WrittenAssignment {
    const now = new Date();

    return {
      lessonId: dto.lessonId,
      title: dto.title.trim(),
      description: dto.description?.trim() || undefined,
      maxMarks: dto.maxMarks,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      isRequired: dto.isRequired ?? true,
      createdAt: now,
      updatedAt: now,
    };
  }
}
