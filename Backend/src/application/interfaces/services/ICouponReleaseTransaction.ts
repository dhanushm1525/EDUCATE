export interface ReleaseCouponInput {
    redemptionId: string;
}

export interface ReleaseCouponResult {
    redemptionId: string;
    alreadyReleased: boolean;
}

export interface ICouponReleaseTransaction {
    execute(
        input: ReleaseCouponInput,
    ): Promise<ReleaseCouponResult>;
}