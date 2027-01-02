export interface TextChunk {
    chunkIndex: number;

    content: string;
}

export class TextChunkingService {

    constructor(
        private readonly _chunkSize: number = 1800,

        private readonly _chunkOverlap: number = 250,
    ) {

        if (
            !Number.isInteger(this._chunkSize) ||
            this._chunkSize <= 0
        ) {
            throw new Error(
                "Chunk size must be a positive integer",
            );
        }

        if (
            !Number.isInteger(this._chunkOverlap) ||
            this._chunkOverlap < 0 ||
            this._chunkOverlap > Math.floor(this._chunkSize / 2)
        ) {
            throw new Error(
                "Invalid chunk overlap",
            );
        }
    }

    // ============================================
    // SPLIT TEXT INTO CHUNKS
    // ============================================

    split(text: string): TextChunk[] {

        const normalizedText = text
            .replace(/\r\n?/g, "\n")
            .trim();

        if (!normalizedText) {
            return [];
        }

        const characters = Array.from(normalizedText);

        const chunks: TextChunk[] = [];

        let start = 0;

        while (start < characters.length) {

            const maximumEnd = Math.min(
                start + this._chunkSize,
                characters.length,
            );

            const end = this.findChunkEnd(
                characters,
                start,
                maximumEnd,
            );

            const content = characters
                .slice(start, end)
                .join("")
                .trim();

            if (content) {

                chunks.push({
                    chunkIndex: chunks.length,

                    content,
                });
            }

            if (end === characters.length) {
                break;
            }

            start = this.findNextStart(
                characters,
                start,
                end,
            );
        }

        return chunks;
    }

    // ============================================
    // FIND SUITABLE CHUNK BOUNDARY
    // ============================================

    private findChunkEnd(
        characters: string[],
        start: number,
        maximumEnd: number,
    ): number {

        if (maximumEnd === characters.length) {
            return maximumEnd;
        }

        if (/\s/u.test(characters[maximumEnd])) {
            return maximumEnd;
        }

        const minimumEnd =
            start + Math.ceil(this._chunkSize * 0.65);

        for (
            let index = maximumEnd - 1;
            index >= minimumEnd;
            index--
        ) {

            if (/\s/u.test(characters[index])) {
                return index + 1;
            }
        }

        return maximumEnd;
    }

    // ============================================
    // FIND NEXT CHUNK START
    // ============================================

    private findNextStart(
        characters: string[],
        previousStart: number,
        previousEnd: number,
    ): number {

        const desiredStart = Math.max(
            previousStart + 1,

            previousEnd - this._chunkOverlap,
        );

        let nextStart = desiredStart;

        while (
            nextStart < previousEnd &&
            !/\s/u.test(characters[nextStart - 1])
        ) {
            nextStart++;
        }

        return nextStart < previousEnd
            ? nextStart
            : desiredStart;
    }
}