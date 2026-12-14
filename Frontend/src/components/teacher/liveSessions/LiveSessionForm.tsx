import { useState } from "react";

import type { FormEvent } from "react";

import { CalendarCheck } from "lucide-react";

import { Input } from "../../common/ui/Input";
import { Textarea } from "../../common/ui/Textarea";
import { Select } from "../../common/ui/Select";
import { Button } from "../../common/ui/Button";

import type { Category } from "../../../types/category";

import type { CreateLiveSessionRequest } from "../../../types/liveSession";

import {
  initialLiveSessionFormValues,
  validateLiveSessionForm,
  calculateLiveSessionEndTime,
  toLiveSessionRequest,
} from "../../../utils/liveSessionForm";

import type { LiveSessionFormValues, LiveSessionFormErrors } from "../../../utils/liveSessionForm";

interface LiveSessionFormProps {
  categories: Category[];

  initialValues?: LiveSessionFormValues;

  loading?: boolean;

  submitLabel?: string;

  onSubmit: (payload: CreateLiveSessionRequest) => Promise<void>;

  onCancel: () => void;
}

export default function LiveSessionForm({
  categories,
  initialValues = initialLiveSessionFormValues,
  loading = false,
  submitLabel = "Create Draft",
  onSubmit,
  onCancel,
}: LiveSessionFormProps) {
  const [values, setValues] = useState<LiveSessionFormValues>(initialValues);

  const [errors, setErrors] = useState<LiveSessionFormErrors>({});

  const activeCategories = categories.filter((category) => category.status === "active");

  const categoryOptions = [
    {
      label: "Select category",
      value: "",
    },

    ...activeCategories.map((category) => ({
      label: category.name,

      value: category.categoryId,
    })),
  ];

  const scheduledEndAt = calculateLiveSessionEndTime(
    values.scheduledStartAt,
    values.durationMinutes,
  );

  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // ============================================
  // HANDLE FIELD CHANGES
  // ============================================

  const updateField = (field: keyof LiveSessionFormValues, value: string) => {
    setValues((current) => ({
      ...current,

      [field]: value,
    }));

    setErrors((current) => {
      const nextErrors = { ...current };

      delete nextErrors[field];

      return nextErrors;
    });
  };

  // ============================================
  // SUBMIT FORM
  // ============================================

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) {
      return;
    }

    const validationErrors = validateLiveSessionForm(values);

    if (!activeCategories.some((category) => category.categoryId === values.categoryId)) {
      validationErrors.categoryId = "Please select an active category";
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = toLiveSessionRequest(values);

    void onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      <fieldset disabled={loading} className="space-y-8 disabled:opacity-70">
        {/* ============================================
            SESSION DETAILS
        ============================================ */}

        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Session details</h2>

            <p className="mt-1 text-sm text-slate-400">
              Provide the information learners need before booking.
            </p>
          </div>

          <Input
            id="live-session-title"
            label="Session title"
            value={values.title}
            error={errors.title}
            maxLength={150}
            placeholder="Introduction to React Hooks"
            required
            onChange={(event) => updateField("title", event.target.value)}
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select
              id="live-session-category"
              label="Category"
              options={categoryOptions}
              value={values.categoryId}
              error={errors.categoryId}
              required
              onChange={(event) => updateField("categoryId", event.target.value)}
            />

            <Input
              id="live-session-language"
              label="Language"
              value={values.language}
              error={errors.language}
              maxLength={50}
              placeholder="English"
              required
              onChange={(event) => updateField("language", event.target.value)}
            />
          </div>

          <Textarea
            id="live-session-description"
            label="Description"
            value={values.description}
            error={errors.description}
            maxLength={5000}
            rows={4}
            required
            placeholder="Describe what learners will study in this session..."
            onChange={(event) => updateField("description", event.target.value)}
          />

          <p className="text-right text-xs text-slate-500">{values.description.length} / 5000</p>
        </section>

        {/* ============================================
            SCHEDULE AND PRICING
        ============================================ */}

        <section className="space-y-5 border-t border-slate-800 pt-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Schedule and pricing</h2>

            <p className="mt-1 text-sm text-slate-400">
              Choose when the session takes place and how much it costs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Input
                id="live-session-start"
                label="Scheduled start"
                type="datetime-local"
                value={values.scheduledStartAt}
                error={errors.scheduledStartAt}
                className="scheme-dark"
                required
                onChange={(event) => updateField("scheduledStartAt", event.target.value)}
              />

              <p className="text-xs text-slate-500">Time zone: {localTimeZone}</p>
            </div>

            <Input
              id="live-session-duration"
              label="Duration (minutes)"
              type="number"
              min={1}
              step={1}
              value={values.durationMinutes}
              error={errors.durationMinutes}
              required
              onChange={(event) => updateField("durationMinutes", event.target.value)}
            />

            <Input
              id="live-session-price"
              label="Price (INR)"
              type="number"
              min={1}
              step={0.01}
              value={values.price}
              error={errors.price}
              placeholder="299"
              required
              onChange={(event) => updateField("price", event.target.value)}
            />

            <Input
              id="live-session-capacity"
              label="Maximum participants"
              type="number"
              min={1}
              max={25}
              step={1}
              value={values.maxParticipants}
              error={errors.maxParticipants}
              required
              onChange={(event) => updateField("maxParticipants", event.target.value)}
            />
          </div>

          {scheduledEndAt && (
            <div
              className="
                flex items-start gap-3
                rounded-lg border border-indigo-500/20
                bg-indigo-500/5 p-4
              "
            >
              <CalendarCheck size={21} className="shrink-0 text-indigo-400" />

              <div>
                <p className="text-sm font-medium text-white">Expected session end</p>

                <p className="mt-1 text-sm text-slate-400">
                  {scheduledEndAt.toLocaleString("en-IN", {
                    dateStyle: "medium",

                    timeStyle: "short",
                  })}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ============================================
            LEARNING INFORMATION
        ============================================ */}

        <section className="space-y-5 border-t border-slate-800 pt-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Learning information</h2>

            <p className="mt-1 text-sm text-slate-400">
              Explain the expected outcomes and prerequisites.
            </p>
          </div>

          <div className="space-y-2">
            <Textarea
              id="live-session-objectives"
              label="Objectives (optional)"
              value={values.objectives}
              error={errors.objectives}
              rows={4}
              placeholder={"Understand React hooks\nBuild reusable components"}
              onChange={(event) => updateField("objectives", event.target.value)}
            />

            <p className="text-xs text-slate-500">Enter one objective per line.</p>
          </div>

          <div className="space-y-2">
            <Textarea
              id="live-session-requirements"
              label="Requirements (optional)"
              value={values.requirements}
              error={errors.requirements}
              rows={4}
              placeholder={"Basic JavaScript knowledge\nA laptop with Node.js installed"}
              onChange={(event) => updateField("requirements", event.target.value)}
            />

            <p className="text-xs text-slate-500">Enter one requirement per line.</p>
          </div>
        </section>
      </fieldset>

      {/* ============================================
          FORM ACTIONS
      ============================================ */}

      <div
        className="
          flex flex-wrap justify-end gap-3
          border-t border-slate-800 pt-5
        "
      >
        <Button type="button" variant="secondary" disabled={loading} onClick={onCancel}>
          Cancel
        </Button>

        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
