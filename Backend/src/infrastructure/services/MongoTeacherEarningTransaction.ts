import { ClientSession } from "mongoose";

import { RecordTeacherEarningInput } from "../../application/interfaces/services/RecordTeacherEarningInput";
import { IMongoTeacherEarningTransaction } from "./IMongoTeacherEarningTransaction";
import { CommissionPolicy } from "../../domain/policies/CommissionPolicy";
import { WalletPolicy } from "../../domain/policies/WalletPolicy";
import { EarningStatus } from "../../shared/enums/EarningStatus";
import { WalletTransactionType } from "../../shared/enums/WalletTransactionType";
import { RevenueSourceType } from "../../shared/enums/RevenueSourceType";
import { TeacherEarningModel } from "../database/models/TeacherEarningModel";
import { WalletModel } from "../database/models/WalletModel";
import { WalletTransactionModel } from "../database/models/WalletTransactionModel";

export class MongoTeacherEarningTransaction implements IMongoTeacherEarningTransaction {
  // ============================================
  // RECORD TEACHER EARNING
  // ============================================

  async execute(input: RecordTeacherEarningInput, session: ClientSession): Promise<void> {
    if (!session.inTransaction()) {
      throw new Error("An active database transaction is required");
    }

    if (input.currency !== "INR") {
      throw new Error("Unsupported earning currency");
    }

    if (input.teacherId === input.learnerId) {
      throw new Error("Teachers cannot earn from their own purchases");
    }

    if (input.status !== EarningStatus.AVAILABLE && input.status !== EarningStatus.PENDING) {
      throw new Error("Invalid initial earning status");
    }

    // ============================================
    // CALCULATE COMMISSION
    // ============================================

    const commission = CommissionPolicy.calculate(input.grossAmount);

    // ============================================
    // PREVENT DUPLICATE EARNINGS
    // ============================================

    const existingEarning = await TeacherEarningModel.findOne({
      paymentId: input.paymentId,
    }).session(session);

    if (existingEarning) {
      if (
        existingEarning.teacherId.toString() !== input.teacherId ||
        existingEarning.learnerId.toString() !== input.learnerId ||
        existingEarning.sourceType !== input.sourceType ||
        existingEarning.sourceId.toString() !== input.sourceId ||
        existingEarning.grossAmount !== input.grossAmount ||
        existingEarning.currency !== input.currency ||
        existingEarning.commissionAmount !== commission.commissionAmount ||
        existingEarning.teacherAmount !== commission.teacherAmount
      ) {
        throw new Error("Existing earning does not match payment");
      }

      const existingTransaction = await WalletTransactionModel.findOne({
        idempotencyKey: `earning-credit:${input.paymentId}`,
      }).session(session);

      if (
        !existingTransaction ||
        existingTransaction.referenceId.toString() !== existingEarning._id.toString() ||
        existingTransaction.userId.toString() !== input.teacherId ||
        existingTransaction.amount !== commission.teacherAmount ||
        existingTransaction.type !== WalletTransactionType.EARNING_CREDIT
      ) {
        throw new Error("Existing earning has an inconsistent wallet transaction");
      }

      return;
    }

    // ============================================
    // DETERMINE BALANCE DISTRIBUTION
    // ============================================

    const isAvailable = input.status === EarningStatus.AVAILABLE;
    const availableCredit = isAvailable ? commission.teacherAmount : 0;
    const pendingCredit = isAvailable ? 0 : commission.teacherAmount;
    const now = new Date();

    // ============================================
    // CREATE TEACHER EARNING
    // ============================================

    const [earningDocument] = await TeacherEarningModel.create(
      [
        {
          paymentId: input.paymentId,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          teacherId: input.teacherId,
          learnerId: input.learnerId,
          grossAmount: commission.grossAmount,
          commissionPercentage: commission.commissionPercentage,
          commissionAmount: commission.commissionAmount,
          teacherAmount: commission.teacherAmount,
          currency: commission.currency,
          status: input.status,
          availableAt: isAvailable ? now : undefined,
        },
      ],
      { session },
    );

    // ============================================
    // FIND OR CREATE TEACHER WALLET
    // ============================================

    let walletDocument = await WalletModel.findOne({
      userId: input.teacherId,
    }).session(session);

    if (!walletDocument) {
      const [createdWallet] = await WalletModel.create(
        [
          {
            userId: input.teacherId,
            availableBalance: 0,
            pendingBalance: 0,
            reservedBalance: 0,
            totalEarned: 0,
            totalReversed: 0,
            totalWithdrawn: 0,
            totalSpent: 0,
            currency: "INR",
          },
        ],
        { session },
      );

      walletDocument = createdWallet;
    }

    // ============================================
    // VALIDATE CURRENT WALLET
    // ============================================

    WalletPolicy.validate(walletDocument);

    const totalSpent = WalletPolicy.getTotalSpent(walletDocument);

    // ============================================
    // CALCULATE UPDATED BALANCES
    // ============================================

    const availableBalance = walletDocument.availableBalance + availableCredit;
    const pendingBalance = walletDocument.pendingBalance + pendingCredit;
    const totalEarned = walletDocument.totalEarned + commission.teacherAmount;

    WalletPolicy.validate({
      availableBalance,
      pendingBalance,
      reservedBalance: walletDocument.reservedBalance,
      totalEarned,
      totalReversed: walletDocument.totalReversed,
      totalWithdrawn: walletDocument.totalWithdrawn,
      totalSpent,
      currency: walletDocument.currency,
    });

    // ============================================
    // CREDIT TEACHER WALLET
    // ============================================

    const updatedWallet = await WalletModel.findOneAndUpdate(
      {
        _id: walletDocument._id,
        availableBalance: walletDocument.availableBalance,
        pendingBalance: walletDocument.pendingBalance,
        reservedBalance: walletDocument.reservedBalance,
        totalEarned: walletDocument.totalEarned,
        totalReversed: walletDocument.totalReversed,
        totalWithdrawn: walletDocument.totalWithdrawn,
        // Support wallets created before totalSpent.
        ...(totalSpent === 0
          ? {
              $or: [{ totalSpent: 0 }, { totalSpent: { $exists: false } }],
            }
          : {
              totalSpent,
            }),
      },
      {
        $set: {
          availableBalance,
          pendingBalance,
          totalEarned,
          totalSpent,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
        session,
      },
    );

    if (!updatedWallet) {
      throw new Error("Failed to credit teacher wallet");
    }

    WalletPolicy.validate(updatedWallet);

    // ============================================
    // CREATE WALLET TRANSACTION
    // ============================================

    await WalletTransactionModel.create(
      [
        {
          walletId: updatedWallet._id,
          userId: input.teacherId,
          type: WalletTransactionType.EARNING_CREDIT,
          amount: commission.teacherAmount,
          availableBalanceChange: availableCredit,
          pendingBalanceChange: pendingCredit,
          reservedBalanceChange: 0,
          availableBalanceAfter: updatedWallet.availableBalance,
          pendingBalanceAfter: updatedWallet.pendingBalance,
          reservedBalanceAfter: updatedWallet.reservedBalance,
          referenceId: earningDocument._id,
          idempotencyKey: `earning-credit:${input.paymentId}`,
          description:
            input.sourceType === RevenueSourceType.COURSE
              ? "Course purchase earnings"
              : "Live class purchase earnings",
          currency: "INR",
        },
      ],
      { session },
    );
  }

  // ============================================
  // RELEASE PENDING TEACHER EARNING
  // ============================================

  async releasePending(
    input: Omit<RecordTeacherEarningInput, "status">,
    session: ClientSession,
  ): Promise<void> {
    if (!session.inTransaction()) {
      throw new Error("An active database transaction is required");
    }

    // ============================================
    // VALIDATE RELEASE INPUT
    // ============================================

    if (input.sourceType !== RevenueSourceType.LIVE_CLASS) {
      throw new Error("Only live session earnings can be released");
    }

    if (input.currency !== "INR") {
      throw new Error("Unsupported earning currency");
    }

    if (input.teacherId === input.learnerId) {
      throw new Error("Invalid teacher earning ownership");
    }

    // ============================================
    // FIND TEACHER EARNING
    // ============================================

    const earning = await TeacherEarningModel.findOne({
      paymentId: input.paymentId,
    }).session(session);

    if (!earning) {
      throw new Error("Teacher earning not found");
    }

    // ============================================
    // VALIDATE EARNING IDENTITY
    // ============================================

    if (
      earning.teacherId.toString() !== input.teacherId ||
      earning.learnerId.toString() !== input.learnerId ||
      earning.sourceType !== input.sourceType ||
      earning.sourceId.toString() !== input.sourceId ||
      earning.grossAmount !== input.grossAmount ||
      earning.currency !== input.currency
    ) {
      throw new Error("Teacher earning does not match payment");
    }

    // ============================================
    // VALIDATE EXISTING COMMISSION
    // ============================================

    const commission = CommissionPolicy.calculate(input.grossAmount);

    if (
      earning.commissionPercentage !== commission.commissionPercentage ||
      earning.commissionAmount !== commission.commissionAmount ||
      earning.teacherAmount !== commission.teacherAmount
    ) {
      throw new Error("Teacher earning commission is inconsistent");
    }

    const amount = earning.teacherAmount;

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Invalid earning release amount");
    }

    // ============================================
    // FIND TEACHER WALLET
    // ============================================

    const wallet = await WalletModel.findOne({
      userId: input.teacherId,
    }).session(session);

    if (!wallet) {
      throw new Error("Teacher wallet not found");
    }

    WalletPolicy.validate(wallet);

    // ============================================
    // VALIDATE ORIGINAL CREDIT TRANSACTION
    // ============================================

    const creditTransaction = await WalletTransactionModel.findOne({
      idempotencyKey: `earning-credit:${input.paymentId}`,
    }).session(session);

    if (
      !creditTransaction ||
      creditTransaction.type !== WalletTransactionType.EARNING_CREDIT ||
      creditTransaction.referenceId.toString() !== earning._id.toString() ||
      creditTransaction.walletId.toString() !== wallet._id.toString() ||
      creditTransaction.userId.toString() !== input.teacherId ||
      creditTransaction.amount !== amount ||
      creditTransaction.currency !== input.currency ||
      creditTransaction.pendingBalanceChange !== amount ||
      creditTransaction.availableBalanceChange !== 0 ||
      creditTransaction.reservedBalanceChange !== 0
    ) {
      throw new Error("Original earning credit transaction is inconsistent");
    }

    // ============================================
    // PREVENT RELEASE OF REVERSED EARNINGS
    // ============================================

    const existingReversal = await WalletTransactionModel.findOne({
      idempotencyKey: `earning-reversal:${input.paymentId}`,
    }).session(session);

    if (earning.status === EarningStatus.REVERSED || earning.reversedAt || existingReversal) {
      throw new Error("Reversed earnings cannot be released");
    }

    // ============================================
    // PREVENT DUPLICATE EARNING RELEASE
    // ============================================

    const idempotencyKey = `earning-release:${input.paymentId}`;
    const existingRelease = await WalletTransactionModel.findOne({
      idempotencyKey,
    }).session(session);

    if (earning.status === EarningStatus.AVAILABLE) {
      if (
        !existingRelease ||
        !earning.availableAt ||
        !Number.isFinite(earning.availableAt.getTime()) ||
        existingRelease.type !== WalletTransactionType.EARNING_RELEASE ||
        existingRelease.referenceId.toString() !== earning._id.toString() ||
        existingRelease.walletId.toString() !== wallet._id.toString() ||
        existingRelease.userId.toString() !== input.teacherId ||
        existingRelease.amount !== amount ||
        existingRelease.currency !== input.currency ||
        existingRelease.availableBalanceChange !== amount ||
        existingRelease.pendingBalanceChange !== -amount ||
        existingRelease.reservedBalanceChange !== 0
      ) {
        throw new Error("Existing earning release is inconsistent");
      }

      // Release already completed successfully.
      return;
    }

    if (existingRelease) {
      throw new Error("Inconsistent earning release state");
    }

    // ============================================
    // VALIDATE PENDING EARNING STATUS
    // ============================================

    if (earning.status !== EarningStatus.PENDING || earning.availableAt) {
      throw new Error("Only pending earnings can be released");
    }

    // ============================================
    // VALIDATE AVAILABLE PENDING BALANCE
    // ============================================

    if (wallet.pendingBalance < amount) {
      throw new Error("Insufficient pending balance for earning release");
    }

    // ============================================
    // TRANSFER PENDING TO AVAILABLE BALANCE
    // ============================================

    wallet.pendingBalance -= amount;
    wallet.availableBalance += amount;
    wallet.totalSpent = WalletPolicy.getTotalSpent(wallet);

    // Total earned and total spent remain unchanged.
    // Commission is not deducted again.
    WalletPolicy.validate(wallet);

    await wallet.save({ session });

    // ============================================
    // UPDATE EARNING STATUS
    // ============================================

    earning.status = EarningStatus.AVAILABLE;
    earning.availableAt = new Date();

    await earning.save({ session });

    // ============================================
    // RECORD RELEASE IN WALLET LEDGER
    // ============================================

    await WalletTransactionModel.create(
      [
        {
          walletId: wallet._id,
          userId: input.teacherId,
          type: WalletTransactionType.EARNING_RELEASE,
          amount,
          availableBalanceChange: amount,
          pendingBalanceChange: -amount,
          reservedBalanceChange: 0,
          availableBalanceAfter: wallet.availableBalance,
          pendingBalanceAfter: wallet.pendingBalance,
          reservedBalanceAfter: wallet.reservedBalance,
          referenceId: earning._id,
          idempotencyKey,
          description: "Live session earnings released after eligible completion",
          currency: "INR",
        },
      ],
      { session },
    );
  }

  // ============================================
  // REVERSE PENDING TEACHER EARNING
  // ============================================

  async reversePending(
    input: Omit<RecordTeacherEarningInput, "status">,
    session: ClientSession,
  ): Promise<void> {
    if (!session.inTransaction()) {
      throw new Error("An active database transaction is required");
    }

    // ============================================
    // FIND TEACHER EARNING
    // ============================================

    const earning = await TeacherEarningModel.findOne({
      paymentId: input.paymentId,
    }).session(session);

    if (!earning) {
      throw new Error("Teacher earning not found");
    }

    // ============================================
    // VALIDATE EARNING IDENTITY
    // ============================================

    if (
      earning.teacherId.toString() !== input.teacherId ||
      earning.learnerId.toString() !== input.learnerId ||
      earning.sourceType !== input.sourceType ||
      earning.sourceId.toString() !== input.sourceId ||
      earning.grossAmount !== input.grossAmount ||
      earning.currency !== input.currency
    ) {
      throw new Error("Teacher earning does not match payment");
    }

    // ============================================
    // PREVENT DUPLICATE REVERSALS
    // ============================================

    const idempotencyKey = `earning-reversal:${input.paymentId}`;
    const existingReversal = await WalletTransactionModel.findOne({
      idempotencyKey,
    }).session(session);

    if (earning.status === EarningStatus.REVERSED) {
      if (
        !existingReversal ||
        existingReversal.type !== WalletTransactionType.EARNING_REVERSAL ||
        existingReversal.referenceId.toString() !== earning._id.toString() ||
        existingReversal.userId.toString() !== input.teacherId ||
        existingReversal.amount !== earning.teacherAmount
      ) {
        throw new Error("Existing earning reversal is inconsistent");
      }

      return;
    }

    if (existingReversal) {
      throw new Error("Inconsistent earning reversal state");
    }

    // ============================================
    // VALIDATE EARNING STATUS
    // ============================================

    if (earning.status !== EarningStatus.PENDING) {
      throw new Error("Only pending earnings can be reversed");
    }

    const amount = earning.teacherAmount;

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Invalid earning reversal amount");
    }

    // ============================================
    // FIND TEACHER WALLET
    // ============================================

    const wallet = await WalletModel.findOne({
      userId: input.teacherId,
    }).session(session);

    if (!wallet) {
      throw new Error("Teacher wallet not found");
    }

    WalletPolicy.validate(wallet);

    // ============================================
    // VALIDATE PENDING BALANCE
    // ============================================

    if (wallet.pendingBalance < amount) {
      throw new Error("Insufficient pending balance for earning reversal");
    }

    // ============================================
    // REVERSE PENDING BALANCE
    // ============================================

    wallet.pendingBalance -= amount;
    wallet.totalReversed += amount;
    wallet.totalSpent = WalletPolicy.getTotalSpent(wallet);

    WalletPolicy.validate(wallet);

    await wallet.save({ session });

    // ============================================
    // UPDATE EARNING STATUS
    // ============================================

    earning.status = EarningStatus.REVERSED;
    earning.reversedAt = new Date();

    await earning.save({ session });

    // ============================================
    // RECORD REVERSAL IN WALLET LEDGER
    // ============================================

    await WalletTransactionModel.create(
      [
        {
          walletId: wallet._id,
          userId: input.teacherId,
          type: WalletTransactionType.EARNING_REVERSAL,
          amount,
          availableBalanceChange: 0,
          pendingBalanceChange: -amount,
          reservedBalanceChange: 0,
          availableBalanceAfter: wallet.availableBalance,
          pendingBalanceAfter: wallet.pendingBalance,
          reservedBalanceAfter: wallet.reservedBalance,
          referenceId: earning._id,
          idempotencyKey,
          description: "Live session earning reversal",
          currency: "INR",
        },
      ],
      { session },
    );
  }
}
