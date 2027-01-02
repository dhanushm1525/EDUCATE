import { Types } from "mongoose";

import {
    KnowledgeChunk,
} from "../../domain/entities/KnowledgeChunk";

import {
    IKnowledgeChunkRepository,
    KnowledgeChunkSearchInput,
    KnowledgeChunkSearchResult,
} from "../../domain/repositories/aiRepositories/IKnowledgeChunkRepository";

import {
    KnowledgeChunkModel,
    KNOWLEDGE_VECTOR_DIMENSIONS,
} from "../database/models/KnowledgeChunkModel";

import {
    KnowledgeChunkPersistenceMapper,
} from "../mappers/KnowledgeChunkPersistenceMapper";

const KNOWLEDGE_VECTOR_SEARCH_INDEX =
    "knowledge_chunks_vector_index";

// ============================================
// MONGO KNOWLEDGE CHUNK REPOSITORY
// ============================================

export class MongoKnowledgeChunkRepository
    implements IKnowledgeChunkRepository {
    // ============================================
    // INSERT KNOWLEDGE CHUNKS
    // ============================================

    async insertMany(
        chunks: readonly KnowledgeChunk[],
    ): Promise<void> {

        if (chunks.length === 0) {
            return;
        }

        const documents = chunks.map((chunk) =>
            KnowledgeChunkPersistenceMapper.toPersistence(
                chunk,
            ),
        );

        await KnowledgeChunkModel.insertMany(
            documents,
            {
                ordered: true,
            },
        );
    }

    // ============================================
    // SEARCH SIMILAR KNOWLEDGE CHUNKS
    // ============================================

    async searchSimilar(
        input: KnowledgeChunkSearchInput,
    ): Promise<KnowledgeChunkSearchResult[]> {

        this.validateSearchInput(input);

        const filter = {

            courseId: {
                $eq: new Types.ObjectId(
                    input.courseId,
                ),
            },

            indexVersion: {
                $eq: input.indexVersion.trim(),
            },

            embeddingModel: {
                $eq: input.embeddingModel.trim(),
            },

            ...(input.lessonId !== undefined
                ? {
                    lessonId: {
                        $eq: new Types.ObjectId(
                            input.lessonId,
                        ),
                    },
                }
                : {}),
        };

        const numCandidates = Math.max(
            input.limit * 20,
            100,
        );

        const results =
            await KnowledgeChunkModel.aggregate<
                KnowledgeChunkSearchResult
            >([
                {
                    $vectorSearch: {

                        index:
                            KNOWLEDGE_VECTOR_SEARCH_INDEX,

                        path: "embedding",

                        queryVector:
                            input.queryEmbedding,

                        numCandidates,

                        limit: input.limit,

                        filter,
                    },
                },

                {
                    $match: filter,
                },

                {
                    $project: {

                        _id: 0,

                        chunkId: {
                            $toString: "$_id",
                        },

                        courseId: {
                            $toString: "$courseId",
                        },

                        chapterId: {
                            $toString: "$chapterId",
                        },

                        lessonId: {
                            $toString: "$lessonId",
                        },

                        sourceType: 1,

                        sourceId: 1,

                        content: 1,

                        chunkIndex: 1,

                        embeddingModel: 1,

                        indexVersion: 1,

                        pageNumber: 1,

                        startTimeSeconds: 1,

                        endTimeSeconds: 1,

                        createdAt: 1,

                        updatedAt: 1,

                        score: {
                            $meta: "vectorSearchScore",
                        },
                    },
                },
            ]).exec();

        return results;
    }

    // ============================================
    // DELETE SPECIFIC COURSE INDEX VERSION
    // ============================================

    async deleteByCourseVersion(
        courseId: string,

        indexVersion: string,
    ): Promise<number> {

        if (
            !Types.ObjectId.isValid(courseId) ||
            !indexVersion.trim()
        ) {
            throw new Error(
                "Invalid knowledge chunk deletion scope",
            );
        }

        const result =
            await KnowledgeChunkModel.deleteMany({
                courseId: new Types.ObjectId(courseId),

                indexVersion: indexVersion.trim(),
            }).exec();

        return result.deletedCount;
    }

    // ============================================
    // VALIDATE VECTOR SEARCH INPUT
    // ============================================

    private validateSearchInput(
        input: KnowledgeChunkSearchInput,
    ): void {

        if (
            !Types.ObjectId.isValid(input.courseId)
        ) {
            throw new Error("Invalid course ID");
        }

        if (
            input.lessonId !== undefined &&
            !Types.ObjectId.isValid(input.lessonId)
        ) {
            throw new Error("Invalid lesson ID");
        }

        if (
            !input.indexVersion.trim() ||
            !input.embeddingModel.trim()
        ) {
            throw new Error(
                "Invalid knowledge index information",
            );
        }

        if (
            !Number.isSafeInteger(input.limit) ||
            input.limit < 1 ||
            input.limit > 50
        ) {
            throw new Error(
                "Invalid vector search limit",
            );
        }

        if (
            !Array.isArray(input.queryEmbedding) ||
            input.queryEmbedding.length !==
            KNOWLEDGE_VECTOR_DIMENSIONS ||
            !input.queryEmbedding.every(Number.isFinite) ||
            !input.queryEmbedding.some(
                (value) => value !== 0,
            )
        ) {
            throw new Error(
                "Invalid query embedding",
            );
        }
    }
}