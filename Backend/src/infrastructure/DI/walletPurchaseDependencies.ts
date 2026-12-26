import { MongoStudentWalletMutationTransaction } from "../services/MongoStudentWalletMutationTransaction";

import { MongoTeacherWalletPurchaseTransaction } from "../services/MongoTeacherWalletPurchaseTransaction";

import { MongoUnifiedWalletPurchaseTransaction } from "../services/MongoUnifiedWalletPurchaseTransaction";

// ============================================
// STUDENT WALLET MUTATION TRANSACTION
// ============================================

export const studentWalletMutationTransaction =
  new MongoStudentWalletMutationTransaction();

// ============================================
// TEACHER WALLET PURCHASE TRANSACTION
// ============================================

export const teacherWalletPurchaseTransaction =
  new MongoTeacherWalletPurchaseTransaction();

// ============================================
// UNIFIED WALLET PURCHASE TRANSACTION
// ============================================

export const unifiedWalletPurchaseTransaction =
  new MongoUnifiedWalletPurchaseTransaction(
    studentWalletMutationTransaction,

    teacherWalletPurchaseTransaction,
  );