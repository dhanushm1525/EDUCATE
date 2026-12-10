import {
    couponRepository,
    couponRedemptionRepository,
    courseRepository,
    enrollmentRepository,
} from "./repositoryDependencies";

// Services

import { PaidCourseEligibilityService } from "../../application/services/PaidCourseEligibilityService";

import { CouponEligibilityService } from "../../application/services/CouponEligibilityService";

// Use cases

import { CreateCouponUseCase } from "../../application/use-cases/coupon/CreateCouponUseCase";

import { GetCouponsUseCase } from "../../application/use-cases/coupon/GetCouponsUseCase";

import { GetCouponDetailsUseCase } from "../../application/use-cases/coupon/GetCouponDetailsUseCase";

import { UpdateCouponUseCase } from "../../application/use-cases/coupon/UpdateCouponUseCase";

import { UpdateCouponStatusUseCase } from "../../application/use-cases/coupon/UpdateCouponStatusUseCase";

import { GetCouponRedemptionsUseCase } from "../../application/use-cases/coupon/GetCouponRedemptionsUseCase";

import { ValidateCouponUseCase } from "../../application/use-cases/coupon/ValidateCouponUseCase";

import { GetAvailableCouponsUseCase } from "../../application/use-cases/coupon/GetAvailableCouponsUseCase";

// Controllers

import { CreateCouponController } from "../../presentation/controllers/coupon/CreateCouponController";

import { GetCouponsController } from "../../presentation/controllers/coupon/GetCouponsController";

import { GetCouponDetailsController } from "../../presentation/controllers/coupon/GetCouponDetailsController";

import { UpdateCouponController } from "../../presentation/controllers/coupon/UpdateCouponController";

import { UpdateCouponStatusController } from "../../presentation/controllers/coupon/UpdateCouponStatusController";

import { GetCouponRedemptionsController } from "../../presentation/controllers/coupon/GetCouponRedemptionsController";

import { ValidateCouponController } from "../../presentation/controllers/coupon/ValidateCouponController";

import { GetAvailableCouponsController } from "../../presentation/controllers/coupon/GetAvailableCouponsController";

// ==================== SERVICES ====================

export const paidCourseEligibilityService =
    new PaidCourseEligibilityService(
        courseRepository,
        enrollmentRepository,
    );

export const couponEligibilityService =
    new CouponEligibilityService(
        couponRepository,
        couponRedemptionRepository,
    );

// ==================== USE CASES ====================

const createCouponUseCase =
    new CreateCouponUseCase(
        couponRepository,
        courseRepository,
    );

const getCouponsUseCase =
    new GetCouponsUseCase(
        couponRepository,
    );

const getCouponDetailsUseCase =
    new GetCouponDetailsUseCase(
        couponRepository,
    );

const updateCouponUseCase =
    new UpdateCouponUseCase(
        couponRepository,
        courseRepository,
    );

const updateCouponStatusUseCase =
    new UpdateCouponStatusUseCase(
        couponRepository,
    );

const getCouponRedemptionsUseCase =
    new GetCouponRedemptionsUseCase(
        couponRepository,
        couponRedemptionRepository,
    );

const validateCouponUseCase =
    new ValidateCouponUseCase(
        paidCourseEligibilityService,
        couponEligibilityService,
    );

const getAvailableCouponsUseCase =
    new GetAvailableCouponsUseCase(
        paidCourseEligibilityService,
        couponEligibilityService,
    );

// ==================== CONTROLLERS ====================

export const createCouponController =
    new CreateCouponController(
        createCouponUseCase,
    );

export const getCouponsController =
    new GetCouponsController(
        getCouponsUseCase,
    );

export const getCouponDetailsController =
    new GetCouponDetailsController(
        getCouponDetailsUseCase,
    );

export const updateCouponController =
    new UpdateCouponController(
        updateCouponUseCase,
    );

export const updateCouponStatusController =
    new UpdateCouponStatusController(
        updateCouponStatusUseCase,
    );

export const getCouponRedemptionsController =
    new GetCouponRedemptionsController(
        getCouponRedemptionsUseCase,
    );

export const validateCouponController =
    new ValidateCouponController(
        validateCouponUseCase,
    );

export const getAvailableCouponsController =
    new GetAvailableCouponsController(
        getAvailableCouponsUseCase,
    );