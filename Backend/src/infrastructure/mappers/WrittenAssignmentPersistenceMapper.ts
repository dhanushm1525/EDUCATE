import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";

import { WrittenAssignmentDocument } from "../database/models/WrittenAssignmentModel";

export class WrittenAssignmentPersistenceMapper {
  static toPersistence(assignment: WrittenAssignment) {
    return {
      lessonId: assignment.lessonId,
      title: assignment.title,
      description: assignment.description,
      maxMarks: assignment.maxMarks,
      dueDate: assignment.dueDate ?? null,
      isRequired: assignment.isRequired,
    };
  }

  static toDomain(document: WrittenAssignmentDocument): WrittenAssignment {
    return {
      writtenAssignmentId: document._id.toString(),
      lessonId: document.lessonId.toString(),

      title: document.title,
      description: document.description,

      maxMarks: document.maxMarks,
      dueDate: document.dueDate ?? null,
      isRequired: document.isRequired,

      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  }

  static toPersistenceUpdate(assignment: Partial<WrittenAssignment>) {
    return {
      ...(assignment.lessonId !== undefined && {
        lessonId: assignment.lessonId,
      }),

      ...(assignment.title !== undefined && {
        title: assignment.title,
      }),

      ...(assignment.description !== undefined && {
        description: assignment.description,
      }),

      ...(assignment.maxMarks !== undefined && {
        maxMarks: assignment.maxMarks,
      }),

      ...(assignment.dueDate !== undefined && {
        dueDate: assignment.dueDate,
      }),

      ...(assignment.isRequired !== undefined && {
        isRequired: assignment.isRequired,
      }),
    };
  }
}
