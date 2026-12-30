import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";

import { CreateWrittenAssignmentDTO } from "../dtos/writtenAssignment/CreateWrittenAssignmentDTO";

export class WrittenAssignmentCreationMapper {
  // ============================================
  // MAP WRITTEN ASSIGNMENT CREATION
  // ============================================

  static toEntity(
    dto: CreateWrittenAssignmentDTO,
  ): WrittenAssignment {
    const now = new Date();

    return {
      lessonId: dto.lessonId,

      title: dto.title.trim(),

      description:
        dto.description?.trim() || undefined,

      maxMarks: dto.maxMarks,

      isRequired: dto.isRequired ?? true,

      createdAt: now,

      updatedAt: now,
    };
  }
}