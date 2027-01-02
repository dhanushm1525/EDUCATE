import {
    getEmbeddingService,
} from "../infrastructure/DI/aiDependencies";

async function testEmbedding(): Promise<void> {

    const embeddingService =
    await getEmbeddingService();

    const documents = [
        "JavaScript closures allow functions to access variables from their outer scope.",

        "MongoDB is a NoSQL document-oriented database.",
    ];

    const question =
        "How do closures work in JavaScript?";

    // Generate document embeddings.

    const documentEmbeddings =
        await embeddingService.embedTexts(
            documents,
            "document",
        );

    // Generate question embedding.

    const queryEmbeddings =
        await embeddingService.embedTexts(
            [question],
            "query",
        );

    console.log(
        "Model:",
        embeddingService.modelKey,
    );

    console.log(
        "Document embeddings:",
        documentEmbeddings.length,
    );

    console.log(
        "Query embeddings:",
        queryEmbeddings.length,
    );

    console.log(
        "Document vector dimensions:",
        documentEmbeddings[0].length,
    );

    console.log(
        "Query vector dimensions:",
        queryEmbeddings[0].length,
    );

    console.log(
        "First 5 vector values:",
        queryEmbeddings[0].slice(0, 5),
    );

    console.log(
        "Embedding generation successful",
    );
}

testEmbedding().catch((error: unknown) => {

    console.error(
        "Embedding test failed:",
        error instanceof Error
            ? error.message
            : "Unknown error",
    );

    process.exitCode = 1;
});