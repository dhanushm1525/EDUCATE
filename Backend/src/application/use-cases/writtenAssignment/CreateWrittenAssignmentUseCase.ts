import { WrittenAssignment } from "../../../domain/entities/WrittenAssignment";

import { IWrittenAssignmentRepository } from "../../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";

import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";

import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { ICourseStatusPolicy } from "../../../domain/policies/CourseStatusPolicy";

import { WrittenAssignmentPolicy } from "../../../domain/policies/WrittenAssignmentPolicy";

import { CreateWrittenAssignmentDTO } from "../../dtos/writtenAssignment/CreateWrittenAssignmentDTO";

import { ICreateWrittenAssignmentUseCase } from "../../interfaces/writtenAssignment/ICreateWrittenAssignmentUseCase";

import { WrittenAssignmentCreationMapper } from "../../mappers/WrittenAssignmentCreationMapper";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// CREATE WRITTEN ASSIGNMENT USE CASE
// ============================================

export class CreateWrittenAssignmentUseCase
  implements ICreateWrittenAssignmentUseCase
{
  constructor(
    private readonly _writtenAssignmentRepository: IWrittenAssignmentRepository,

    private readonly _lessonRepository: ILessonRepository,

    private readonly _chapterRepository: IChapterRepository,

    private readonly _courseRepository: ICourseRepository,

    private readonly _courseStatusPolicy: ICourseStatusPolicy,
  ) {}

  async execute(
    dto: CreateWrittenAssignmentDTO,

    teacherId: string,
  ): Promise<WrittenAssignment> {
    // ============================================
    // FIND LESSON
    // ============================================

    const lesson =
      await this._lessonRepository.findById(
        dto.lessonId,
      );

    if (!lesson) {
      throw new AppError(
        "Lesson not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // FIND CHAPTER
    // ============================================

    const chapter =
      await this._chapterRepository.findById(
        lesson.chapterId,
      );

    if (!chapter) {
      throw new AppError(
        "Chapter not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // FIND COURSE
    // ============================================

    const course =
      await this._courseRepository.findById(
        chapter.courseId,
      );

    if (!course) {
      throw new AppError(
        "Course not found",

        HttpStatusCode.NOT_FOUND,
      );
    }

    // ============================================
    // VERIFY TEACHER OWNERSHIP
    // ============================================

    if (course.teacherId !== teacherId) {
      throw new AppError(
        "You are not authorized to create a written assignment for this course",

        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // VERIFY COURSE EDITABILITY
    // ============================================

    if (
      !this._courseStatusPolicy.canEdit(
        course.status,
      )
    ) {
      throw new AppError(
        "Written assignments can only be created while the course is editable",

        HttpStatusCode.BAD_REQUEST,
      );
    }

    // ============================================
    // CREATE WRITTEN ASSIGNMENT ENTITY
    // ============================================

    const writtenAssignment =
      WrittenAssignmentCreationMapper.toEntity(dto);

    // ============================================
    // VALIDATE WRITTEN ASSIGNMENT
    // ============================================

    WrittenAssignmentPolicy.validate(
      writtenAssignment.title,

      writtenAssignment.maxMarks,
    );

    // ============================================
    // PERSIST WRITTEN ASSIGNMENT
    // ============================================

    return this._writtenAssignmentRepository.create(
      writtenAssignment,
    );
  }
}