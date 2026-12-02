import { Types } from "mongoose";

import { WrittenAssignment } from "../../domain/entities/WrittenAssignment";
import { IWrittenAssignmentRepository } from "../../domain/repositories/courseRepositories/IWrittenAssignmentRepository";

import { BaseRepository } from "./BaseRepository";

import {
    WrittenAssignmentDocument,
    WrittenAssignmentModel,
} from "../database/models/WrittenAssignmentModel";

import { WrittenAssignmentPersistenceMapper } from "../mappers/WrittenAssignmentPersistenceMapper";

export class MongoWrittenAssignmentRepository
    extends BaseRepository<WrittenAssignmentDocument>
    implements IWrittenAssignmentRepository {
    constructor() {
        super(WrittenAssignmentModel);
    }

    async create(assignment: WrittenAssignment): Promise<WrittenAssignment> {
        const documentData = WrittenAssignmentPersistenceMapper.toPersistence(assignment);

        const document = await this.createDocument(documentData);

        return WrittenAssignmentPersistenceMapper.toDomain(document);
    }

    async findById(assignmentId: string): Promise<WrittenAssignment | null> {
        const document = await this.findByIdDocument(assignmentId);

        return document
            ? WrittenAssignmentPersistenceMapper.toDomain(document)
            : null;
    }

    async findByLessonId(lessonId: string): Promise<WrittenAssignment[]> {
        const documents = await this.findManyDocuments({
            lessonId: new Types.ObjectId(lessonId),
        });

        return documents
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map(WrittenAssignmentPersistenceMapper.toDomain);
    }

    async findByLessonIds(lessonIds: string[]): Promise<WrittenAssignment[]> {
        if (lessonIds.length === 0) {
            return [];
        }

        const lessonObjectIds = lessonIds.map(
            (lessonId) => new Types.ObjectId(lessonId),
        );

        const documents = await this.findManyDocuments({
            lessonId: {
                $in: lessonObjectIds,
            },
        });

        return documents
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map(WrittenAssignmentPersistenceMapper.toDomain);
    }

    async update(
        assignmentId: string,
        assignment: Partial<WrittenAssignment>,
    ): Promise<WrittenAssignment | null> {
        const updateData =
            WrittenAssignmentPersistenceMapper.toPersistenceUpdate(assignment);

        const document = await this.updateByIdDocument(assignmentId, updateData);

        return document
            ? WrittenAssignmentPersistenceMapper.toDomain(document)
            : null;
    }

    async delete(assignmentId: string): Promise<boolean> {
        return this.deleteByIdDocument(assignmentId);
    }
}