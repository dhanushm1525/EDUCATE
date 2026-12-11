import { ClientSession } from "mongoose";

import {
    ExpireLiveSessionReservationInput,
    ExpireLiveSessionReservationResult,
} from "../../application/interfaces/services/ILiveSessionReservationExpirationTransaction";

export interface IMongoLiveSessionReservationExpirationTransaction {

    expireWithinTransaction(
        input: ExpireLiveSessionReservationInput,
        session: ClientSession,
    ): Promise<ExpireLiveSessionReservationResult>;
}