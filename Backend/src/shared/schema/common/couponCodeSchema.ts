import { z } from "zod";

export const couponCodeSchema = z
    .string()
    .trim()
    .toUpperCase()
    .regex(
        /^[A-Z0-9_-]{3,30}$/,
        "Coupon code must contain 3 to 30 letters, numbers, underscores or hyphens",
    );