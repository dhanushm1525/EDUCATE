export interface CancelLiveSessionInput {

    liveSessionId: string;

    teacherId: string;

    reason: string;
}

export interface CancelLiveSessionResult {

    liveSessionId: string;

    refundIds: string[];

    alreadyCancelled: boolean;
}

export interface ILiveSessionCancellationTransaction {

    execute(
        input: CancelLiveSessionInput,
    ): Promise<CancelLiveSessionResult>;
}