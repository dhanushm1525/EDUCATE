import { Subscription } from "../entities/Subscription";

import {
    SubscriptionBillingPeriod,
} from "../entities/SubscriptionPlan";

export interface SubscriptionPeriod {
    startedAt: Date;

    expiresAt: Date;
}

export class SubscriptionPolicy {

    static readonly FREE_DAILY_AI_QUESTION_LIMIT = 10;

    // ============================================
    // VALIDATE SUBSCRIPTION PRICE
    // ============================================

    static isValidPrice(price: number): boolean {
        return Number.isSafeInteger(price) && price > 0;
    }

    // ============================================
    // CHECK PREMIUM ACCESS
    // ============================================

    static isActive(
        subscription: Subscription | null,

        now: Date = new Date(),
    ): boolean {
        if (!subscription) {
            return false;
        }

        return (
            subscription.startedAt.getTime() <= now.getTime() &&
            subscription.expiresAt.getTime() > now.getTime()
        );
    }

    // ============================================
    // CALCULATE SUBSCRIPTION PERIOD
    // ============================================

    static calculatePeriod(
        billingPeriod: SubscriptionBillingPeriod,

        existingSubscription: Subscription | null,

        now: Date = new Date(),
    ): SubscriptionPeriod {
        if (!Number.isFinite(now.getTime())) {
            throw new Error("Invalid subscription activation date");
        }

        let months: number;

        switch (billingPeriod) {
            case SubscriptionBillingPeriod.MONTHLY:
                months = 1;
                break;

            case SubscriptionBillingPeriod.YEARLY:
                months = 12;
                break;

            default:
                throw new Error("Invalid subscription billing period");
        }

        // Extend an active subscription from its
        // existing expiry date.

        if (
            existingSubscription &&
            this.isActive(existingSubscription, now)
        ) {
            return {
                startedAt: new Date(
                    existingSubscription.startedAt.getTime(),
                ),

                expiresAt: this.addCalendarMonths(
                    existingSubscription.expiresAt,

                    months,
                ),
            };
        }

        // First purchase or renewal after expiry.

        return {
            startedAt: new Date(now.getTime()),

            expiresAt: this.addCalendarMonths(
                now,

                months,
            ),
        };
    }

    // ============================================
    // ADD CALENDAR MONTHS SAFELY
    // ============================================

    private static addCalendarMonths(
        date: Date,

        months: number,
    ): Date {
        if (!Number.isFinite(date.getTime())) {
            throw new Error("Invalid subscription date");
        }

        const result = new Date(date.getTime());

        const originalDay = result.getUTCDate();

        // Prevent JavaScript month overflow.

        result.setUTCDate(1);

        result.setUTCMonth(
            result.getUTCMonth() + months,
        );

        const lastDayOfTargetMonth = new Date(
            result.getTime(),
        );

        lastDayOfTargetMonth.setUTCMonth(
            lastDayOfTargetMonth.getUTCMonth() + 1,

            0,
        );

        result.setUTCDate(
            Math.min(
                originalDay,

                lastDayOfTargetMonth.getUTCDate(),
            ),
        );

        return result;
    }
}