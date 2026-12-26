import {
  Document,
  Schema,
  model,
  Types,
} from "mongoose";

// ============================================
// WALLET DOCUMENT
// ============================================

export interface WalletDocument extends Document {
  userId: Types.ObjectId;

  availableBalance: number;

  pendingBalance: number;

  reservedBalance: number;

  totalEarned: number;

  totalReversed: number;

  totalWithdrawn: number;

  totalSpent: number;

  currency: "INR";

  createdAt: Date;

  updatedAt: Date;
}

// ============================================
// WALLET SCHEMA
// ============================================

const walletSchema = new Schema<WalletDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      immutable: true,
    },

    // ============================================
    // WALLET BALANCES
    // ============================================

    availableBalance: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    pendingBalance: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    reservedBalance: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    // ============================================
    // LIFETIME FINANCIAL TOTALS
    // ============================================

    totalEarned: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalReversed: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalWithdrawn: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalSpent: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },

    // ============================================
    // CURRENCY
    // ============================================

    currency: {
      type: String,
      enum: ["INR"],
      required: true,
      default: "INR",
      immutable: true,
    },
  },
  {
    timestamps: true,
  },
);

// ============================================
// WALLET MODEL
// ============================================

export const WalletModel = model<WalletDocument>(
  "Wallet",
  walletSchema,
);