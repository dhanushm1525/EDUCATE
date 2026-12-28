// ============================================
// ABANDON COURSE PAYMENT RESULT
// ============================================

export type AbandonCoursePaymentUseCaseResult =
    | {
        status: "abandoned";
    }
    | {
        status: "paid";
    }
    | {
        status: "unresolved";

        reason: string;
    };

// ============================================
// ABANDON COURSE PAYMENT USE CASE
// ============================================

export interface IAbandonCoursePaymentUseCase {
    execute(
        userId: string,

        razorpayOrderId: string,
    ): Promise<AbandonCoursePaymentUseCaseResult>;
}