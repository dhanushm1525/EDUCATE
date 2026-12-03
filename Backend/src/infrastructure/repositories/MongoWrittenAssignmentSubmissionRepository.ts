
import { Types } from "mongoose";

import {
    WrittenAssignmentSubmission,
    WrittenAssignmentSubmissionStatus,
} from "../../domain/entities/WrittenAssignmentSubmission";

import { IWrittenAssignmentSubmissionRepository } from "../../domain/repositories/courseRepositories/IWrittenAssignmentSubmissionRepository";

import { BaseRepository } from "./BaseRepository";

import {
    WrittenAssignmentSubmissionDocument,
    WrittenAssignmentSubmissionModel,
} from "../database/models/WrittenAssignmentSubmissionModel";

import { WrittenAssignmentSubmissionPersistenceMapper } from "../mappers/WrittenAssignmentSubmissionPersistenceMapper";

export class MongoWrittenAssignmentSubmissionRepository
    extends BaseRepository<WrittenAssignmentSubmissionDocument>
    implements IWrittenAssignmentSubmissionRepository {
    constructor() {
        super(WrittenAssignmentSubmissionModel);
    }

    async create(
        submission: WrittenAssignmentSubmission,
    ): Promise<WrittenAssignmentSubmission> {
        const documentData =
            WrittenAssignmentSubmissionPersistenceMapper.toPersistence(submission);

        const document = await this.createDocument(documentData);

        return WrittenAssignmentSubmissionPersistenceMapper.toDomain(document);
    }

    async findById(
        submissionId: string,
    ): Promise<WrittenAssignmentSubmission | null> {
        const document = await this.findByIdDocument(submissionId);

        if (!document) {
            return null;
        }

        return WrittenAssignmentSubmissionPersistenceMapper.toDomain(document);
    }

    async findByAssignmentAndUser(
        writtenAssignmentId: string,
        userId: string,
    ): Promise<WrittenAssignmentSubmission | null> {
        const document = await this.findOneDocument({
            writtenAssignmentId: new Types.ObjectId(writtenAssignmentId),
            userId: new Types.ObjectId(userId),
        });

        if (!document) {
            return null;
        }

        return WrittenAssignmentSubmissionPersistenceMapper.toDomain(document);
    }

    async findByAssignmentId(
        writtenAssignmentId: string,
    ): Promise<WrittenAssignmentSubmission[]> {
        const documents = await this.findManyDocuments({
            writtenAssignmentId: new Types.ObjectId(writtenAssignmentId),
        });

        return documents.map(
            WrittenAssignmentSubmissionPersistenceMapper.toDomain,
        );
    }

    async findByUserId(
        userId: string,
    ): Promise<WrittenAssignmentSubmission[]> {
        const documents = await this.findManyDocuments({
            userId: new Types.ObjectId(userId),
        });

        return documents.map(
            WrittenAssignmentSubmissionPersistenceMapper.toDomain,
        );
    }

    async update(
        submissionId: string,
        submission: Partial<WrittenAssignmentSubmission>,
    ): Promise<WrittenAssignmentSubmission | null> {
        const documentData =
            WrittenAssignmentSubmissionPersistenceMapper.toPersistenceUpdate(
                submission,
            );

        const document = await this.updateByIdDocument(
            submissionId,
            documentData,
        );

        if (!document) {
            return null;
        }

        return WrittenAssignmentSubmissionPersistenceMapper.toDomain(document);
    }

    async resubmit(
        submissionId: string,
        fileKey: string,
        submittedAt: Date,
    ): Promise<WrittenAssignmentSubmission | null> {
        const result = await WrittenAssignmentSubmissionModel.updateOne(
            {
                _id: new Types.ObjectId(submissionId),
                status: {
                    $ne: WrittenAssignmentSubmissionStatus.APPROVED,
                },
            },
            {
                $set: {
                    fileKey,
                    submittedAt,
                    status: WrittenAssignmentSubmissionStatus.SUBMITTED,
                },
                $unset: {
                    marksAwarded: "",
                    teacherFeedback: "",
                    reviewedAt: "",
                    gradedBy: "",
                },
            },
            {
                runValidators: true,
            },
        ).exec();

        if (result.matchedCount === 0) {
            return null;
        }

        return this.findById(submissionId);
    }

    async delete(submissionId: string): Promise<boolean> {
        return this.deleteByIdDocument(submissionId);
    }


    async review(
        submissionId: string,
        expectedFileKey: string,
        review: {
            marksAwarded: number;
            teacherFeedback: string;
            status: WrittenAssignmentSubmissionStatus;
            reviewedAt: Date;
            gradedBy: string;
        },
    ): Promise<WrittenAssignmentSubmission | null> {
        const result = await WrittenAssignmentSubmissionModel.updateOne(
            {
                _id: new Types.ObjectId(submissionId),
                fileKey: expectedFileKey,
                status: {
                    $in: [
                        WrittenAssignmentSubmissionStatus.SUBMITTED,
                        WrittenAssignmentSubmissionStatus.NEEDS_REVISION,
                    ],
                },
            },
            {
                $set: {
                    marksAwarded: review.marksAwarded,
                    teacherFeedback: review.teacherFeedback,
                    status: review.status,
                    reviewedAt: review.reviewedAt,
                    gradedBy: new Types.ObjectId(review.gradedBy),
                },
            },
            {
                runValidators: true,
            },
        ).exec();

        if (result.matchedCount === 0) {
            return null;
        }

        return this.findById(submissionId);
    }

}
