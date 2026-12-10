import { ClientSession } from "mongoose";

import { RecordTeacherEarningInput } from "../../application/interfaces/services/RecordTeacherEarningInput";

export interface IMongoTeacherEarningTransaction {

    execute(
        input: RecordTeacherEarningInput,
        session: ClientSession,
    ): Promise<void>;
}