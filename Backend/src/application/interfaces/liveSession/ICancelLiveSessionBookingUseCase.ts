import { CancelLiveSessionBookingDTO } from "../../dtos/liveSessions/CancelLiveSessionBookingDTO";

import { CancelLiveSessionBookingInput } from "../services/ILiveSessionBookingCancellationTransaction";

export interface ICancelLiveSessionBookingUseCase {

    execute(
        input: CancelLiveSessionBookingInput,
    ): Promise<CancelLiveSessionBookingDTO>;
}