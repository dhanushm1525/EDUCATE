import {
    KnowledgeChunk,
} from "../../entities/KnowledgeChunk";

// ============================================
// VECTOR SEARCH INPUT
// ============================================

export interface KnowledgeChunkSearchInput {

    courseId: string;

    indexVersion: string;

    embeddingModel: string;

    queryEmbedding: number[];

    lessonId?: string;

    limit: number;
}

// ============================================
// VECTOR SEARCH RESULT
// ============================================

export interface KnowledgeChunkSearchResult
    extends Omit<KnowledgeChunk, "embedding"> {

    score: number;
}

// ============================================
// KNOWLEDGE CHUNK REPOSITORY
// ============================================

export interface IKnowledgeChunkRepository {

    insertMany(
        chunks: readonly KnowledgeChunk[],
    ): Promise<void>;

    searchSimilar(
        input: KnowledgeChunkSearchInput,
    ): Promise<KnowledgeChunkSearchResult[]>;

    deleteByCourseVersion(
        courseId: string,

        indexVersion: string,
    ): Promise<number>;
}