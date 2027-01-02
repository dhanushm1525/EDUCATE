import {
    Document,
    Schema,
    model,
    Types,
} from "mongoose";

import {
    KnowledgeSourceType,
} from "../../../shared/enums/KnowledgeSourceType";

export const KNOWLEDGE_VECTOR_DIMENSIONS = 768;

// ============================================
// KNOWLEDGE CHUNK DOCUMENT
// ============================================

export interface KnowledgeChunkDocument extends Document {

    _id: Types.ObjectId;

    courseId: Types.ObjectId;

    chapterId: Types.ObjectId;

    lessonId: Types.ObjectId;

    sourceType: KnowledgeSourceType;

    sourceId: string;

    content: string;

    chunkIndex: number;

    embedding: number[];

    embeddingModel: string;

    indexVersion: string;

    pageNumber?: number;

    startTimeSeconds?: number;

    endTimeSeconds?: number;

    createdAt: Date;

    updatedAt: Date;
}

// ============================================
// KNOWLEDGE CHUNK SCHEMA
// ============================================

const knowledgeChunkSchema =
    new Schema<KnowledgeChunkDocument>(
        {
            // COURSE REFERENCES

            courseId: {
                type: Schema.Types.ObjectId,
                ref: "Course",
                required: true,
            },

            chapterId: {
                type: Schema.Types.ObjectId,
                ref: "Chapter",
                required: true,
            },

            lessonId: {
                type: Schema.Types.ObjectId,
                ref: "Lesson",
                required: true,
            },

            // SOURCE INFORMATION

            sourceType: {
                type: String,
                enum: Object.values(KnowledgeSourceType),
                required: true,
            },

            sourceId: {
                type: String,
                required: true,
                trim: true,
            },

            // CHUNK INFORMATION

            content: {
                type: String,
                required: true,
                trim: true,
            },

            chunkIndex: {
                type: Number,
                required: true,
                min: 0,

                validate: {
                    validator: Number.isInteger,
                    message: "Chunk index must be an integer",
                },
            },

            // EMBEDDING INFORMATION

            embedding: {
                type: [Number],
                required: true,
                default: undefined,

                validate: {
                    validator: (values: number[]) =>
                        Array.isArray(values) &&
                        values.length ===
                        KNOWLEDGE_VECTOR_DIMENSIONS &&
                        values.every(Number.isFinite) &&
                        values.some((value) => value !== 0),

                    message:
                        "Embedding must contain 768 finite values and must not be a zero vector",
                },
            },

            embeddingModel: {
                type: String,
                required: true,
                trim: true,
            },

            // INDEX VERSION

            indexVersion: {
                type: String,
                required: true,
                trim: true,
            },

            // SOURCE LOCATION

            pageNumber: {
                type: Number,
                min: 1,

                validate: {
                    validator: Number.isInteger,
                    message: "Page number must be an integer",
                },
            },

            startTimeSeconds: {
                type: Number,
                min: 0,
            },

            endTimeSeconds: {
                type: Number,
                min: 0,
            },
        },

        {
            timestamps: true,

            collection: "knowledge_chunks",
        },
    );

// ============================================
// PREVENT DUPLICATE KNOWLEDGE CHUNKS
// ============================================

knowledgeChunkSchema.index(
    {
        courseId: 1,

        indexVersion: 1,

        lessonId: 1,

        sourceType: 1,

        sourceId: 1,

        chunkIndex: 1,
    },
    {
        unique: true,
    },
);

// ============================================
// EXPORT MODEL
// ============================================

export const KnowledgeChunkModel =
    model<KnowledgeChunkDocument>(
        "KnowledgeChunk",

        knowledgeChunkSchema,
    );