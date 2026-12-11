import { AttendanceInterval } from "../../domain/entities/AttendanceInterval";

import { IAttendanceIntervalRepository } from "../../domain/repositories/liveSessionRepositories/IAttendanceIntervalRepository";

import { AttendanceIntervalModel } from "../database/models/AttendanceIntervalModel";

import { AttendanceIntervalPersistenceMapper } from "../mappers/AttendanceIntervalPersistenceMapper";

export class MongoAttendanceIntervalRepository
    implements IAttendanceIntervalRepository {

    async findById(
        intervalId: string,
    ): Promise<AttendanceInterval | null> {
        const document =
            await AttendanceIntervalModel.findById(
                intervalId,
            );

        return document
            ? AttendanceIntervalPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByConnectionId(
        connectionId: string,
    ): Promise<AttendanceInterval | null> {
        const document =
            await AttendanceIntervalModel.findOne({
                connectionId,
            });

        return document
            ? AttendanceIntervalPersistenceMapper
                .toDomain(document)
            : null;
    }

    async findByAttendanceId(
        attendanceId: string,
    ): Promise<AttendanceInterval[]> {
        const documents =
            await AttendanceIntervalModel.find({
                attendanceId,
            })
                .sort({
                    joinedAt: 1,
                    _id: 1,
                });

        return documents.map(
            (document) =>
                AttendanceIntervalPersistenceMapper
                    .toDomain(document),
        );
    }

    async findOpenIntervalsByAttendanceId(
        attendanceId: string,
    ): Promise<AttendanceInterval[]> {
        const documents =
            await AttendanceIntervalModel.find({
                attendanceId,
                leftAt: null,
            })
                .sort({
                    joinedAt: 1,
                    _id: 1,
                });

        return documents.map(
            (document) =>
                AttendanceIntervalPersistenceMapper
                    .toDomain(document),
        );
    }
}