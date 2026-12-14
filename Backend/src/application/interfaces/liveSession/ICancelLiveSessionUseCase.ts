import { CancelLiveSessionDTO } from "../../dtos/liveSessions/CancelLiveSessionDTO";

import { CancelLiveSessionInput } from "../services/ILiveSessionCancellationTransaction";

export interface ICancelLiveSessionUseCase {

    execute(
        input: CancelLiveSessionInput,
    ): Promise<CancelLiveSessionDTO>;
}