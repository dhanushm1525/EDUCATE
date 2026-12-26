import { StudentWalletTransaction } from "../../entities/StudentWalletTransaction";

import { StudentWalletTransactionType } from "../../../shared/enums/StudentWalletTransactionType";

// ============================================
// TRANSACTION SEARCH CRITERIA
// ============================================

export interface StudentWalletTransactionCriteria {
  userId: string;

  type?: StudentWalletTransactionType;

  fromDate?: Date;

  toDate?: Date;

  page: number;

  limit: number;
}

// ============================================
// PAGINATED TRANSACTION RESULT
// ============================================

export interface StudentWalletTransactionResult {
  transactions: StudentWalletTransaction[];

  total: number;

  page: number;

  limit: number;

  totalPages: number;
}

// ============================================
// REPOSITORY INTERFACE
// ============================================

export interface IStudentWalletTransactionRepository {
  // ============================================
  // FIND TRANSACTION BY ID
  // ============================================

  findById(
    transactionId: string,
  ): Promise<StudentWalletTransaction | null>;

  // ============================================
  // FIND TRANSACTION BY IDEMPOTENCY KEY
  // ============================================

  findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<StudentWalletTransaction | null>;

  // ============================================
  // GET PAGINATED TRANSACTION HISTORY
  // ============================================

  findByUserId(
    criteria: StudentWalletTransactionCriteria,
  ): Promise<StudentWalletTransactionResult>;

  // ============================================
  // FIND TRANSACTIONS BY REFERENCE
  // ============================================

  findByReference(
    referenceId: string,
    type: StudentWalletTransactionType,
  ): Promise<StudentWalletTransaction[]>;
}