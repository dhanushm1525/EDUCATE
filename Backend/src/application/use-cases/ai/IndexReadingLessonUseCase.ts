import {
    IIndexReadingLessonUseCase,
    IndexReadingLessonInput,
    IndexReadingLessonResult,
} from "../../interfaces/ai/IIndexReadingLessonUseCase";

import {
    ICourseRepository,
} from "../../../domain/repositories/courseRepositories/ICourseRepository";

import {
    IChapterRepository,
} from "../../../domain/repositories/courseRepositories/IChapterRepository";

import {
    ILessonRepository,
} from "../../../domain/repositories/courseRepositories/ILessonRepository";

import {
    IKnowledgeChunkRepository,
} from "../../../domain/repositories/aiRepositories/IKnowledgeChunkRepository";

import {
    IEmbeddingService,
} from "../../interfaces/services/IEmbeddingService";

import {
    TextChunkingService,
} from "../../services/ai/TextChunkingService";

import {
    KnowledgeChunk,
} from "../../../domain/entities/KnowledgeChunk";

import {
    KnowledgeSourceType,
} from "../../../shared/enums/KnowledgeSourceType";

import {
    LessonType,
} from "../../../shared/enums/LessonType";

// ============================================
// INDEX READING LESSON USE CASE
// ============================================

export class IndexReadingLessonUseCase
    implements IIndexReadingLessonUseCase {
    constructor(

        private readonly _courseRepository:
            ICourseRepository,

        private readonly _chapterRepository:
            IChapterRepository,

        private readonly _lessonRepository:
            ILessonRepository,

        private readonly _knowledgeChunkRepository:
            IKnowledgeChunkRepository,

        private readonly _embeddingService:
            IEmbeddingService,

        private readonly _textChunkingService:
            TextChunkingService,
    ) { }

    async execute(
        input: IndexReadingLessonInput,
    ): Promise<IndexReadingLessonResult> {

        const indexVersion =
            input.indexVersion.trim();

        if (!indexVersion) {
            throw new Error(
                "Index version is required",
            );
        }

        // ============================================
        // VERIFY PUBLISHED COURSE
        // ============================================

        const course =
            await this._courseRepository.findPublishedById(
                input.courseId,
            );

        if (!course?.courseId) {
            throw new Error(
                "Published course not found",
            );
        }

        // ============================================
        // FIND LESSON
        // ============================================

        const lesson =
            await this._lessonRepository.findById(
                input.lessonId,
            );

        if (!lesson?.lessonId) {
            throw new Error(
                "Lesson not found",
            );
        }

        // ============================================
        // VERIFY COURSE AND LESSON RELATIONSHIP
        // ============================================

        const chapter =
            await this._chapterRepository.findById(
                lesson.chapterId,
            );

        if (
            !chapter?.chapterId ||
            chapter.courseId !== course.courseId
        ) {
            throw new Error(
                "Lesson does not belong to the selected course",
            );
        }

        // ============================================
        // VALIDATE LESSON TYPE
        // ============================================

        if (lesson.type !== LessonType.READING) {
            throw new Error(
                "Only reading lessons can be indexed using this use case",
            );
        }

        const content =
            lesson.content?.trim();

        if (!content) {
            throw new Error(
                "Reading lesson has no content",
            );
        }

        // ============================================
        // SPLIT LESSON CONTENT
        // ============================================

        const textChunks =
            this._textChunkingService.split(
                content,
            );

        if (textChunks.length === 0) {
            throw new Error(
                "No indexable lesson content found",
            );
        }

        // ============================================
        // GENERATE EMBEDDINGS
        // ============================================

        const embeddings =
            await this._embeddingService.embedTexts(

                textChunks.map(
                    (chunk) => chunk.content,
                ),

                "document",
            );

        if (
            embeddings.length !== textChunks.length
        ) {
            throw new Error(
                "Embedding count does not match chunk count",
            );
        }

        // ============================================
        // BUILD KNOWLEDGE CHUNKS
        // ============================================

        const now = new Date();

        const knowledgeChunks: KnowledgeChunk[] =
            textChunks.map((chunk, index) => ({

                courseId: course.courseId!,

                chapterId: chapter.chapterId!,

                lessonId: lesson.lessonId!,

                sourceType:
                    KnowledgeSourceType.READING,

                sourceId: lesson.lessonId!,

                content: chunk.content,

                chunkIndex: chunk.chunkIndex,

                embedding: embeddings[index],

                embeddingModel:
                    this._embeddingService.modelKey,

                indexVersion,

                createdAt: now,

                updatedAt: now,
            }));

        // ============================================
        // STORE KNOWLEDGE CHUNKS
        // ============================================

        await this._knowledgeChunkRepository.insertMany(
            knowledgeChunks,
        );

        // ============================================
        // RETURN INDEXING RESULT
        // ============================================

        return {

            courseId: course.courseId,

            lessonId: lesson.lessonId,

            indexVersion,

            chunkCount: knowledgeChunks.length,
        };
    }
}