import {
    useRef,
    useState,
    type FormEvent,
} from "react";

import type {
    CouponRecord,
    CreateCouponInput,
    UpdateCouponInput,
} from "../types/coupon";

import type {
    CouponFormValues,
    CouponFormErrors,
    CouponFormFieldChange,
} from "../types/couponForm";

import {
    createDefaultCouponFormValues,
    toCouponFormValues,
    toCreateCouponInput,
    toUpdateCouponInput,
} from "../utils/couponFormMapper";

import {
    validateCouponForm,
} from "../utils/couponFormValidation";

interface UseCouponFormOptions {
    coupon?: CouponRecord;

    onCreate: (
        input: CreateCouponInput,
    ) => Promise<boolean>;

    onUpdate: (
        couponId: string,
        input: UpdateCouponInput,
    ) => Promise<boolean>;

    onSuccess: () => void;
}

export function useCouponForm({
    coupon,
    onCreate,
    onUpdate,
    onSuccess,
}: UseCouponFormOptions) {
    // ============================================
    // FORM STATE
    // ============================================

    const [values, setValues] =
        useState<CouponFormValues>(() =>
            coupon
                ? toCouponFormValues(coupon)
                : createDefaultCouponFormValues(Date.now()),
        );

    const [errors, setErrors] =
        useState<CouponFormErrors>({});

    const [formError, setFormError] = useState("");

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const submissionLockRef = useRef(false);

    const isEditMode = coupon !== undefined;

    // ============================================
    // FIELD CHANGE
    // ============================================

    const changeField: CouponFormFieldChange = (
        field,
        value,
    ) => {
        setValues((current) => ({
            ...current,
            [field]: value,
        }));

        setErrors((current) => ({
            ...current,
            [field]: undefined,
        }));

        setFormError("");
    };

    // ============================================
    // COURSE SELECTION
    // ============================================

    const toggleCourse = (courseId: string): void => {
        const normalizedId = courseId.toLowerCase();

        setValues((current) => {
            const selected =
                current.applicableCourseIds.includes(
                    normalizedId,
                );

            if (selected) {
                return {
                    ...current,

                    applicableCourseIds:
                        current.applicableCourseIds.filter(
                            (id) => id !== normalizedId,
                        ),
                };
            }

            if (current.applicableCourseIds.length >= 100) {
                return current;
            }

            return {
                ...current,

                applicableCourseIds: [
                    ...current.applicableCourseIds,
                    normalizedId,
                ],
            };
        });

        setErrors((current) => ({
            ...current,
            applicableCourseIds: undefined,
        }));

        setFormError("");
    };

    // ============================================
    // FORM SUBMISSION
    // ============================================

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> => {
        event.preventDefault();

        if (submissionLockRef.current) {
            return;
        }

        setFormError("");

        const validationErrors = validateCouponForm(
            values,
            Date.now(),
            coupon,
        );

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        submissionLockRef.current = true;

        setIsSubmitting(true);

        let success = false;

        try {
            if (coupon) {
                const input = toUpdateCouponInput(
                    values,
                    coupon,
                );

                if (Object.keys(input).length === 0) {
                    setFormError("No changes to save");
                    return;
                }

                success = await onUpdate(
                    coupon.couponId,
                    input,
                );
            } else {
                const input = toCreateCouponInput(values);

                success = await onCreate(input);
            }

            if (!success) {
                setFormError(
                    "Unable to save coupon. Please review the error and try again.",
                );
            }
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Unable to save coupon",
            );
        } finally {
            submissionLockRef.current = false;

            setIsSubmitting(false);
        }

        if (success) {
            onSuccess();
        }
    };

    // ============================================
    // RETURN FORM STATE
    // ============================================

    return {
        values,
        errors,
        formError,

        isEditMode,
        isSubmitting,

        changeField,
        toggleCourse,
        handleSubmit,
    };
}