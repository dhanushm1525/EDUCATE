import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { usePublishedCourse } from "../../hooks/usePublishedCourse";
import { useCouponCheckout } from "../../hooks/useCouponCheckout";
import { useAvailableCoupons } from "../../hooks/useAvailableCoupons";
import { useWalletPurchaseBalance } from "../../hooks/useWalletPurchaseBalance";
import CourseDetailsContent from "../../components/course/CourseDetailsContent";
import CoursePaymentMethodModal from "../../components/course/CoursePaymentMethodModal";
import { enrollmentService } from "../../services/enrollment.service";
import { paymentService } from "../../services/payment.service";
import { useAuthStore } from "../../store/authStore";
import { useWishlistStore } from "../../store/wishlistStore";
import { getApiErrorMessage } from "../../utils/apiError";
import { loadRazorpayCheckout } from "../../utils/razorpay";
import { rupeesToPaise, formatCouponAmount } from "../../utils/coupon";
import type { CouponCheckoutProps } from "../../types/couponCheckout";
import type { PaymentMethod } from "../../types/payment";

// ============================================
// WALLET CHECKOUT REQUEST
// ============================================

interface WalletCheckoutRequest {
  key: string;
  requestId: string;
}

export default function CourseDetailsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const { course, isLoading, errorMessage } = usePublishedCourse(courseId);

  // ============================================
  // AUTHENTICATION
  // ============================================

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  const courseTeacherId = course?.teacherId;
  const isOwnCourse = Boolean(user && courseTeacherId === user.id);
  const isLearner = user?.role === "student" || user?.role === "teacher";
  const learningRoute =
    user?.role === "teacher" ? `/teacher/learn/${courseId}` : `/student/courses/${courseId}/learn`;

  // ============================================
  // ENROLLMENT STATE
  // ============================================

  const [enrolledCourseKey, setEnrolledCourseKey] = useState<string | null>(null);
  const [checkedEnrollmentKey, setCheckedEnrollmentKey] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);

  const checkoutLockRef = useRef(false);

  const enrollmentKey =
    isAuthenticated && isLearner && user?.id && courseId && !isOwnCourse
      ? `${user.id}:${courseId}`
      : null;

  const isEnrolled = Boolean(enrollmentKey && enrolledCourseKey === enrollmentKey);
  const checkingEnrollment = Boolean(enrollmentKey && checkedEnrollmentKey !== enrollmentKey);

  // ============================================
  // PAYMENT METHOD MODAL
  // ============================================

  const [paymentModalKey, setPaymentModalKey] = useState<string | null>(null);
  const walletCheckoutRequestRef = useRef<WalletCheckoutRequest | null>(null);

  // ============================================
  // COUPON ELIGIBILITY
  // ============================================

  const canUseCoupon = Boolean(
    isAuthenticated &&
    isLearner &&
    user?.id &&
    courseId &&
    course &&
    course.courseId === courseId &&
    course.finalPrice > 0 &&
    !isOwnCourse &&
    !isEnrolled &&
    !checkingEnrollment,
  );

  const originalAmount = rupeesToPaise(course?.finalPrice ?? 0);

  const showPaymentModal = Boolean(
    canUseCoupon && enrollmentKey && paymentModalKey === enrollmentKey,
  );

  // ============================================
  // COUPON CHECKOUT
  // ============================================

  const couponCheckout = useCouponCheckout({
    courseId,
    userId: user?.id,
    enabled: canUseCoupon,
    disabled: enrolling || showPaymentModal,
    originalAmount,
  });

  // ============================================
  // AVAILABLE COUPONS
  // ============================================

  const availableCoupons = useAvailableCoupons({
    courseId,
    userId: user?.id,
    enabled: canUseCoupon,
  });

  // ============================================
  // WALLET PURCHASE BALANCE
  // ============================================

  const walletBalance = useWalletPurchaseBalance(showPaymentModal);
  const payableAmount = couponCheckout.appliedCoupon?.finalAmount ?? originalAmount;

  // ============================================
  // APPLY DISCOVERED COUPON
  // ============================================

  const handleApplyAvailableCoupon = async (couponCode: string): Promise<void> => {
    if (
      !canUseCoupon ||
      enrolling ||
      showPaymentModal ||
      checkoutLockRef.current ||
      couponCheckout.isApplying ||
      couponCheckout.appliedCoupon
    ) {
      return;
    }

    const isAvailable = availableCoupons.coupons.some((coupon) => coupon.couponCode === couponCode);

    if (!isAvailable) {
      availableCoupons.refresh();
      return;
    }

    const applied = await couponCheckout.applyCoupon(couponCode);

    if (!applied) {
      availableCoupons.refresh();
    }
  };

  // ============================================
  // REMOVE APPLIED COUPON
  // ============================================

  const handleRemoveCoupon = (): void => {
    if (enrolling || showPaymentModal || checkoutLockRef.current) {
      return;
    }

    couponCheckout.removeCoupon();
    availableCoupons.refresh();
  };

  // ============================================
  // COUPON PRESENTATION PROPS
  // ============================================

  const couponCheckoutProps: CouponCheckoutProps | undefined = canUseCoupon
    ? {
        couponCode: couponCheckout.couponCode,
        appliedCoupon: couponCheckout.appliedCoupon,
        isApplying: couponCheckout.isApplying,
        errorMessage: couponCheckout.errorMessage,
        onCodeChange: couponCheckout.changeCouponCode,
        onApply: () => {
          if (checkoutLockRef.current || showPaymentModal) {
            return;
          }

          void couponCheckout.applyCoupon();
        },
        onRemove: handleRemoveCoupon,
        discovery: {
          coupons: availableCoupons.coupons,
          isLoading: availableCoupons.isLoading,
          errorMessage: availableCoupons.errorMessage,
          onApply: (couponCode: string) => {
            void handleApplyAvailableCoupon(couponCode);
          },
          onRetry: availableCoupons.refresh,
        },
      }
    : undefined;

  // ============================================
  // CHECK EXISTING ENROLLMENT
  // ============================================

  useEffect(() => {
    let isMounted = true;

    const checkEnrollment = async (): Promise<void> => {
      setEnrollmentError(null);

      if (!enrollmentKey || !courseId) {
        setEnrolledCourseKey(null);
        setCheckedEnrollmentKey(null);
        return;
      }

      setEnrolledCourseKey(null);
      setCheckedEnrollmentKey(null);

      try {
        const enrolledCourses = await enrollmentService.getMyCourses();

        if (!isMounted) {
          return;
        }

        const alreadyEnrolled = enrolledCourses.some((item) => item.course.courseId === courseId);
        setEnrolledCourseKey(alreadyEnrolled ? enrollmentKey : null);
      } catch (error: unknown) {
        if (isMounted) {
          setEnrolledCourseKey(null);
          setEnrollmentError(getApiErrorMessage(error));
        }
      } finally {
        if (isMounted) {
          setCheckedEnrollmentKey(enrollmentKey);
        }
      }
    };

    void checkEnrollment();

    return () => {
      isMounted = false;
    };
  }, [courseId, enrollmentKey]);

  // ============================================
  // CLOSE PAYMENT METHOD MODAL
  // ============================================

  const handleClosePaymentModal = (): void => {
    if (enrolling || checkoutLockRef.current) {
      return;
    }

    setPaymentModalKey(null);
  };

  // ============================================
  // COURSE ENROLLMENT AND PAYMENT
  // ============================================

  const handleEnroll = async (paymentMethod?: PaymentMethod): Promise<void> => {
    if (!courseId || !course) {
      return;
    }

    if (course.courseId !== courseId) {
      return;
    }

    if (user?.id === course.teacherId) {
      return;
    }

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (!isLearner || !enrollmentKey) {
      setEnrollmentError("Only students and teachers can enroll in courses.");
      return;
    }

    if (
      isEnrolled ||
      enrolling ||
      checkingEnrollment ||
      couponCheckout.isApplying ||
      checkoutLockRef.current
    ) {
      return;
    }

    // ==========================================
    // SHOW PAYMENT METHOD SELECTION
    // ==========================================

    if (course.finalPrice > 0 && !paymentMethod) {
      setEnrollmentError(null);
      setPaymentModalKey(enrollmentKey);
      return;
    }

    // ==========================================
    // VALIDATE WALLET CHECKOUT
    // ==========================================

    if (
      paymentMethod === "wallet" &&
      (!showPaymentModal || !walletBalance.canAfford(payableAmount))
    ) {
      return;
    }

    // ==========================================
    // LOCK CHECKOUT
    // ==========================================

    checkoutLockRef.current = true;
    setEnrolling(true);
    setEnrollmentError(null);

    const releaseCheckout = (): void => {
      checkoutLockRef.current = false;
      setEnrolling(false);
    };

    // ==========================================
    // COMPLETE SUCCESSFUL ENROLLMENT
    // ==========================================

    const completeEnrollment = (): void => {
      setEnrolledCourseKey(enrollmentKey);
      setCheckedEnrollmentKey(enrollmentKey);
      setPaymentModalKey(null);
      couponCheckout.resetCoupon();
      walletCheckoutRequestRef.current = null;

      if (user?.id) {
        useWishlistStore.getState().removeEnrolledCourse(user.id, courseId);
      }

      navigate(learningRoute);
    };

    // ==========================================
    // PAID COURSE
    // ==========================================

    if (course.finalPrice > 0) {
      const appliedCoupon = canUseCoupon ? couponCheckout.appliedCoupon : null;
      const expectedAmount = appliedCoupon?.finalAmount ?? rupeesToPaise(course.finalPrice);

      // ========================================
      // WALLET PAYMENT
      // ========================================

      if (paymentMethod === "wallet") {
        try {
          if (!Number.isSafeInteger(expectedAmount) || expectedAmount < 100) {
            setEnrollmentError("Invalid payable amount. Please refresh the course.");
            return;
          }

          // ====================================
          // STABLE PAYMENT REQUEST ID
          // ====================================

          const requestKey = JSON.stringify([
            enrollmentKey,
            expectedAmount,
            appliedCoupon?.couponCode ?? null,
          ]);

          let walletRequest = walletCheckoutRequestRef.current;

          if (!walletRequest || walletRequest.key !== requestKey) {
            walletRequest = {
              key: requestKey,
              requestId: crypto.randomUUID(),
            };

            walletCheckoutRequestRef.current = walletRequest;
          }

          // ====================================
          // EXECUTE WALLET PURCHASE
          // ====================================

          const result = await paymentService.purchaseWithWallet(courseId, {
            requestId: walletRequest.requestId,
            expectedAmount,
            couponCode: appliedCoupon?.couponCode,
          });

          // ====================================
          // VALIDATE PURCHASE RESULT
          // ====================================

          if (
            result.payment.paymentMethod !== "wallet" ||
            result.payment.status !== "paid" ||
            result.payment.amount !== expectedAmount ||
            result.payment.currency !== "INR" ||
            result.payment.courseId !== courseId ||
            result.payment.userId !== user?.id ||
            result.enrollment.courseId !== courseId ||
            result.enrollment.userId !== user?.id ||
            result.enrollment.status !== "active"
          ) {
            setEnrollmentError(
              "Unable to confirm the purchase. Please check My Learning before retrying.",
            );
            return;
          }

          // ====================================
          // COMPLETE PURCHASE
          // ====================================

          completeEnrollment();
        } catch (error: unknown) {
          setEnrollmentError(getApiErrorMessage(error));
        } finally {
          walletBalance.refresh();
          availableCoupons.refresh();
          releaseCheckout();
        }

        return;
      }

      // ========================================
      // RAZORPAY PAYMENT
      // ========================================

      setPaymentModalKey(null);

      try {
        // ======================================
        // LOAD RAZORPAY SDK
        // ======================================

        await loadRazorpayCheckout();

        const Razorpay = window.Razorpay;

        if (!Razorpay) {
          throw new Error("Razorpay Checkout is unavailable");
        }

        // ======================================
        // CREATE PAYMENT ORDER
        // ======================================

        const order = await paymentService.createOrder(courseId, appliedCoupon?.couponCode);

        // ======================================
        // PAYMENT AMOUNT CONSISTENCY
        // ======================================

        if (
          !Number.isSafeInteger(order.amount) ||
          order.amount < 100 ||
          order.currency !== "INR" ||
          order.payment.amount !== order.amount
        ) {
          throw new Error("Invalid payment order. Please contact support.");
        }

        if (order.amount !== expectedAmount) {
          couponCheckout.resetCoupon();

          throw new Error(
            `The payable amount changed from ${formatCouponAmount(
              expectedAmount,
            )} to ${formatCouponAmount(
              order.amount,
            )}. Checkout was stopped. Please refresh the course before trying again.`,
          );
        }

        // ======================================
        // COUPON CONSISTENCY
        // ======================================

        if (
          appliedCoupon &&
          (order.payment.couponCode !== appliedCoupon.couponCode ||
            order.payment.couponId !== appliedCoupon.couponId ||
            order.payment.originalAmount !== appliedCoupon.originalAmount ||
            order.payment.discountAmount !== appliedCoupon.discountAmount ||
            !order.payment.couponRedemptionId)
        ) {
          couponCheckout.resetCoupon();
          throw new Error(
            "Coupon pricing changed during checkout. Please contact support before retrying.",
          );
        }

        if (
          !appliedCoupon &&
          (order.payment.couponId || order.payment.couponCode || order.payment.couponRedemptionId)
        ) {
          throw new Error("Unexpected coupon information in payment order.");
        }

        // ======================================
        // CHECKOUT LIFECYCLE
        // ======================================

        let verificationStarted = false;
        let checkoutFinished = false;

        const finishCheckout = (): void => {
          if (checkoutFinished) {
            return;
          }

          checkoutFinished = true;
          releaseCheckout();
        };

        // ======================================
        // RAZORPAY CHECKOUT
        // ======================================

        const checkout = new Razorpay({
          key: order.razorpayKeyId,
          amount: order.amount,
          currency: order.currency,
          name: "EDUCATE",
          description: `Enrollment for ${course.title}`,
          order_id: order.razorpayOrderId,

          // ====================================
          // PAYMENT SUCCESS
          // ====================================

          handler: (response) => {
            if (verificationStarted || checkoutFinished) {
              return;
            }

            verificationStarted = true;
            setEnrollmentError(null);

            void (async () => {
              try {
                const result = await paymentService.verifyPayment({
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                });

                if (result.enrollment.status !== "active") {
                  throw new Error(
                    "Payment was verified, but enrollment is not active. Please contact support.",
                  );
                }

                completeEnrollment();
              } catch (error: unknown) {
                setEnrollmentError(getApiErrorMessage(error));
              } finally {
                finishCheckout();
              }
            })();
          },

          // ====================================
          // CHECKOUT DISMISS
          // ====================================

          modal: {
            ondismiss: () => {
              if (!verificationStarted) {
                finishCheckout();
                availableCoupons.refresh();
              }
            },
          },

          theme: {
            color: "#4f46e5",
          },
        });

        // ======================================
        // PAYMENT FAILURE
        // ======================================

        checkout.on("payment.failed", (response) => {
          if (checkoutFinished || verificationStarted) {
            return;
          }

          const failureMessage =
            response.error.description ||
            response.error.reason ||
            "Payment failed. Please try again.";

          setEnrollmentError(failureMessage);

          // Keep checkout locked while Razorpay allows another attempt.
        });

        checkout.open();
      } catch (error: unknown) {
        setEnrollmentError(getApiErrorMessage(error));
        releaseCheckout();
        availableCoupons.refresh();
      }

      return;
    }

    // ==========================================
    // FREE COURSE ENROLLMENT
    // ==========================================

    try {
      await enrollmentService.enroll(courseId);
      completeEnrollment();
    } catch (error: unknown) {
      setEnrollmentError(getApiErrorMessage(error));
    } finally {
      releaseCheckout();
    }
  };

  // ============================================
  // NAVIGATE TO LEARNING PAGE
  // ============================================

  const handleGoToLearning = (): void => {
    if (courseId && isEnrolled) {
      navigate(learningRoute);
    }
  };

  // ============================================
  // LOADING STATE
  // ============================================

  if (isLoading || (course && course.courseId !== courseId && !errorMessage)) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-12">
        <div role="status" aria-live="polite" className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-8 w-48 rounded bg-slate-200" />

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="h-96 rounded-2xl bg-slate-200" />
            <div className="h-80 rounded-2xl bg-slate-200" />
          </div>

          <span className="sr-only">Loading course details...</span>
        </div>
      </main>
    );
  }

  // ============================================
  // ERROR STATE
  // ============================================

  if (errorMessage || !course) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <section
          role="alert"
          className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center"
        >
          <h1 className="text-xl font-bold text-slate-900">Unable to load course</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {errorMessage ?? "This course could not be found."}
          </p>

          <Link
            to="/courses"
            className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse courses
          </Link>
        </section>
      </main>
    );
  }

  // ============================================
  // COURSE DETAILS PAGE
  // ============================================

  return (
    <main className="min-h-screen bg-slate-50">
      {/* BACK NAVIGATION */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link to="/courses" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
          Back to courses
        </Link>
      </div>

      {/* ENROLLMENT AND PAYMENT ERRORS */}
      {enrollmentError && !showPaymentModal && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {enrollmentError}
          </div>
        </div>
      )}

      {/* COURSE INFORMATION AND PURCHASE CARD */}
      <CourseDetailsContent
        key={course.courseId}
        course={course}
        isOwnCourse={isOwnCourse}
        onEnroll={() => {
          void handleEnroll();
        }}
        onGoToLearning={handleGoToLearning}
        isEnrolled={isEnrolled}
        enrolling={enrolling}
        checkingEnrollment={checkingEnrollment}
        couponCheckout={couponCheckoutProps}
      />

      {/* PAYMENT METHOD SELECTION */}
      {showPaymentModal && (
        <CoursePaymentMethodModal
          key={enrollmentKey}
          courseTitle={course.title}
          amount={payableAmount}
          isTeacher={user?.role === "teacher"}
          isProcessing={enrolling}
          errorMessage={enrollmentError}
          balance={walletBalance}
          onClose={handleClosePaymentModal}
          onPayWithWallet={() => {
            void handleEnroll("wallet");
          }}
          onPayWithRazorpay={() => {
            void handleEnroll("razorpay");
          }}
        />
      )}
    </main>
  );
}
