import type {
    CreateLiveSessionRequest,
    LiveSession
} from "../types/liveSession";



// ============================================
// FORM VALUES
// ============================================

export interface LiveSessionFormValues {
    title: string;

    description: string;

    categoryId: string;

    language: string;

    scheduledStartAt: string;

    durationMinutes: string;

    price: string;

    maxParticipants: string;

    objectives: string;

    requirements: string;
}

export type LiveSessionFormErrors = Partial<
    Record<keyof LiveSessionFormValues, string>
>;

// ============================================
// DEFAULT FORM VALUES
// ============================================

export const initialLiveSessionFormValues: LiveSessionFormValues = {
    title: "",

    description: "",

    categoryId: "",

    language: "",

    scheduledStartAt: "",

    durationMinutes: "60",

    price: "",

    maxParticipants: "25",

    objectives: "",

    requirements: "",
};

// ============================================
// CONVERT TEXTAREA INTO STRING ARRAY
// ============================================

export function parseLiveSessionTextList(
    value: string,
): string[] {
    return value
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);
}

// ============================================
// CONVERT RUPEES INTO PAISE
// ============================================

export function convertLiveSessionPriceToPaise(
    value: string,
): number {
    const normalizedValue = value.trim();

    if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedValue)) {
        return Number.NaN;
    }

    const [whole, fraction = ""] =
        normalizedValue.split(".");

    const amount =
        Number(whole) * 100 +
        Number(fraction.padEnd(2, "0"));

    return Number.isSafeInteger(amount)
        ? amount
        : Number.NaN;
}

// ============================================
// CALCULATE EXPECTED END TIME
// ============================================

export function calculateLiveSessionEndTime(
    scheduledStartAt: string,
    durationMinutes: string,
): Date | null {
    const start = new Date(scheduledStartAt);

    const duration = Number(durationMinutes);

    const durationMilliseconds =
        duration * 60 * 1000;

    if (
        !Number.isFinite(start.getTime()) ||
        !Number.isSafeInteger(duration) ||
        duration <= 0 ||
        !Number.isSafeInteger(durationMilliseconds)
    ) {
        return null;
    }

    const end = new Date(
        start.getTime() + durationMilliseconds,
    );

    return Number.isFinite(end.getTime())
        ? end
        : null;
}

// ============================================
// VALIDATE FORM
// ============================================

export function validateLiveSessionForm(
    values: LiveSessionFormValues,
): LiveSessionFormErrors {
    const errors: LiveSessionFormErrors = {};

    const title = values.title.trim();

    const description = values.description.trim();

    const language = values.language.trim();

    const price =
        convertLiveSessionPriceToPaise(values.price);

    const duration =
        Number(values.durationMinutes);

    const capacity =
        Number(values.maxParticipants);

    const scheduledStartAt =
        new Date(values.scheduledStartAt);

    const objectives =
        parseLiveSessionTextList(values.objectives);

    const requirements =
        parseLiveSessionTextList(values.requirements);

    // Session title

    if (
        title.length < 3 ||
        title.length > 150
    ) {
        errors.title =
            "Title must contain between 3 and 150 characters";
    }

    // Description

    if (
        description.length < 10 ||
        description.length > 5000
    ) {
        errors.description =
            "Description must contain between 10 and 5000 characters";
    }

    // Category

    if (!/^[a-fA-F0-9]{24}$/.test(values.categoryId)) {
        errors.categoryId =
            "Please select a valid category";
    }

    // Language

    if (
        language.length < 2 ||
        language.length > 50
    ) {
        errors.language =
            "Language must contain between 2 and 50 characters";
    }

    // Scheduled start

    if (
        !Number.isFinite(
            scheduledStartAt.getTime(),
        )
    ) {
        errors.scheduledStartAt =
            "Please select a valid date and time";
    } else if (
        scheduledStartAt.getTime() <= Date.now()
    ) {
        errors.scheduledStartAt =
            "Session must be scheduled for a future time";
    }

    // Duration

    if (
        !Number.isSafeInteger(duration) ||
        duration <= 0
    ) {
        errors.durationMinutes =
            "Duration must be a positive whole number";
    } else if (
        !errors.scheduledStartAt &&
        !calculateLiveSessionEndTime(
            values.scheduledStartAt,
            values.durationMinutes,
        )
    ) {
        errors.durationMinutes =
            "Session duration is too large";
    }

    // Price

    if (
        !Number.isSafeInteger(price) ||
        price < 100
    ) {
        errors.price =
            "Enter a price of at least ₹1 with up to two decimal places";
    }

    // Capacity

    if (
        !Number.isSafeInteger(capacity) ||
        capacity < 1 ||
        capacity > 25
    ) {
        errors.maxParticipants =
            "Capacity must be between 1 and 25 learners";
    }

    // Objectives

    if (
        objectives.length > 30 ||
        objectives.some(
            (item) => item.length > 500,
        )
    ) {
        errors.objectives =
            "Maximum 30 objectives, with up to 500 characters per objective";
    }

    // Requirements

    if (
        requirements.length > 30 ||
        requirements.some(
            (item) => item.length > 500,
        )
    ) {
        errors.requirements =
            "Maximum 30 requirements, with up to 500 characters per requirement";
    }

    return errors;
}

// ============================================
// MAP FORM INTO API REQUEST
// ============================================

export function toLiveSessionRequest(
    values: LiveSessionFormValues,
): CreateLiveSessionRequest {
    return {
        title: values.title.trim(),

        description: values.description.trim(),

        categoryId: values.categoryId,

        language: values.language.trim(),

        scheduledStartAt: new Date(
            values.scheduledStartAt,
        ).toISOString(),

        durationMinutes: Number(
            values.durationMinutes,
        ),

        price: convertLiveSessionPriceToPaise(
            values.price,
        ),

        maxParticipants: Number(
            values.maxParticipants,
        ),

        objectives: parseLiveSessionTextList(
            values.objectives,
        ),

        requirements: parseLiveSessionTextList(
            values.requirements,
        ),
    };
}


// ============================================
// FORMAT DATE FOR LOCAL DATETIME INPUT
// ============================================

function formatLocalDateTime(
    value: string,
): string {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    const pad = (number: number): string =>
        String(number).padStart(2, "0");

    const year = date.getFullYear();

    const month = pad(date.getMonth() + 1);

    const day = pad(date.getDate());

    const hours = pad(date.getHours());

    const minutes = pad(date.getMinutes());

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// ============================================
// MAP EXISTING SESSION TO FORM VALUES
// ============================================

export function toLiveSessionFormValues(
    session: LiveSession,
): LiveSessionFormValues {
    return {
        title: session.title,

        description: session.description,

        categoryId: session.categoryId,

        language: session.language,

        scheduledStartAt: formatLocalDateTime(
            session.scheduledStartAt,
        ),

        durationMinutes: String(
            session.durationMinutes,
        ),

        price: (session.price / 100).toFixed(2),

        maxParticipants: String(
            session.maxParticipants,
        ),

        objectives: session.objectives.join("\n"),

        requirements: session.requirements.join("\n"),
    };
}