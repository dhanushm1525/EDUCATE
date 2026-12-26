import { StudentWalletRecharge } from "../../entities/StudentWalletRecharge";

// ============================================
// CREATE RECHARGE INPUT
// ============================================

export interface CreateStudentWalletRechargeInput {
  userId: string;

  amount: number;

  requestId: string;

  currency: "INR";
}

// ============================================
// RECHARGE RECOVERY CLAIM INPUT
// ============================================

export interface ClaimStudentWalletRechargeRecoveryInput {
  rechargeId: string;

  staleBefore: Date;

  now: Date;

  leaseUntil: Date;
}

// ============================================
// RECHARGE RECOVERY SCHEDULING INPUT
// ============================================

export interface ScheduleStudentWalletRechargeRecoveryInput {
  rechargeId: string;

  recoveryAttemptCount: number;

  retryAfter: Date;
}

// ============================================
// RECHARGE REPOSITORY CONTRACT
// ============================================

export interface IStudentWalletRechargeRepository {
  // ============================================
  // CREATE OR REUSE RECHARGE REQUEST
  // ============================================

  createOrGet(
    input: CreateStudentWalletRechargeInput,
  ): Promise<StudentWalletRecharge>;

  // ============================================
  // FIND RECHARGE BY ID
  // ============================================

  findById(
    rechargeId: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // FIND RECHARGE BY USER AND REQUEST ID
  // ============================================

  findByUserAndRequestId(
    userId: string,

    requestId: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // FIND RECHARGE BY RAZORPAY ORDER ID
  // ============================================

  findByRazorpayOrderId(
    razorpayOrderId: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // FIND RECHARGE BY RAZORPAY PAYMENT ID
  // ============================================

  findByRazorpayPaymentId(
    razorpayPaymentId: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // CLAIM GATEWAY REQUEST
  // ============================================

  claimGatewayRequest(
    rechargeId: string,

    startedAt: Date,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // RECORD SUCCESSFUL ORDER CREATION
  // ============================================

  markOrderCreated(
    rechargeId: string,

    razorpayOrderId: string,

    orderCreatedAt: Date,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // MARK DEFINITIVELY FAILED RECHARGE
  // ============================================

  markFailed(
    rechargeId: string,

    failureReason: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // MARK RECHARGE FOR RECONCILIATION
  // ============================================

  markReconciliationRequired(
    rechargeId: string,

    failureReason: string,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // FIND ELIGIBLE RECHARGES FOR RECOVERY
  // ============================================

  findRecoverableRecharges(
    staleBefore: Date,

    now: Date,

    limit: number,
  ): Promise<StudentWalletRecharge[]>;

  // ============================================
  // ATOMICALLY CLAIM RECOVERY ATTEMPT
  // ============================================

  claimRecoveryAttempt(
    input: ClaimStudentWalletRechargeRecoveryInput,
  ): Promise<StudentWalletRecharge | null>;

  // ============================================
  // SCHEDULE NEXT RECOVERY ATTEMPT
  // ============================================

  scheduleNextRecoveryAttempt(
    input: ScheduleStudentWalletRechargeRecoveryInput,
  ): Promise<boolean>;
}