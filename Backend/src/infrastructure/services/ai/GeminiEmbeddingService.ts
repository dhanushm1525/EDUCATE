import type { GoogleGenAI } from "@google/genai" with {
    "resolution-mode": "import"
};

import {
    EmbeddingPurpose,
    IEmbeddingService,
} from "../../../application/interfaces/services/IEmbeddingService";

export class GeminiEmbeddingService
    implements IEmbeddingService {
    private static readonly MODEL =
        "gemini-embedding-2";

    private static readonly BATCH_SIZE = 16;

    readonly dimensions = 768;

    readonly modelKey =
        `google:${GeminiEmbeddingService.MODEL}:${this.dimensions}:retrieval-v1`;

    constructor(
        private readonly _client: GoogleGenAI,
    ) { }

    // ============================================
    // GENERATE EMBEDDINGS
    // ============================================

    async embedTexts(
        texts: readonly string[],
        purpose: EmbeddingPurpose,
    ): Promise<number[][]> {

        if (texts.length === 0) {
            return [];
        }

        if (texts.some((text) => !text.trim())) {
            throw new Error(
                "Embedding input cannot be empty",
            );
        }

        const embeddings: number[][] = [];

        for (
            let offset = 0;
            offset < texts.length;
            offset += GeminiEmbeddingService.BATCH_SIZE
        ) {
            const batch = texts.slice(
                offset,
                offset + GeminiEmbeddingService.BATCH_SIZE,
            );

            const contents = batch.map((text) => ({
                parts: [
                    {
                        text: this.formatText(
                            text,
                            purpose,
                        ),
                    },
                ],
            }));

            const response =
                await this._client.models.embedContent({
                    model: GeminiEmbeddingService.MODEL,

                    contents,

                    config: {
                        outputDimensionality: this.dimensions,
                    },
                });

            const results = response.embeddings ?? [];

            if (results.length !== batch.length) {
                throw new Error(
                    "Unexpected embedding response count",
                );
            }

            for (const result of results) {

                const vector = result.values;

                if (
                    !vector ||
                    vector.length !== this.dimensions ||
                    !vector.every(Number.isFinite)
                ) {
                    throw new Error(
                        "Invalid embedding vector",
                    );
                }

                embeddings.push(vector);
            }
        }

        return embeddings;
    }

    // ============================================
    // FORMAT EMBEDDING INPUT
    // ============================================

    private formatText(
        text: string,
        purpose: EmbeddingPurpose,
    ): string {

        const content = text.trim();

        if (purpose === "query") {
            return `task: question answering | query: ${content}`;
        }

        return `title: none | text: ${content}`;
    }
}