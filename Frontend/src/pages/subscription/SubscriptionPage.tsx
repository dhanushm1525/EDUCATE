import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Crown,
  Sparkles,
  Check,
  CalendarDays,
  Wallet,
  CreditCard,
  Loader2,
  AlertCircle,
  RefreshCw,
  Receipt,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { StudentNavbar } from "../../components/student/StudentNavbar";
import TeacherLayout from "../../components/teacher/layout/TeacherLayout";
import { Modal } from "../../components/common/ui/Modal";
import { useAuthStore } from "../../store/authStore";
import { useWalletPurchaseBalance } from "../../hooks/useWalletPurchaseBalance";
import { useSubscriptionCheckout } from "../../hooks/useSubscriptionCheckout";
import { subscriptionService } from "../../services/subscription.service";
import { getApiErrorMessage } from "../../utils/apiError";
import type {
  SubscriptionPlan,
  MySubscriptionResult,
  SubscriptionPaymentHistoryItem,
  SubscriptionPaymentHistoryResult,
} from "../../types/subscription";

interface SubscriptionPageProps {
  role: "student" | "teacher";
}

interface SubscriptionContentProps {
  userId: string;
  role: "student" | "teacher";
}

interface SubscriptionPageData {
  plans: SubscriptionPlan[];
  current: MySubscriptionResult;
  pendingPayment: SubscriptionPaymentHistoryItem | null;
}

interface RequestState<T> {
  key: string;
  data: T | null;
  error: string | null;
}

const PAGE_SIZE = 10;

const INITIAL_REQUEST_STATE = {
  key: "",
  data: null,
  error: null,
};

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const SECONDARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function formatAmount(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isPendingPayment(payment: SubscriptionPaymentHistoryItem): boolean {
  return (
    payment.paymentMethod === "razorpay" &&
    (payment.status === "created" || payment.status === "processing")
  );
}

function getPaymentStatus(payment: SubscriptionPaymentHistoryItem): string {
  if (payment.requiresRefundReconciliation) {
    return "Refund pending";
  }

  switch (payment.status) {
    case "created":
      return "Pending";
    case "processing":
      return "Processing";
    case "paid":
      return "Paid";
    case "failed":
      return "Failed";
    case "abandoned":
      return "Cancelled";
    case "refunded":
      return "Refunded";
    default:
      return payment.status;
  }
}

function getPaymentStatusStyle(payment: SubscriptionPaymentHistoryItem): string {
  if (payment.requiresRefundReconciliation) {
    return "bg-amber-50 text-amber-700";
  }

  switch (payment.status) {
    case "paid":
      return "bg-emerald-50 text-emerald-700";
    case "failed":
      return "bg-red-50 text-red-700";
    case "created":
    case "processing":
      return "bg-amber-50 text-amber-700";
    case "refunded":
      return "bg-blue-50 text-blue-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

async function findPendingPayment(): Promise<SubscriptionPaymentHistoryItem | null> {
  let page = 1;

  while (true) {
    const result = await subscriptionService.getPayments({ page, limit: 100 });
    const pendingPayment = result.payments.find(isPendingPayment);

    if (pendingPayment) {
      return pendingPayment;
    }

    if (page >= result.pagination.totalPages) {
      return null;
    }

    page += 1;
  }
}

export default function SubscriptionPage({ role }: SubscriptionPageProps) {
  const userId = useAuthStore((state) => state.user?.id);

  const content = userId ? (
    <SubscriptionContent key={`${role}:${userId}`} userId={userId} role={role} />
  ) : (
    <div className="p-8 text-center text-red-600">Unable to identify the authenticated user.</div>
  );

  if (role === "teacher") {
    return (
      <TeacherLayout mainClassName="min-h-screen min-w-0 bg-slate-50 text-slate-900">
        {content}
      </TeacherLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />
      {content}
    </div>
  );
}

function SubscriptionContent({ userId, role }: SubscriptionContentProps) {
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [summaryState, setSummaryState] =
    useState<RequestState<SubscriptionPageData>>(INITIAL_REQUEST_STATE);
  const [historyState, setHistoryState] =
    useState<RequestState<SubscriptionPaymentHistoryResult>>(INITIAL_REQUEST_STATE);

  const wallet = useWalletPurchaseBalance();

  const refreshData = () => {
    setRevision((previous) => previous + 1);
    setPage(1);
    void wallet.refresh();
  };

  const checkout = useSubscriptionCheckout(userId, refreshData);

  const summaryKey = `${userId}:${revision}`;
  const historyKey = `${userId}:${revision}:${page}`;

  // LOAD PLANS AND CURRENT SUBSCRIPTION
  useEffect(() => {
    let cancelled = false;

    const loadSubscription = async () => {
      try {
        const [plans, current, pendingPayment] = await Promise.all([
          subscriptionService.getPlans(),
          subscriptionService.getMySubscription(),
          findPendingPayment(),
        ]);

        if (cancelled) return;

        setSummaryState({
          key: summaryKey,
          data: { plans, current, pendingPayment },
          error: null,
        });
      } catch (error) {
        if (cancelled) return;

        setSummaryState({
          key: summaryKey,
          data: null,
          error: getApiErrorMessage(error),
        });
      }
    };

    void loadSubscription();

    return () => {
      cancelled = true;
    };
  }, [summaryKey]);

  // LOAD PAYMENT HISTORY
  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      try {
        const result = await subscriptionService.getPayments({
          page,
          limit: PAGE_SIZE,
        });

        if (cancelled) return;

        setHistoryState({
          key: historyKey,
          data: result,
          error: null,
        });
      } catch (error) {
        if (cancelled) return;

        setHistoryState({
          key: historyKey,
          data: null,
          error: getApiErrorMessage(error),
        });
      }
    };

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [historyKey, page]);

  const isLoading = summaryState.key !== summaryKey;
  const isHistoryLoading = historyState.key !== historyKey;

  const summary = isLoading ? null : summaryState.data;
  const summaryError = isLoading ? null : summaryState.error;
  const history = isHistoryLoading ? null : historyState.data;
  const historyError = isHistoryLoading ? null : historyState.error;

  const current = summary?.current;
  const subscription = current?.subscription;
  const isPremium = current?.isPremium ?? false;
  const pendingPayment = summary?.pendingPayment;

  const plans = (summary?.plans ?? [])
    .filter((plan) => plan.isActive)
    .sort((first, second) => {
      if (first.billingPeriod === second.billingPeriod) return 0;
      return first.billingPeriod === "monthly" ? -1 : 1;
    });

  const payments = history?.payments ?? [];
  const pagination = history?.pagination;

  const purchaseDisabled =
    !summary ||
    checkout.isProcessing ||
    Boolean(pendingPayment) ||
    Boolean(checkout.pendingWalletRequest);

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    if (purchaseDisabled) return;
    checkout.clearError();
    setSelectedPlan(plan);
  };

  const handleRazorpayPurchase = () => {
    if (!selectedPlan || purchaseDisabled) return;
    const plan = selectedPlan;
    setSelectedPlan(null);
    void checkout.purchaseWithRazorpay(plan);
  };

  const handleWalletPurchase = () => {
    if (!selectedPlan || purchaseDisabled || !wallet.canAfford(selectedPlan.price)) {
      return;
    }

    const plan = selectedPlan;
    setSelectedPlan(null);
    void checkout.purchaseWithWallet(plan.planId, plan.price);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* PAGE HEADING */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            <Crown className="text-amber-500" />
            EDUCATE Premium
          </h1>
          <p className="mt-2 text-sm text-slate-500">Unlock unlimited AI doubt clearing.</p>
        </div>

        <button
          type="button"
          onClick={refreshData}
          disabled={isLoading || checkout.isProcessing}
          className={SECONDARY_BUTTON}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* CHECKOUT STATUS BANNERS */}
      {checkout.isProcessing && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-700"
        >
          <Loader2 size={20} className="shrink-0 animate-spin" />
          Processing your subscription payment. Please wait.
        </div>
      )}

      {checkout.errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={20} className="shrink-0" />
            {checkout.errorMessage}
          </div>
          <button type="button" onClick={checkout.clearError} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {checkout.pendingWalletRequest && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-amber-800">
            <AlertCircle size={20} />
            Resolve your wallet payment
          </h2>
          <p className="mt-2 text-sm text-amber-700">
            A previous wallet payment could not be confirmed. Retry the same request before starting
            another purchase.
          </p>
          <button
            type="button"
            disabled={checkout.isProcessing}
            onClick={() => {
              void checkout.retryWalletPurchase();
            }}
            className={`${PRIMARY_BUTTON} mt-4`}
          >
            <RefreshCw size={16} />
            Retry wallet payment
          </button>
        </div>
      )}

      {pendingPayment && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-amber-800">
            <AlertCircle size={20} />
            Pending Razorpay payment
          </h2>
          <p className="mt-2 text-sm text-amber-700">
            Resolve or cancel your existing payment before making another purchase.
          </p>
          <p className="mt-2 text-sm font-semibold text-amber-800">
            {formatAmount(pendingPayment.amount)}
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={checkout.isProcessing}
              onClick={() => {
                void checkout.reconcilePayment(pendingPayment.paymentId, "refresh");
              }}
              className={PRIMARY_BUTTON}
            >
              <RefreshCw size={16} />
              Check payment
            </button>

            <button
              type="button"
              disabled={checkout.isProcessing}
              onClick={() => {
                void checkout.reconcilePayment(pendingPayment.paymentId, "cancel");
              }}
              className={SECONDARY_BUTTON}
            >
              Cancel checkout
            </button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-12">
          <Loader2 size={28} className="animate-spin text-indigo-600" />
        </div>
      )}

      {summaryError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm text-red-700">{summaryError}</p>
          <button type="button" onClick={refreshData} className={`${SECONDARY_BUTTON} mt-4`}>
            Try again
          </button>
        </div>
      )}

      {/* CURRENT SUBSCRIPTION AND PLANS */}
      {summary && (
        <>
          <section
            className={`overflow-hidden rounded-2xl p-6 sm:p-8 ${
              isPremium
                ? "bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 text-white"
                : "border border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                    isPremium ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Crown size={14} />
                  {isPremium ? "Premium active" : "Free plan"}
                </div>

                <h2 className="mt-4 text-2xl font-bold">
                  {isPremium ? "Your premium membership" : "Upgrade your learning experience"}
                </h2>

                <p className={`mt-2 text-sm ${isPremium ? "text-indigo-100" : "text-slate-500"}`}>
                  {isPremium
                    ? "Unlimited AI doubt clearing with your premium membership."
                    : `${current?.dailyAiQuestionLimit ?? 10} free AI questions per day.`}
                </p>
              </div>

              <Sparkles size={44} className={isPremium ? "text-amber-300" : "text-indigo-400"} />
            </div>

            {subscription && (
              <div
                className={`mt-6 flex flex-wrap items-center gap-3 border-t pt-5 text-sm ${
                  isPremium ? "border-white/20" : "border-slate-200"
                }`}
              >
                <CalendarDays size={18} />
                <span>{isPremium ? "Valid until" : "Previous subscription expired on"}</span>
                <strong>{formatDate(subscription.expiresAt)}</strong>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">
              {isPremium ? "Renew your subscription" : "Choose your plan"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">One-time payments. No automatic renewals.</p>

            {plans.length === 0 ? (
              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No subscription plans are currently available.
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                {plans.map((plan) => (
                  <div
                    key={plan.planId}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <Crown size={24} />
                      </div>

                      {plan.billingPeriod === "yearly" && (
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                          Annual plan
                        </span>
                      )}
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-slate-900">{plan.name}</h3>

                    <div className="mt-4">
                      <span className="text-4xl font-bold tracking-tight text-slate-900">
                        {formatAmount(plan.price)}
                      </span>
                      <span className="ml-2 text-sm text-slate-500">
                        / {plan.billingPeriod === "monthly" ? "month" : "year"}
                      </span>
                    </div>

                    <ul className="my-6 flex-1 space-y-3 text-sm text-slate-600">
                      {[
                        "Unlimited AI doubt clearing",
                        plan.billingPeriod === "monthly"
                          ? "One month of premium access"
                          : "One year of premium access",
                        "Razorpay or wallet payment",
                        "No automatic renewal",
                      ].map((benefit) => (
                        <li key={benefit} className="flex items-start gap-3">
                          <Check size={18} className="shrink-0 text-emerald-600" />
                          {benefit}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={purchaseDisabled}
                      onClick={() => handleSelectPlan(plan)}
                      className={`${PRIMARY_BUTTON} w-full`}
                    >
                      {isPremium ? "Renew plan" : "Get premium"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Renewing an active subscription extends its existing expiry date. Your access
              continues until expiry, even if you choose not to renew.
            </p>
          </section>
        </>
      )}

      {/* PAYMENT HISTORY */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Receipt size={21} className="text-indigo-600" />
            Payment history
          </h2>
        </div>

        {isHistoryLoading && (
          <div className="flex justify-center p-10">
            <Loader2 size={24} className="animate-spin text-indigo-600" />
          </div>
        )}

        {historyError && (
          <div className="p-6 text-sm text-red-600">
            {historyError}
            <button type="button" onClick={refreshData} className="ml-3 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {!isHistoryLoading && !historyError && payments.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">
            No subscription payments yet.
          </div>
        )}

        {!isHistoryLoading && !historyError && payments.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Plan</th>
                    <th className="px-5 py-4">Method</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {payments.map((payment) => (
                    <tr key={payment.paymentId} className="text-slate-700">
                      <td className="whitespace-nowrap px-5 py-4">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="px-5 py-4 capitalize">{payment.billingPeriod}</td>
                      <td className="px-5 py-4 capitalize">{payment.paymentMethod}</td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold">
                        {formatAmount(payment.amount)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${getPaymentStatusStyle(
                            payment,
                          )}`}
                        >
                          {getPaymentStatus(payment)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {payment.paymentMethod === "razorpay" &&
                        (isPendingPayment(payment) || payment.status === "abandoned") ? (
                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              disabled={checkout.isProcessing}
                              onClick={() => {
                                void checkout.reconcilePayment(payment.paymentId, "refresh");
                              }}
                              className="font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
                            >
                              Refresh
                            </button>

                            {isPendingPayment(payment) && (
                              <button
                                type="button"
                                disabled={checkout.isProcessing}
                                onClick={() => {
                                  void checkout.reconcilePayment(payment.paymentId, "cancel");
                                }}
                                className="font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && (pagination.totalPages > 1 || page > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-5">
                <p className="text-sm text-slate-500">
                  Page {page} of {Math.max(pagination.totalPages, 1)}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || checkout.isProcessing}
                    onClick={() => setPage((previous) => previous - 1)}
                    className={SECONDARY_BUTTON}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={page >= pagination.totalPages || checkout.isProcessing}
                    onClick={() => setPage((previous) => previous + 1)}
                    className={SECONDARY_BUTTON}
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* PAYMENT METHOD MODAL */}
      <Modal
        open={selectedPlan !== null}
        onClose={() => setSelectedPlan(null)}
        title="Choose payment method"
        description="Complete your premium subscription purchase."
        width="md"
        theme="light"
        closeDisabled={checkout.isProcessing}
      >
        {selectedPlan && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-indigo-50 p-4">
              <div>
                <p className="font-semibold text-slate-900">{selectedPlan.name}</p>
                <p className="mt-1 text-sm capitalize text-slate-500">
                  {selectedPlan.billingPeriod} subscription
                </p>
              </div>
              <p className="text-xl font-bold text-indigo-700">
                {formatAmount(selectedPlan.price)}
              </p>
            </div>

            <button
              type="button"
              disabled={purchaseDisabled}
              onClick={handleRazorpayPurchase}
              className="flex w-full items-center gap-4 rounded-xl border border-slate-200 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50"
            >
              <div className="rounded-lg bg-indigo-100 p-3 text-indigo-600">
                <CreditCard size={23} />
              </div>
              <div>
                <p className="font-semibold text-slate-900">Pay with Razorpay</p>
                <p className="mt-1 text-xs text-slate-500">
                  UPI, cards and other available payment methods.
                </p>
              </div>
            </button>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-emerald-100 p-3 text-emerald-600">
                  <Wallet size={23} />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Pay with wallet</p>
                  {wallet.isLoading ? (
                    <p className="mt-1 text-xs text-slate-500">Loading wallet balance...</p>
                  ) : (
                    <p className="mt-1 text-sm text-slate-600">
                      Available:{" "}
                      <strong>
                        {wallet.data
                          ? formatAmount(wallet.data.totalAvailableBalance)
                          : "Unavailable"}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {wallet.errorMessage && (
                <p className="mt-3 text-xs text-red-600">{wallet.errorMessage}</p>
              )}

              {!wallet.isLoading && wallet.data && !wallet.canAfford(selectedPlan.price) && (
                <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                  Insufficient wallet balance.
                  <Link
                    to={role === "teacher" ? "/teacher/finance" : "/student/wallet"}
                    className="ml-1 font-semibold underline"
                  >
                    View wallet
                  </Link>
                </div>
              )}

              <button
                type="button"
                disabled={purchaseDisabled || !wallet.canAfford(selectedPlan.price)}
                onClick={handleWalletPurchase}
                className={`${PRIMARY_BUTTON} mt-4 w-full`}
              >
                Pay {formatAmount(selectedPlan.price)} from wallet
              </button>
            </div>

            <p className="text-center text-xs leading-relaxed text-slate-500">
              This is a one-time payment. Your subscription will not renew automatically.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
