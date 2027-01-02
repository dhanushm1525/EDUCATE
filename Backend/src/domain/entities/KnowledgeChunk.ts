import { KnowledgeSourceType } from "../../shared/enums/KnowledgeSourceType";

export interface KnowledgeChunk {
    chunkId?: string;

    // Course and lesson references.

    courseId: string;

    chapterId: string;

    lessonId: string;

    // Source information.

    sourceType: KnowledgeSourceType;

    sourceId: string;

    // Chunk information.

    content: string;

    chunkIndex: number;

    // Embedding information.

    embedding: number[];

    embeddingModel: string;

    // Index generation reference.

    indexVersion: string;

    // Optional source location.

    pageNumber?: number;

    startTimeSeconds?: number;

    endTimeSeconds?: number;

    // Timestamps.

    createdAt: Date;

    updatedAt: Date;
}