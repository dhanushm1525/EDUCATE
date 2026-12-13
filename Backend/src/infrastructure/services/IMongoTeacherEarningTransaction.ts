import { ClientSession } from "mongoose";

import { RecordTeacherEarningInput } from "../../application/interfaces/services/RecordTeacherEarningInput";

export interface IMongoTeacherEarningTransaction {

    execute(
        input: RecordTeacherEarningInput,
        session: ClientSession,
    ): Promise<void>;

    reversePending(
        input: Omit<RecordTeacherEarningInput, "status">,
        session: ClientSession,
    ): Promise<void>;
}