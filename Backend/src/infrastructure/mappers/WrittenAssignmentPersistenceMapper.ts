import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";

import { WrittenAssignmentDocument } from "../database/models/WrittenAssignmentModel";

export class WrittenAssignmentPersistenceMapper {
  // ============================================
  // MAP DOMAIN ENTITY TO PERSISTENCE
  // ============================================

  static toPersistence(
    assignment: WrittenAssignment,
  ) {
    return {
      lessonId: assignment.lessonId,

      title: assignment.title,

      description: assignment.description,

      maxMarks: assignment.maxMarks,

      isRequired: assignment.isRequired,
    };
  }

  // ============================================
  // MAP DATABASE DOCUMENT TO DOMAIN ENTITY
  // ============================================

  static toDomain(
    document: WrittenAssignmentDocument,
  ): WrittenAssignment {
    return {
      writtenAssignmentId: document._id.toString(),

      lessonId: document.lessonId.toString(),

      title: document.title,

      description: document.description,

      maxMarks: document.maxMarks,

      isRequired: document.isRequired,

      createdAt: document.createdAt,

      updatedAt: document.updatedAt,
    };
  }

  // ============================================
  // MAP PARTIAL WRITTEN ASSIGNMENT UPDATE
  // ============================================

  static toPersistenceUpdate(
    assignment: Partial<WrittenAssignment>,
  ) {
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

      ...(assignment.isRequired !== undefined && {
        isRequired: assignment.isRequired,
      }),
    };
  }
}