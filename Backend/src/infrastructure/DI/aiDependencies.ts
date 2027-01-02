import type { GoogleGenAI } from "@google/genai" with {
    "resolution-mode": "import"
};

import { env } from "../config/env";

import {
    IEmbeddingService,
} from "../../application/interfaces/services/IEmbeddingService";

import {
    GeminiEmbeddingService,
} from "../services/ai/GeminiEmbeddingService";


import {
    IndexReadingLessonUseCase,
} from "../../application/use-cases/ai/IndexReadingLessonUseCase";

import {
    IIndexReadingLessonUseCase,
} from "../../application/interfaces/ai/IIndexReadingLessonUseCase";

import {
    TextChunkingService,
} from "../../application/services/ai/TextChunkingService";

import {
    courseRepository,
    chapterRepository,
    lessonRepository,
    knowledgeChunkRepository,
} from "./repositoryDependencies";



let geminiClient: GoogleGenAI | undefined;

let embeddingService: IEmbeddingService | undefined;

// ============================================
// GEMINI CLIENT
// ============================================

export async function getGeminiClient(): Promise<GoogleGenAI> {

    if (geminiClient) {
        return geminiClient;
    }

    const apiKey = env.geminiApiKey;

    if (!apiKey) {
        throw new Error(
            "GEMINI_API_KEY is not configured",
        );
    }

    const { GoogleGenAI: GeminiClient } =
        await import("@google/genai");

    geminiClient ??= new GeminiClient({
        apiKey,
    });

    return geminiClient;
}

// ============================================
// EMBEDDING SERVICE
// ============================================

export async function getEmbeddingService(): Promise<IEmbeddingService> {

    if (!embeddingService) {

        const client = await getGeminiClient();

        embeddingService ??=
            new GeminiEmbeddingService(client);
    }

    return embeddingService;
}


// ============================================
// TEXT CHUNKING SERVICE
// ============================================

const textChunkingService =
    new TextChunkingService();

// ============================================
// INDEX READING LESSON USE CASE
// ============================================

export async function getIndexReadingLessonUseCase():
    Promise<IIndexReadingLessonUseCase> {

    const embeddingService =
        await getEmbeddingService();

    return new IndexReadingLessonUseCase(

        courseRepository,

        chapterRepository,

        lessonRepository,

        knowledgeChunkRepository,

        embeddingService,

        textChunkingService,
    );
}