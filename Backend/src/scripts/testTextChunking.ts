import assert from "node:assert/strict";

import {
    TextChunkingService,
} from "../application/services/ai/TextChunkingService";

function testTextChunking(): void {

    const chunkSize = 80;

    const chunkOverlap = 15;

    const chunkingService =
        new TextChunkingService(
            chunkSize,
            chunkOverlap,
        );

    const text = `
        JavaScript supports closures and lexical scoping.

        Functions can access variables from their surrounding scope.

        Closures are useful for maintaining private state and creating reusable functions.

        Promises are used to handle asynchronous operations in JavaScript.

        Async and await make asynchronous code easier to read and maintain.
    `;

    const chunks = chunkingService.split(text);

    assert.ok(
        chunks.length > 1,
        "Expected multiple chunks",
    );

    console.log("Total chunks:", chunks.length);

    chunks.forEach((chunk, index) => {

        const length = Array.from(chunk.content).length;

        assert.equal(chunk.chunkIndex, index);

        assert.ok(length <= chunkSize);

        assert.ok(chunk.content.trim().length > 0);

        console.log("\n================================");

        console.log("Chunk index:", chunk.chunkIndex);

        console.log("Character count:", length);

        console.log("Content:", chunk.content);
    });

    // Test empty content.

    assert.deepEqual(
        chunkingService.split("   "),
        [],
    );

    // Test text without whitespace.

    const longWordChunks =
        chunkingService.split("a".repeat(250));

    assert.ok(
        longWordChunks.every(
            (chunk) =>
                Array.from(chunk.content).length <= chunkSize,
        ),
    );

    console.log("\nAll chunking tests passed");
}

testTextChunking();