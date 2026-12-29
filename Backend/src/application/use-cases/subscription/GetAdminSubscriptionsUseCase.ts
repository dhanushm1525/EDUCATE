import {
    IGetAdminSubscriptionsUseCase,
    GetAdminSubscriptionsInput,
    AdminSubscriptionsResult,
} from "../../interfaces/subscription/IGetAdminSubscriptionsUseCase";

import {
    ISubscriptionRepository,
    SubscriptionStatusFilter,
} from "../../../domain/repositories/subscriptionRepositories/ISubscriptionRepository";

import { ISubscriptionPlanRepository } from "../../../domain/repositories/subscriptionRepositories/ISubscriptionPlanRepository";

import { IUserRepository } from "../../../domain/repositories/userRepositories/IUserRepository";

import { SubscriptionPolicy } from "../../../domain/policies/SubscriptionPolicy";

import { AppError } from "../../../shared/errors/AppError";

import { HttpStatusCode } from "../../../shared/enums/HttpStatusCode";

// ============================================
// GET ADMIN SUBSCRIPTIONS USE CASE
// ============================================

export class GetAdminSubscriptionsUseCase
    implements IGetAdminSubscriptionsUseCase {
    constructor(
        private readonly _subscriptionRepository:
            ISubscriptionRepository,

        private readonly _subscriptionPlanRepository:
            ISubscriptionPlanRepository,

        private readonly _userRepository:
            IUserRepository,
    ) { }

    async execute(
        input: GetAdminSubscriptionsInput,
    ): Promise<AdminSubscriptionsResult> {
        // ============================================
        // VALIDATE PAGINATION
        // ============================================

        if (
            !Number.isSafeInteger(input.page) ||
            input.page < 1 ||
            input.page > 100_000 ||
            !Number.isSafeInteger(input.limit) ||
            input.limit < 1 ||
            input.limit > 100
        ) {
            throw new AppError(
                "Invalid subscription pagination",

                HttpStatusCode.BAD_REQUEST,
            );
        }

        // ============================================
        // VALIDATE STATUS FILTER
        // ============================================

        let status:
            SubscriptionStatusFilter | undefined;

        if (
            input.status !== undefined &&
            input.status !== "all"
        ) {
            if (
                input.status !== "active" &&
                input.status !== "expired"
            ) {
                throw new AppError(
                    "Invalid subscription status filter",

                    HttpStatusCode.BAD_REQUEST,
                );
            }

            status = input.status;
        }

        const now = new Date();

        // ============================================
        // RETRIEVE SUBSCRIPTIONS
        // ============================================

        const result =
            await this._subscriptionRepository.findAll({
                page: input.page,

                limit: input.limit,

                status,

                now,
            });

        // ============================================
        // RETRIEVE LEARNER AND PLAN DETAILS
        // ============================================

        const userIds = [
            ...new Set(
                result.subscriptions.map(
                    (subscription) =>
                        subscription.userId,
                ),
            ),
        ];

        const [users, plans] =
            await Promise.all([
                userIds.length > 0
                    ? this._userRepository.findByIds(
                        userIds,
                    )
                    : Promise.resolve([]),

                this._subscriptionPlanRepository.findAll(),
            ]);

        // ============================================
        // PREPARE LOOKUP MAPS
        // ============================================

        const usersById = new Map(
            users.map((user) => [
                user.id,

                user,
            ]),
        );

        const plansById = new Map(
            plans.map((plan) => [
                plan.planId,

                plan,
            ]),
        );

        // ============================================
        // PREPARE SUBSCRIPTION RESPONSE
        // ============================================

        const subscriptions =
            result.subscriptions.map(
                (subscription) => {
                    const user =
                        usersById.get(
                            subscription.userId,
                        );

                    const plan =
                        plansById.get(
                            subscription.latestPlanId,
                        );

                    return {
                        ...subscription,

                        learnerName: user
                            ? `${user.firstName} ${user.lastName}`.trim()
                            : null,

                        learnerEmail:
                            user?.email ?? null,

                        latestPlanName:
                            plan?.name ?? null,

                        billingPeriod:
                            plan?.billingPeriod ?? null,

                        isPremium:
                            SubscriptionPolicy.isActive(
                                subscription,

                                now,
                            ),
                    };
                },
            );

        // ============================================
        // RETURN PAGINATED RESULT
        // ============================================

        return {
            subscriptions,

            pagination: {
                page: input.page,

                limit: input.limit,

                total: result.total,

                totalPages: Math.ceil(
                    result.total / input.limit,
                ),
            },
        };
    }
}