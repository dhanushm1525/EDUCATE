// ============================================
// ABANDON COURSE PAYMENT INPUT
// ============================================

export interface AbandonCoursePaymentInput {
    paymentRecordId: string;

    userId: string;

    courseId: string;
}

// ============================================
// ABANDON COURSE PAYMENT RESULT
// ============================================

export type AbandonCoursePaymentResult =
    | "abandoned"
    | "already_abandoned"
    | "state_changed";

// ============================================
// ABANDON COURSE PAYMENT TRANSACTION
// ============================================

export interface IAbandonCoursePaymentTransaction {
    execute(
        input: AbandonCoursePaymentInput,
    ): Promise<AbandonCoursePaymentResult>;
}