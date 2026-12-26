import { PaymentModel } from "./models/PaymentModel";

import { CourseCheckoutGuardModel } from "./models/CourseCheckoutGuardModel";

import { logger } from "../services/logger";

// ============================================
// REQUIRED DATABASE INDEX
// ============================================

interface RequiredUniqueIndex {
  name?: string;

  key: Record<string, number>;

  sparse?: boolean;

  partialFilterExpression?: Record<string, unknown>;
}

// ============================================
// EXISTING DATABASE INDEX
// ============================================

interface DatabaseIndex {
  name?: string;

  key: Record<string, unknown>;

  unique?: boolean;

  sparse?: boolean;

  partialFilterExpression?: unknown;
}

// ============================================
// INDEX NAMES
// ============================================

const LEGACY_RAZORPAY_ORDER_INDEX =
  "razorpayOrderId_1";

const RAZORPAY_ORDER_INDEX =
  "payment_razorpay_order_unique";

// ============================================
// NORMALIZE INDEX CONFIGURATION
// ============================================

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([first], [second]) =>
          first.localeCompare(second),
        )
        .map(([key, entryValue]) => {
          if (key === "$type") {
            if (entryValue === 2) {
              return [key, "string"];
            }

            if (entryValue === 7) {
              return [key, "objectId"];
            }
          }

          return [
            key,
            normalizeValue(entryValue),
          ];
        }),
    );
  }

  return value;
}

// ============================================
// COMPARE INDEX KEYS
// ============================================

function hasSameIndexKey(
  actual: Record<string, unknown>,

  expected: Record<string, number>,
): boolean {
  return (
    JSON.stringify(Object.entries(actual)) ===
    JSON.stringify(Object.entries(expected))
  );
}

// ============================================
// VERIFY UNIQUE INDEX
// ============================================

function verifyUniqueIndex(
  indexes: DatabaseIndex[],

  required: RequiredUniqueIndex,
): void {
  const matchingIndex = indexes.find((index) => {
    const sameName =
      required.name === undefined ||
      index.name === required.name;

    const sameKey = hasSameIndexKey(
      index.key,

      required.key,
    );

    const sameSparseConfiguration =
      Boolean(index.sparse) ===
      Boolean(required.sparse);

    const samePartialFilter =
      JSON.stringify(
        normalizeValue(
          index.partialFilterExpression,
        ),
      ) ===
      JSON.stringify(
        normalizeValue(
          required.partialFilterExpression,
        ),
      );

    return (
      sameName &&
      sameKey &&
      index.unique === true &&
      sameSparseConfiguration &&
      samePartialFilter
    );
  });

  if (!matchingIndex) {
    throw new Error(
      `Required payment index missing or invalid: ${JSON.stringify(
        required.key,
      )}`,
    );
  }
}

// ============================================
// REQUIRED PAYMENT UNIQUE INDEXES
// ============================================

const requiredIndexes: RequiredUniqueIndex[] = [
  // Razorpay order identity.

  {
    name: RAZORPAY_ORDER_INDEX,

    key: {
      razorpayOrderId: 1,
    },

    partialFilterExpression: {
      razorpayOrderId: {
        $type: "string",
      },
    },
  },

  // Razorpay payment identity.

  {
    key: {
      razorpayPaymentId: 1,
    },

    sparse: true,
  },

  // Coupon redemption reference.

  {
    key: {
      couponRedemptionId: 1,
    },

    partialFilterExpression: {
      couponRedemptionId: {
        $type: "objectId",
      },
    },
  },

  // Live session reservation attempt.

  {
    key: {
      reservationAttemptId: 1,
    },

    partialFilterExpression: {
      reservationAttemptId: {
        $type: "string",
      },
    },
  },

  // Wallet payment request identity.

  {
    key: {
      userId: 1,

      walletRequestId: 1,
    },

    partialFilterExpression: {
      walletRequestId: {
        $type: "string",
      },
    },
  },

  // Student wallet transaction reference.

  {
    key: {
      studentWalletTransactionId: 1,
    },

    partialFilterExpression: {
      studentWalletTransactionId: {
        $type: "objectId",
      },
    },
  },

  // Teacher wallet transaction reference.

  {
    key: {
      teacherWalletTransactionId: 1,
    },

    partialFilterExpression: {
      teacherWalletTransactionId: {
        $type: "objectId",
      },
    },
  },
];

// ============================================
// VERIFY ALL REQUIRED PAYMENT INDEXES
// ============================================

function verifyRequiredIndexes(
  indexes: DatabaseIndex[],
): void {
  for (const requiredIndex of requiredIndexes) {
    verifyUniqueIndex(
      indexes,

      requiredIndex,
    );
  }
}

// ============================================
// MIGRATE LEGACY RAZORPAY ORDER INDEX
// ============================================

async function migrateLegacyRazorpayOrderIndex(
  indexes: DatabaseIndex[],
): Promise<void> {
  const legacyIndex = indexes.find(
    (index) =>
      index.name === LEGACY_RAZORPAY_ORDER_INDEX,
  );

  if (!legacyIndex) {
    return;
  }

  // ============================================
  // VERIFY EXPECTED LEGACY CONFIGURATION
  // ============================================

  if (
    !hasSameIndexKey(
      legacyIndex.key,
      {
        razorpayOrderId: 1,
      },
    ) ||
    legacyIndex.unique !== true ||
    Boolean(legacyIndex.sparse) ||
    legacyIndex.partialFilterExpression !== undefined
  ) {
    throw new Error(
      "Unexpected legacy Razorpay order index configuration. Manual review required.",
    );
  }

  // ============================================
  // VERIFY REPLACEMENT INDEX BEFORE REMOVAL
  // ============================================

  verifyUniqueIndex(indexes, {
    name: RAZORPAY_ORDER_INDEX,

    key: {
      razorpayOrderId: 1,
    },

    partialFilterExpression: {
      razorpayOrderId: {
        $type: "string",
      },
    },
  });

  // ============================================
  // REMOVE ONLY THE RECOGNIZED LEGACY INDEX
  // ============================================

  await PaymentModel.collection.dropIndex(
    LEGACY_RAZORPAY_ORDER_INDEX,
  );

  logger.info(
    "Legacy Razorpay order index migrated successfully",
    {
      removedIndex:
        LEGACY_RAZORPAY_ORDER_INDEX,

      replacementIndex:
        RAZORPAY_ORDER_INDEX,
    },
  );
}

// ============================================
// VERIFY NO INCOMPATIBLE ORDER INDEX REMAINS
// ============================================

function verifyRazorpayOrderIndexCompatibility(
  indexes: DatabaseIndex[],
): void {
  const incompatibleIndex = indexes.find(
    (index) =>
      hasSameIndexKey(
        index.key,
        {
          razorpayOrderId: 1,
        },
      ) &&
      index.unique === true &&
      !index.sparse &&
      index.partialFilterExpression === undefined,
  );

  if (incompatibleIndex) {
    throw new Error(
      `Incompatible Razorpay order index remains: ${incompatibleIndex.name ?? "unknown"}`,
    );
  }
}

// ============================================
// INITIALIZE COURSE CHECKOUT GUARD INDEXES
// ============================================

async function initializeCourseCheckoutGuardIndexes():
  Promise<void> {
  logger.info(
    "Initializing course checkout guard indexes",
  );

  await CourseCheckoutGuardModel.createIndexes();

  const indexes =
    await CourseCheckoutGuardModel.listIndexes();

  verifyUniqueIndex(
    indexes,
    {
      key: {
        userId: 1,

        courseId: 1,
      },
    },
  );

  logger.info(
    "Course checkout guard indexes verified successfully",
  );
}

// ============================================
// INITIALIZE PAYMENT DATABASE INDEXES
// ============================================

export async function initializePaymentIndexes():
  Promise<void> {
  logger.info(
    "Initializing payment database indexes",
  );

  // ============================================
  // CREATE REQUIRED PAYMENT INDEXES
  // ============================================

  await PaymentModel.createIndexes();

  // ============================================
  // VERIFY INDEXES BEFORE MIGRATION
  // ============================================

  const initialIndexes =
    await PaymentModel.listIndexes();

  verifyRequiredIndexes(
    initialIndexes,
  );

  // ============================================
  // MIGRATE LEGACY RAZORPAY ORDER INDEX
  // ============================================

  await migrateLegacyRazorpayOrderIndex(
    initialIndexes,
  );

  // ============================================
  // VERIFY FINAL PAYMENT INDEX CONFIGURATION
  // ============================================

  const finalIndexes =
    await PaymentModel.listIndexes();

  verifyRequiredIndexes(
    finalIndexes,
  );

  verifyRazorpayOrderIndexCompatibility(
    finalIndexes,
  );

  // ============================================
  // VERIFY COURSE CHECKOUT GUARD INDEXES
  // ============================================

  await initializeCourseCheckoutGuardIndexes();

  logger.info(
    "Payment database indexes verified successfully",
  );
}