import assert from "node:assert/strict";

import { randomUUID } from "node:crypto";

import { setTimeout } from "node:timers/promises";

import { Types } from "mongoose";

import {
    KnowledgeChunk,
} from "../domain/entities/KnowledgeChunk";

import {
    KnowledgeSourceType,
} from "../shared/enums/KnowledgeSourceType";

import {
    KnowledgeChunkSearchInput,
    KnowledgeChunkSearchResult,
} from "../domain/repositories/aiRepositories/IKnowledgeChunkRepository";

import {
    connectDatabase,
    disconnectDatabase,
} from "../infrastructure/database/connection";

import {
    getEmbeddingService,
} from "../infrastructure/DI/aiDependencies";

import {
    MongoKnowledgeChunkRepository,
} from "../infrastructure/repositories/MongoKnowledgeChunkRepository";

// ============================================
// REPOSITORY
// ============================================

const repository =
    new MongoKnowledgeChunkRepository();

// ============================================
// WAIT FOR VECTOR SEARCH INDEX
// ============================================

async function waitForResults(
    input: KnowledgeChunkSearchInput,

    expectedCount: number,
): Promise<KnowledgeChunkSearchResult[]> {

    for (let attempt = 0; attempt < 60; attempt++) {

        const results =
            await repository.searchSimilar(input);

        if (results.length === expectedCount) {
            return results;
        }

        await setTimeout(1000);
    }

    throw new Error(
        "Expected vectors did not become searchable within the timeout",
    );
}

// ============================================
// TEST VECTOR SEARCH
// ============================================

async function testVectorSearch(): Promise<void> {

    // Generate isolated test IDs.

    const courseId =
        new Types.ObjectId().toString();

    const otherCourseId =
        new Types.ObjectId().toString();

    const chapterId =
        new Types.ObjectId().toString();

    const lessonId =
        new Types.ObjectId().toString();

    const otherLessonId =
        new Types.ObjectId().toString();

    const indexVersion =
        `test-${randomUUID()}`;

    const previousVersion =
        `${indexVersion}-previous`;

    await connectDatabase();

    try {

        const embeddingService =
            await getEmbeddingService();

        // ============================================
        // SAMPLE CONTENT
        // ============================================

        const contents = [
            "A JavaScript closure allows a function to access variables from its surrounding lexical scope.",

            "MongoDB stores information using BSON documents inside collections.",
        ];

        const embeddings =
            await embeddingService.embedTexts(
                contents,
                "document",
            );

        const now = new Date();

        // ============================================
        // CREATE KNOWLEDGE CHUNKS
        // ============================================

        const chunks: KnowledgeChunk[] = [

            {
                courseId,

                chapterId,

                lessonId,

                sourceType:
                    KnowledgeSourceType.READING,

                sourceId: lessonId,

                content: contents[0],

                chunkIndex: 0,

                embedding: embeddings[0],

                embeddingModel:
                    embeddingService.modelKey,

                indexVersion,

                createdAt: now,

                updatedAt: now,
            },

            {
                courseId,

                chapterId,

                lessonId: otherLessonId,

                sourceType:
                    KnowledgeSourceType.READING,

                sourceId: otherLessonId,

                content: contents[1],

                chunkIndex: 0,

                embedding: embeddings[1],

                embeddingModel:
                    embeddingService.modelKey,

                indexVersion,

                createdAt: now,

                updatedAt: now,
            },
        ];

        // Add matching content in another course.

        chunks.push({
            ...chunks[0],

            courseId: otherCourseId,
        });

        // Add matching content in an older version.

        chunks.push({
            ...chunks[0],

            indexVersion: previousVersion,
        });

        // ============================================
        // STORE VECTORS
        // ============================================

        await repository.insertMany(chunks);

        console.log(
            "Inserted knowledge chunks:",
            chunks.length,
        );

        // ============================================
        // GENERATE QUESTION EMBEDDING
        // ============================================

        const question =
            "How do JavaScript closures access outer variables?";

        const queryEmbeddings =
            await embeddingService.embedTexts(
                [question],
                "query",
            );

        const searchInput: KnowledgeChunkSearchInput = {

            courseId,

            indexVersion,

            embeddingModel:
                embeddingService.modelKey,

            queryEmbedding:
                queryEmbeddings[0],

            limit: 10,
        };

        // ============================================
        // VERIFY ALL INDEXING SCOPES ARE SEARCHABLE
        // ============================================

        await waitForResults(
            {
                ...searchInput,

                courseId: otherCourseId,
            },

            1,
        );

        await waitForResults(
            {
                ...searchInput,

                indexVersion: previousVersion,
            },

            1,
        );

        // ============================================
        // COURSE-LEVEL VECTOR SEARCH
        // ============================================

        const results =
            await waitForResults(
                searchInput,
                2,
            );

        console.log("\nStudent question:", question);

        console.log(
            "\nTotal search results:",
            results.length,
        );

        results.forEach((result, index) => {

            assert.equal(
                result.courseId,
                courseId,
            );

            assert.equal(
                result.indexVersion,
                indexVersion,
            );

            assert.equal(
                result.embeddingModel,
                embeddingService.modelKey,
            );

            console.log(
                `\nResult ${index + 1}`,
            );

            console.log(
                "Content:",
                result.content,
            );

            console.log(
                "Similarity score:",
                result.score,
            );
        });

        console.log(
            "\nCourse isolation test passed",
        );

        console.log(
            "Index version filtering test passed",
        );

        // ============================================
        // LESSON-LEVEL VECTOR SEARCH
        // ============================================

        const lessonResults =
            await repository.searchSimilar({
                ...searchInput,

                lessonId,
            });

        assert.equal(
            lessonResults.length,
            1,
        );

        assert.equal(
            lessonResults[0].lessonId,
            lessonId,
        );

        console.log(
            "Lesson filtering test passed",
        );

        console.log(
            "\nAll vector search tests passed",
        );

    } finally {

        // ============================================
        // REMOVE ONLY THIS RUN'S TEST DATA
        // ============================================

        try {

            await repository.deleteByCourseVersion(
                courseId,
                indexVersion,
            );

            await repository.deleteByCourseVersion(
                otherCourseId,
                indexVersion,
            );

            await repository.deleteByCourseVersion(
                courseId,
                previousVersion,
            );

            console.log(
                "\nTest knowledge chunks removed",
            );

        } finally {

            await disconnectDatabase();
        }
    }
}

testVectorSearch().catch((error: unknown) => {

    console.error(
        "Vector search test failed:",
        error instanceof Error
            ? error.message
            : "Unknown error",
    );

    process.exitCode = 1;
});