export type EmbeddingPurpose = "document" | "query";

export interface IEmbeddingService {
    readonly modelKey: string;

    readonly dimensions: number;

    embedTexts(
        texts: readonly string[],
        purpose: EmbeddingPurpose,
    ): Promise<number[][]>;
}