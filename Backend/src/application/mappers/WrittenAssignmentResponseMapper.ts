
import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";
import { WrittenAssignmentResponseDTO } from "../dtos/writtenAssignment/WrittenAssignmentResponseDTO";

export class WrittenAssignmentResponseMapper {
  static toDTO(
    assignment: WrittenAssignment,
  ): WrittenAssignmentResponseDTO {
    if (!assignment.writtenAssignmentId) {
      throw new Error("Written assignment ID is missing");
    }

    return {
      writtenAssignmentId: assignment.writtenAssignmentId,
      lessonId: assignment.lessonId,
      title: assignment.title,
      description: assignment.description,
      maxMarks: assignment.maxMarks,
      dueDate: assignment.dueDate,
      isRequired: assignment.isRequired,
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
    };
  }
}
