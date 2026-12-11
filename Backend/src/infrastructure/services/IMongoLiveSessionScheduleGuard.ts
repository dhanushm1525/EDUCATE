import { ClientSession } from "mongoose";

export interface IMongoLiveSessionScheduleGuard {
    ensureExists(
        teacherId: string,
    ): Promise<void>;

    acquire(
        teacherId: string,
        session: ClientSession,
    ): Promise<void>;
}