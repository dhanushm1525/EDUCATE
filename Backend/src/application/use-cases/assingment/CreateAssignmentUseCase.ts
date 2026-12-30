import { IAssignmentRepository } from "../../../domain/repositories/courseRepositories/IAssingmentRepository";

import { ILessonRepository } from "../../../domain/repositories/courseRepositories/ILessonRepository";

import { IChapterRepository } from "../../../domain/repositories/courseRepositories/IChapterRepository";

import { ICourseRepository } from "../../../domain/repositories/courseRepositories/ICourseRepository";

import { ICreateAssignmentUseCase } from "../../interfaces/assingment/ICreateAssignmentUseCase";

import { CreateAssignmentDTO } from "../../dtos/assingment/CreateAssignmentDTO";

import { Assignment } from "../../../domain/entities/Assingment";

import { AssignmentPolicy } from "../../../domain/policies/AssignmentPolicy";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// CREATE ASSIGNMENT USE CASE
// ============================================

export class CreateAssignmentUseCase
  implements ICreateAssignmentUseCase
{
  constructor(
    private readonly _assignmentRepository: IAssignmentRepository,

    private readonly _lessonRepository: ILessonRepository,

    private readonly _chapterRepository: IChapterRepository,

    private readonly _courseRepository: ICourseRepository,
  ) {}

  async execute(
    dto: CreateAssignmentDTO,

    teacherId: string,
  ): Promise<Assignment> {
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
        "You are not authorized to create an assignment for this course",

        HttpStatusCode.FORBIDDEN,
      );
    }

    // ============================================
    // PREVENT DUPLICATE ASSIGNMENT
    // ============================================

    const existingAssignment =
      await this._assignmentRepository.findByLessonId(
        dto.lessonId,
      );

    if (existingAssignment) {
      throw new AppError(
        "An assignment already exists for this lesson",

        HttpStatusCode.CONFLICT,
      );
    }

    // ============================================
    // VALIDATE ASSIGNMENT SETTINGS
    // ============================================

    const totalMarks =
      AssignmentPolicy.validate(
        dto.title,

        dto.questions,

        dto.passingMarks,

        dto.timeLimit,

        dto.attemptsAllowed,
      );

    const now = new Date();

    // ============================================
    // CREATE ASSIGNMENT ENTITY
    // ============================================

    const assignment: Assignment = {
      lessonId: dto.lessonId,

      title: dto.title.trim(),

      description: dto.description,

      questions: dto.questions,

      totalMarks,

      passingMarks: dto.passingMarks,

      timeLimit: dto.timeLimit,

      attemptsAllowed: dto.attemptsAllowed,

      isRequired: dto.isRequired ?? true,

      createdAt: now,

      updatedAt: now,
    };

    // ============================================
    // PERSIST ASSIGNMENT
    // ============================================

    return this._assignmentRepository.create(
      assignment,
    );
  }
}