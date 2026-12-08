import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { usePublishedCourse } from "../../hooks/usePublishedCourse";

import CourseDetailsContent from "../../components/course/CourseDetailsContent";

import { enrollmentService } from "../../services/enrollment.service";
import { paymentService } from "../../services/payment.service";

import { useAuthStore } from "../../store/authStore";
import { useWishlistStore } from "../../store/wishlistStore";

import { getApiErrorMessage } from "../../utils/apiError";
import { loadRazorpayCheckout } from "../../utils/razorpay";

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

  const enrollmentKey =
    isAuthenticated && isLearner && user?.id && courseId && !isOwnCourse
      ? `${user.id}:${courseId}`
      : null;

  const isEnrolled = Boolean(enrollmentKey && enrolledCourseKey === enrollmentKey);

  const checkingEnrollment = Boolean(enrollmentKey && checkedEnrollmentKey !== enrollmentKey);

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

        if (!isMounted) return;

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
  // COURSE ENROLLMENT
  // ============================================

  const handleEnroll = async (): Promise<void> => {
    if (!courseId || !course) return;

    if (course.courseId !== courseId) return;

    if (user?.id === course.teacherId) return;

    if (!isAuthenticated) {
      navigate("/login");

      return;
    }

    if (!isLearner || !enrollmentKey) {
      setEnrollmentError("Only students and teachers can enroll in courses.");

      return;
    }

    if (isEnrolled || enrolling || checkingEnrollment) {
      return;
    }

    setEnrollmentError(null);

    // ============================================
    // PAID COURSE - RAZORPAY
    // ============================================

    if (course.finalPrice > 0) {
      try {
        setEnrolling(true);

        await loadRazorpayCheckout();

        // Backend calculates the amount
        // and creates the Razorpay order.
        const order = await paymentService.createOrder(courseId);

        const Razorpay = window.Razorpay;

        if (!Razorpay) {
          throw new Error("Razorpay Checkout is unavailable");
        }

        let verificationStarted = false;

        const checkout = new Razorpay({
          key: order.razorpayKeyId,

          amount: order.amount,

          currency: order.currency,

          name: "EDUCATE",

          description: `Enrollment for ${course.title}`,

          order_id: order.razorpayOrderId,

          // ============================================
          // PAYMENT SUCCESS
          // ============================================

          handler: (response) => {
            if (verificationStarted) return;

            verificationStarted = true;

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

                setEnrolledCourseKey(enrollmentKey);

                setCheckedEnrollmentKey(enrollmentKey);

                // ============================================
                // WISHLIST SYNCHRONIZATION
                // ============================================

                if (user?.id) {
                  useWishlistStore.getState().removeEnrolledCourse(user.id, courseId);
                }

                navigate(learningRoute);
              } catch (error: unknown) {
                setEnrollmentError(getApiErrorMessage(error));
              } finally {
                setEnrolling(false);
              }
            })();
          },

          // ============================================
          // CHECKOUT DISMISS
          // ============================================

          modal: {
            ondismiss: () => {
              if (!verificationStarted) {
                setEnrolling(false);
              }
            },
          },

          theme: {
            color: "#4f46e5",
          },
        });

        // ============================================
        // PAYMENT FAILURE
        // ============================================

        checkout.on("payment.failed", (response) => {
          const failureMessage =
            response.error.description ||
            response.error.reason ||
            "Payment failed. Please try again.";

          setEnrollmentError(failureMessage);

          setEnrolling(false);
        });

        checkout.open();
      } catch (error: unknown) {
        setEnrollmentError(getApiErrorMessage(error));

        setEnrolling(false);
      }

      return;
    }

    // ============================================
    // FREE COURSE ENROLLMENT
    // ============================================

    try {
      setEnrolling(true);

      await enrollmentService.enroll(courseId);

      setEnrolledCourseKey(enrollmentKey);

      setCheckedEnrollmentKey(enrollmentKey);

      // ============================================
      // WISHLIST SYNCHRONIZATION
      // ============================================

      if (user?.id) {
        useWishlistStore.getState().removeEnrolledCourse(user.id, courseId);
      }

      navigate(learningRoute);
    } catch (error: unknown) {
      setEnrollmentError(getApiErrorMessage(error));
    } finally {
      setEnrolling(false);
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
  // COURSE DETAILS
  // ============================================

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Back navigation */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Link to="/courses" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
          Back to courses
        </Link>
      </div>

      {/* Enrollment and payment errors */}
      {enrollmentError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {enrollmentError}
          </div>
        </div>
      )}

      {/* Course information, purchase card and reviews */}
      <CourseDetailsContent
        key={course.courseId}
        course={course}
        isOwnCourse={isOwnCourse}
        onEnroll={handleEnroll}
        onGoToLearning={handleGoToLearning}
        isEnrolled={isEnrolled}
        enrolling={enrolling}
        checkingEnrollment={checkingEnrollment}
      />
    </main>
  );
}
