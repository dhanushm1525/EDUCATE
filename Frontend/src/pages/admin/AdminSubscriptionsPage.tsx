import { useEffect, useState, type FormEvent } from "react";

import {
  Crown,
  CalendarDays,
  CalendarRange,
  Check,
  Save,
  RefreshCw,
  Loader2,
  AlertCircle,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Modal } from "../../components/common/ui/Modal";

import { subscriptionService } from "../../services/subscription.service";

import { useToastStore } from "../../store/toastStore";

import { getApiErrorMessage } from "../../utils/apiError";

import type {
  SubscriptionPlan,
  SubscriptionBillingPeriod,
  SaveSubscriptionPlanInput,
  AdminSubscriptionsResult,
  SubscriptionStatusFilter,
} from "../../types/subscription";

// ============================================
// CONSTANTS
// ============================================

const PLAN_CONFIG = [
  {
    billingPeriod: "monthly",
    name: "Monthly Premium",
    duration: "1 month",
    icon: CalendarDays,
  },
  {
    billingPeriod: "yearly",
    name: "Yearly Premium",
    duration: "1 year",
    icon: CalendarRange,
  },
] as const;

const PAGE_SIZE = 10;

const STATUS_OPTIONS: {
  value: SubscriptionStatusFilter;
  label: string;
}[] = [
  {
    value: "all",
    label: "All Subscribers",
  },
  {
    value: "active",
    label: "Active",
  },
  {
    value: "expired",
    label: "Expired",
  },
];

// ============================================
// PRICE AND DATE UTILITIES
// ============================================

function convertToPaise(value: string): number | null {
  const normalized = value.trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");

  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return null;
  }

  return amount;
}

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount / 100);
}

function toPriceInput(amount: number): string {
  const rupees = Math.floor(amount / 100);

  const paise = String(amount % 100).padStart(2, "0");

  return `${rupees}.${paise}`;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ============================================
// SHARED LOADING STATE
// ============================================

function SubscriptionLoadingState({ message }: { message: string }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-3 p-8 text-slate-400">
      <Loader2 size={28} className="animate-spin text-indigo-400" />

      <p className="text-sm">{message}</p>
    </div>
  );
}

// ============================================
// SHARED ERROR STATE
// ============================================

function SubscriptionErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-52 flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <AlertCircle size={30} className="text-red-400" />

      <p className="text-sm text-red-300">{message}</p>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white transition hover:bg-slate-700"
      >
        <RefreshCw size={16} />
        Try Again
      </button>
    </div>
  );
}

// ============================================
// SUBSCRIPTION PLAN CARD PROPS
// ============================================

interface SubscriptionPlanCardProps {
  billingPeriod: SubscriptionBillingPeriod;

  plan?: SubscriptionPlan;

  onSaved: (plan: SubscriptionPlan) => void;
}

// ============================================
// SUBSCRIPTION PLAN CARD
// ============================================

function SubscriptionPlanCard({ billingPeriod, plan, onSaved }: SubscriptionPlanCardProps) {
  const config = billingPeriod === "monthly" ? PLAN_CONFIG[0] : PLAN_CONFIG[1];

  const Icon = config.icon;

  const addToast = useToastStore((state) => state.addToast);

  const [price, setPrice] = useState(plan ? toPriceInput(plan.price) : "");

  const [isActive, setIsActive] = useState(plan?.isActive ?? false);

  const [isSaving, setIsSaving] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pendingSave, setPendingSave] = useState<SaveSubscriptionPlanInput | null>(null);

  const parsedPrice = convertToPaise(price);

  const hasChanges = !plan || parsedPrice !== plan.price || isActive !== plan.isActive;

  // ============================================
  // VALIDATE FORM
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (isSaving || !hasChanges) {
      return;
    }

    setErrorMessage(null);

    if (parsedPrice === null) {
      setErrorMessage("Enter a positive price with at most two decimal places.");

      return;
    }

    setPendingSave({
      price: parsedPrice,
      isActive,
    });
  };

  // ============================================
  // SAVE PLAN
  // ============================================

  const handleConfirmSave = async (): Promise<void> => {
    if (!pendingSave || isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      const savedPlan = await subscriptionService.savePlan(billingPeriod, pendingSave);

      setPrice(toPriceInput(savedPlan.price));

      setIsActive(savedPlan.isActive);

      setPendingSave(null);

      onSaved(savedPlan);

      addToast(`${config.name} saved successfully`, "success");
    } catch (error) {
      addToast(getApiErrorMessage(error), "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-col rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6"
      >
        {/* PLAN HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Icon size={23} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">{config.name}</h2>

              <p className="mt-1 text-sm text-slate-400">Premium access for {config.duration}</p>
            </div>
          </div>

          <span
            className={`
              shrink-0 rounded-full px-3 py-1
              text-xs font-medium
              ${
                !plan
                  ? "bg-slate-800 text-slate-400"
                  : plan.isActive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-amber-500/10 text-amber-400"
              }
            `}
          >
            {!plan ? "Not configured" : plan.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        {/* CURRENT PRICE */}

        <div className="mt-7">
          <p className="text-sm text-slate-400">Current price</p>

          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="break-all text-3xl font-bold text-white">
              {plan ? formatPrice(plan.price) : "—"}
            </span>

            {plan && (
              <span className="text-sm text-slate-500">
                / {billingPeriod === "monthly" ? "month" : "year"}
              </span>
            )}
          </div>
        </div>

        {/* PREMIUM BENEFIT */}

        <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
          <Check size={17} className="shrink-0 text-emerald-400" />
          Unlimited AI doubt clearing
        </div>

        <div className="my-6 border-t border-slate-800" />

        {/* PRICE INPUT */}

        <label
          htmlFor={`${billingPeriod}-price`}
          className="mb-2 text-sm font-medium text-slate-200"
        >
          Subscription price (INR)
        </label>

        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">₹</span>

          <input
            id={`${billingPeriod}-price`}
            type="text"
            inputMode="decimal"
            value={price}
            disabled={isSaving}
            placeholder="0.00"
            onChange={(event) => {
              setPrice(event.target.value);
              setErrorMessage(null);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-9 pr-4 text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
          />
        </div>

        {errorMessage && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {errorMessage}
          </p>
        )}

        {/* PLAN AVAILABILITY */}

        <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-800 p-4">
          <div>
            <span className="text-sm font-medium text-white">Enable this plan</span>

            <p className="mt-1 text-xs text-slate-400">
              Make this plan available for new purchases.
            </p>
          </div>

          <input
            type="checkbox"
            checked={isActive}
            disabled={isSaving}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-5 w-5 shrink-0 cursor-pointer accent-indigo-500"
          />
        </label>

        {/* SAVE BUTTON */}

        <button
          type="submit"
          disabled={!hasChanges || isSaving}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}

          {isSaving ? "Saving..." : plan ? "Save Changes" : "Create Plan"}
        </button>
      </form>

      {/* SAVE CONFIRMATION MODAL */}

      <Modal
        open={pendingSave !== null}
        onClose={() => setPendingSave(null)}
        title={`Save ${config.name}`}
        description="Review the subscription plan settings before saving."
        theme="dark"
        width="sm"
        closeDisabled={isSaving}
      >
        {pendingSave && (
          <>
            <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/50 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Plan</span>

                <span className="text-right font-medium text-white">{config.name}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">New price</span>

                <span className="break-all text-right font-semibold text-white">
                  {formatPrice(pendingSave.price)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Availability</span>

                <span className={pendingSave.isActive ? "text-emerald-400" : "text-amber-400"}>
                  {pendingSave.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-400">
              These settings apply to future purchases and renewals. Existing subscription expiry
              dates will not change.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setPendingSave(null)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleConfirmSave()}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                {isSaving && <Loader2 size={16} className="animate-spin" />}

                {isSaving ? "Saving..." : "Confirm"}
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

// ============================================
// SUBSCRIBER REQUEST STATE
// ============================================

interface SubscriberRequestState {
  requestKey: string;

  result: AdminSubscriptionsResult | null;

  errorMessage: string | null;
}

// ============================================
// ADMIN SUBSCRIBER LIST
// ============================================

function AdminSubscriberList() {
  const [status, setStatus] = useState<SubscriptionStatusFilter>("all");

  const [page, setPage] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  const [requestState, setRequestState] = useState<SubscriberRequestState | null>(null);

  const requestKey = `${status}:${page}:${reloadKey}`;

  const currentRequest = requestState?.requestKey === requestKey ? requestState : null;

  const isLoading = currentRequest === null;

  const errorMessage = currentRequest?.errorMessage ?? null;

  const subscribers = currentRequest?.result?.subscriptions ?? [];

  const pagination = currentRequest?.result?.pagination;

  // ============================================
  // FETCH SUBSCRIBERS
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadSubscribers = async (): Promise<void> => {
      try {
        const result = await subscriptionService.getAllSubscriptions({
          page,

          limit: PAGE_SIZE,

          status,
        });

        if (!cancelled) {
          setRequestState({
            requestKey,
            result,
            errorMessage: null,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setRequestState({
            requestKey,
            result: null,
            errorMessage: getApiErrorMessage(error),
          });
        }
      }
    };

    void loadSubscribers();

    return () => {
      cancelled = true;
    };
  }, [page, status, requestKey]);

  // ============================================
  // STATUS FILTER
  // ============================================

  const handleStatusChange = (nextStatus: SubscriptionStatusFilter): void => {
    setStatus(nextStatus);

    setPage(1);
  };

  const refresh = (): void => {
    setReloadKey((current) => current + 1);
  };

  return (
    <section className="min-w-0 space-y-5">
      {/* SECTION HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
            <Users size={21} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Subscribers</h2>

            <p className="mt-1 text-sm text-slate-400">View and monitor learner subscriptions.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
        {/* FILTER BAR */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-4 sm:p-5">
          <div>
            <p className="text-sm text-slate-400">
              {status === "all"
                ? "Total subscribers"
                : status === "active"
                  ? "Active subscribers"
                  : "Expired subscribers"}
            </p>

            <p className="mt-1 text-2xl font-semibold text-white">{pagination?.total ?? "—"}</p>
          </div>

          <select
            aria-label="Filter subscribers by status"
            value={status}
            onChange={(event) => handleStatusChange(event.target.value as SubscriptionStatusFilter)}
            className="min-w-44 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-200 outline-none transition focus:border-indigo-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* LOADING STATE */}

        {isLoading && <SubscriptionLoadingState message="Loading subscribers..." />}

        {/* ERROR STATE */}

        {!isLoading && errorMessage && (
          <SubscriptionErrorState message={errorMessage} onRetry={refresh} />
        )}

        {/* EMPTY STATE */}

        {!isLoading && !errorMessage && subscribers.length === 0 && (
          <div className="flex min-h-52 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-slate-400">
              <Users size={26} />
            </div>

            <h3 className="mt-4 font-medium text-white">No subscribers found</h3>

            <p className="mt-2 text-sm text-slate-400">
              {status === "all"
                ? "Subscription purchases will appear here."
                : "No subscribers match the selected status."}
            </p>

            {status !== "all" && (
              <button
                type="button"
                onClick={() => handleStatusChange("all")}
                className="mt-4 rounded-lg bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-400 hover:bg-indigo-500/20"
              >
                Show All Subscribers
              </button>
            )}
          </div>
        )}

        {/* SUBSCRIBER TABLE */}

        {!isLoading && !errorMessage && subscribers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-slate-900/60">
                <tr className="border-b border-slate-800 text-xs font-medium uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-4">Learner</th>

                  <th className="px-5 py-4">Latest Plan</th>

                  <th className="px-5 py-4">Started On</th>

                  <th className="px-5 py-4">Expires On</th>

                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {subscribers.map((subscriber) => (
                  <tr
                    key={subscriber.subscriptionId}
                    className="text-sm transition hover:bg-slate-800/40"
                  >
                    {/* LEARNER */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 font-semibold text-indigo-400">
                          {(subscriber.learnerName ?? "U").trim().charAt(0).toUpperCase() || "U"}
                        </div>

                        <div>
                          <p className="font-medium text-white">
                            {subscriber.learnerName ?? "Unknown learner"}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {subscriber.learnerEmail ?? "Email unavailable"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* PLAN */}

                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-200">
                        {subscriber.latestPlanName ?? "Subscription"}
                      </p>

                      {subscriber.billingPeriod && (
                        <p className="mt-1 text-xs capitalize text-slate-400">
                          {subscriber.billingPeriod}
                        </p>
                      )}
                    </td>

                    {/* START DATE */}

                    <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                      {formatDate(subscriber.startedAt)}
                    </td>

                    {/* EXPIRY DATE */}

                    <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                      {formatDate(subscriber.expiresAt)}
                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">
                      <span
                        className={`
                            inline-flex items-center
                            gap-1.5 rounded-full
                            px-3 py-1 text-xs font-medium
                            ${
                              subscriber.isPremium
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-slate-800 text-slate-400"
                            }
                          `}
                      >
                        <span
                          className={`
                              h-1.5 w-1.5 rounded-full
                              ${subscriber.isPremium ? "bg-emerald-400" : "bg-slate-500"}
                            `}
                        />

                        {subscriber.isPremium ? "Active" : "Expired"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}

        {!isLoading && !errorMessage && pagination && (pagination.totalPages > 1 || page > 1) && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 p-4 sm:p-5">
            <p className="text-sm text-slate-400">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================
// ADMIN SUBSCRIPTIONS PAGE
// ============================================

export default function AdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  // ============================================
  // LOAD SUBSCRIPTION PLANS
  // ============================================

  useEffect(() => {
    let cancelled = false;

    const loadPlans = async (): Promise<void> => {
      try {
        const result = await subscriptionService.getAllPlans();

        if (!cancelled) {
          setPlans(result);

          setErrorMessage(null);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(getApiErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPlans();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // ============================================
  // UPDATE SAVED PLAN
  // ============================================

  const handlePlanSaved = (savedPlan: SubscriptionPlan): void => {
    setPlans((currentPlans) => [
      ...currentPlans.filter((item) => item.billingPeriod !== savedPlan.billingPeriod),

      savedPlan,
    ]);
  };

  // ============================================
  // RETRY LOADING PLANS
  // ============================================

  const retry = (): void => {
    setIsLoading(true);

    setErrorMessage(null);

    setReloadKey((current) => current + 1);
  };

  return (
    <div className="min-w-0 space-y-8 p-4 sm:p-6 xl:p-8">
      {/* PAGE HEADER */}

      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
          <Crown size={25} />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Subscription Management</h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage premium plans and learner subscriptions.
          </p>
        </div>
      </div>

      {/* SUBSCRIPTION PLANS */}

      <section>
        <h2 className="text-lg font-semibold text-white">Subscription Plans</h2>

        {isLoading && (
          <div className="mt-5 rounded-xl border border-slate-800">
            <SubscriptionLoadingState message="Loading subscription plans..." />
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5">
            <SubscriptionErrorState message={errorMessage} onRetry={retry} />
          </div>
        )}

        {!isLoading && !errorMessage && (
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
            {PLAN_CONFIG.map((config) => {
              const plan = plans.find((item) => item.billingPeriod === config.billingPeriod);

              return (
                <SubscriptionPlanCard
                  key={config.billingPeriod}
                  billingPeriod={config.billingPeriod}
                  plan={plan}
                  onSaved={handlePlanSaved}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* SUBSCRIBER LIST */}

      <AdminSubscriberList />
    </div>
  );
}
