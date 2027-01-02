import assert from "node:assert/strict";

import { randomUUID } from "node:crypto";

import { setTimeout } from "node:timers/promises";

import {
    connectDatabase,
    disconnectDatabase,
} from "../infrastructure/database/connection";

import {
    getIndexReadingLessonUseCase,
    getEmbeddingService,
} from "../infrastructure/DI/aiDependencies";

import {
    knowledgeChunkRepository,
} from "../infrastructure/DI/repositoryDependencies";

import {
    KnowledgeChunkModel,
} from "../infrastructure/database/models/KnowledgeChunkModel";

// ============================================
// TEST READING LESSON INDEXING
// ============================================

async function testReadingLessonIndex(): Promise<void> {

    const [
        courseId,
        lessonId,
        question,
    ] = process.argv.slice(2);

    if (
        !courseId ||
        !lessonId ||
        !question?.trim()
    ) {
        throw new Error(
            "Course ID, lesson ID and a test question are required",
        );
    }

    if (
        !/^[a-f\d]{24}$/i.test(courseId) ||
        !/^[a-f\d]{24}$/i.test(lessonId)
    ) {
        throw new Error(
            "Invalid course or lesson ID",
        );
    }

    const indexVersion =
        `test-reading-${randomUUID()}`;

    await connectDatabase();

    try {

        // ============================================
        // INDEX READING LESSON
        // ============================================

        const indexReadingLessonUseCase =
            await getIndexReadingLessonUseCase();

        const result =
            await indexReadingLessonUseCase.execute({

                courseId,

                lessonId,

                indexVersion,
            });

        console.log(
            "\nReading lesson indexed successfully",
        );

        console.log(
            "Course ID:",
            result.courseId,
        );

        console.log(
            "Lesson ID:",
            result.lessonId,
        );

        console.log(
            "Index version:",
            result.indexVersion,
        );

        console.log(
            "Generated chunks:",
            result.chunkCount,
        );

        // ============================================
        // VERIFY STORED KNOWLEDGE CHUNKS
        // ============================================

        const storedCount =
            await KnowledgeChunkModel.countDocuments({
                courseId,

                lessonId,

                indexVersion,
            });

        assert.equal(
            storedCount,
            result.chunkCount,
        );

        console.log(
            "\nStored knowledge chunks:",
            storedCount,
        );

        // ============================================
        // GENERATE QUESTION EMBEDDING
        // ============================================

        const embeddingService =
            await getEmbeddingService();

        const queryEmbeddings =
            await embeddingService.embedTexts(
                [question],
                "query",
            );

        const expectedCount =
            Math.min(result.chunkCount, 5);

        // ============================================
        // SEARCH INDEXED CONTENT
        // ============================================

        for (
            let attempt = 0;
            attempt < 60;
            attempt++
        ) {

            const results =
                await knowledgeChunkRepository.searchSimilar({

                    courseId,

                    lessonId,

                    indexVersion,

                    embeddingModel:
                        embeddingService.modelKey,

                    queryEmbedding:
                        queryEmbeddings[0],

                    limit: expectedCount,
                });

            if (results.length === expectedCount) {

                console.log(
                    "\nVector search results:",
                    results.length,
                );

                results.forEach((chunk, index) => {

                    assert.equal(
                        chunk.courseId,
                        result.courseId,
                    );

                    assert.equal(
                        chunk.lessonId,
                        result.lessonId,
                    );

                    assert.equal(
                        chunk.indexVersion,
                        indexVersion,
                    );

                    console.log(
                        `\nResult ${index + 1}`,
                    );

                    console.log(
                        "Chunk index:",
                        chunk.chunkIndex,
                    );

                    console.log(
                        "Similarity score:",
                        chunk.score,
                    );
                });

                console.log(
                    "\nAll reading lesson indexing tests passed",
                );

                return;
            }

            await setTimeout(1000);
        }

        throw new Error(
            "Reading lesson vectors did not become searchable within the timeout",
        );

    } finally {

        // ============================================
        // REMOVE ONLY TEMPORARY TEST KNOWLEDGE
        // ============================================

        try {

            const deletedCount =
                await knowledgeChunkRepository.deleteByCourseVersion(
                    courseId,
                    indexVersion,
                );

            console.log(
                "\nTemporary knowledge chunks removed:",
                deletedCount,
            );

        } finally {

            await disconnectDatabase();
        }
    }
}

testReadingLessonIndex().catch((error: unknown) => {

    console.error(
        "Reading lesson indexing test failed:",
        error instanceof Error
            ? error.message
            : "Unknown error",
    );

    process.exitCode = 1;
});