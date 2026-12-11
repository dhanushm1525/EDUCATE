import { ClientSession } from "mongoose";

import { LiveSessionScheduleGuardModel } from "../database/models/LiveSessionScheduleGuardModel";

import { IMongoLiveSessionScheduleGuard } from "./IMongoLiveSessionScheduleGuard";

import { AppError } from "../../shared/errors/AppError";

import { HttpStatusCode } from "../../shared/enums/HttpStatusCode";

export class MongoLiveSessionScheduleGuard
    implements IMongoLiveSessionScheduleGuard {

    async ensureExists(
        teacherId: string,
    ): Promise<void> {
        this.validateTeacherId(teacherId);

        try {
            await LiveSessionScheduleGuardModel.updateOne(
                {
                    teacherId,
                },
                {
                    $setOnInsert: {
                        teacherId,
                        version: 0,
                    },
                },
                {
                    upsert: true,
                    runValidators: true,
                },
            );
        } catch (error: unknown) {
            if (!this.isDuplicateKeyError(error)) {
                throw error;
            }

            const existingGuard =
                await LiveSessionScheduleGuardModel.exists(
                    {
                        teacherId,
                    },
                );

            if (!existingGuard) {
                throw error;
            }
        }
    }

    async acquire(
        teacherId: string,
        session: ClientSession,
    ): Promise<void> {
        this.validateTeacherId(teacherId);

        if (!session.inTransaction()) {
            throw new AppError(
                "Schedule guard requires an active transaction",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }

        const result =
            await LiveSessionScheduleGuardModel.updateOne(
                {
                    teacherId,

                    version: {
                        $lt: Number.MAX_SAFE_INTEGER,
                    },
                },
                {
                    $inc: {
                        version: 1,
                    },
                },
                {
                    session,
                },
            );

        if (
            result.matchedCount !== 1 ||
            result.modifiedCount !== 1
        ) {
            throw new AppError(
                "Unable to acquire teacher scheduling guard",
                HttpStatusCode.INTERNAL_SERVER_ERROR,
            );
        }
    }

    private validateTeacherId(
        teacherId: string,
    ): void {
        if (
            typeof teacherId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(teacherId)
        ) {
            throw new AppError(
                "Invalid teacher ID",
                HttpStatusCode.BAD_REQUEST,
            );
        }
    }

    private isDuplicateKeyError(
        error: unknown,
    ): boolean {
        return (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        );
    }
}