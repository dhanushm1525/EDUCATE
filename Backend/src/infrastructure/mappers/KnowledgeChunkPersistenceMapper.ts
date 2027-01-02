import { Types } from "mongoose";

import {
    KnowledgeChunk,
} from "../../domain/entities/KnowledgeChunk";

import {
    KnowledgeChunkDocument,
} from "../database/models/KnowledgeChunkModel";

export class KnowledgeChunkPersistenceMapper {

    // ============================================
    // DATABASE DOCUMENT TO DOMAIN ENTITY
    // ============================================

    static toDomain(
        document: KnowledgeChunkDocument,
    ): KnowledgeChunk {

        return {

            chunkId: document._id.toString(),

            courseId: document.courseId.toString(),

            chapterId: document.chapterId.toString(),

            lessonId: document.lessonId.toString(),

            sourceType: document.sourceType,

            sourceId: document.sourceId,

            content: document.content,

            chunkIndex: document.chunkIndex,

            embedding: [...document.embedding],

            embeddingModel: document.embeddingModel,

            indexVersion: document.indexVersion,

            pageNumber: document.pageNumber,

            startTimeSeconds: document.startTimeSeconds,

            endTimeSeconds: document.endTimeSeconds,

            createdAt: document.createdAt,

            updatedAt: document.updatedAt,
        };
    }

    // ============================================
    // DOMAIN ENTITY TO DATABASE DATA
    // ============================================

    static toPersistence(
        chunk: KnowledgeChunk,
    ) {

        return {

            courseId:
                new Types.ObjectId(chunk.courseId),

            chapterId:
                new Types.ObjectId(chunk.chapterId),

            lessonId:
                new Types.ObjectId(chunk.lessonId),

            sourceType: chunk.sourceType,

            sourceId: chunk.sourceId,

            content: chunk.content,

            chunkIndex: chunk.chunkIndex,

            embedding: [...chunk.embedding],

            embeddingModel: chunk.embeddingModel,

            indexVersion: chunk.indexVersion,

            pageNumber: chunk.pageNumber,

            startTimeSeconds: chunk.startTimeSeconds,

            endTimeSeconds: chunk.endTimeSeconds,
        };
    }
}