"use client";

import {
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";
import { flushSync } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEventHandler, FormEvent, ReactNode } from "react";
import { primaryContactEmail } from "@/data/socials";
import { cx } from "@/lib/cx";
import { useHydrated } from "@/lib/useHydrated";
import { trackAnalyticsEvent } from "@/utils/analytics";
const NAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 254;
const MESSAGE_MAX_LENGTH = 1000;
const MAILTO_URL_MAX_LENGTH = 2000;
const MAILTO_OVERFLOW_ERROR = "Shorten your message or use fewer special characters so the email draft works across mail apps.";
const PREPARING_STATUS_DURATION_MS = 300;

const PROJECT_TYPE_OPTIONS = [
  { value: "new-website", label: "New website" },
  { value: "portfolio-refresh", label: "Portfolio refresh" },
  { value: "cleanup", label: "Cleanup or rescue" },
  { value: "internal-tool", label: "Internal tool" },
  { value: "other", label: "Something else" },
] as const;

const BUDGET_RANGE_OPTIONS = [
  { value: "under-5k", label: "Under $5k" },
  { value: "5k-10k", label: "$5k - $10k" },
  { value: "10k-25k", label: "$10k - $25k" },
  { value: "25k-plus", label: "$25k+" },
  { value: "not-sure", label: "Not sure yet" },
] as const;

type ContactFieldName = "name" | "email" | "projectType" | "budgetRange" | "message";

interface ContactComposerValues {
  name: string;
  email: string;
  projectType: string;
  budgetRange: string;
  message: string;
}

type ContactComposerErrors = Partial<Record<ContactFieldName, string>>;
type ContactComposerTouched = Partial<Record<ContactFieldName, boolean>>;

type OptionValue = { value: string; label: string };

const INITIAL_VALUES: ContactComposerValues = {
  name: "",
  email: "",
  projectType: "",
  budgetRange: "",
  message: "",
};

function buildContactMailtoUrl(values: ContactComposerValues): string {
  const projectTypeLabel = getOptionLabel(PROJECT_TYPE_OPTIONS, values.projectType) ?? values.projectType;
  const budgetRangeLabel = getOptionLabel(BUDGET_RANGE_OPTIONS, values.budgetRange) ?? values.budgetRange;
  const subject = `Project inquiry: ${values.projectType ? projectTypeLabel : "New conversation"}`;
  const body = [
    `Name: ${values.name}`,
    `Email: ${values.email}`,
    `Project type: ${projectTypeLabel}`,
    `Budget range: ${budgetRangeLabel}`,
    "",
    "Message:",
    values.message,
    "",
    "This draft was prepared from the Steve Defendre portfolio contact form.",
  ].join("\r\n");

  // A pasted or truncated surrogate must not throw during live validation.
  return `mailto:${primaryContactEmail}?subject=${encodeURIComponent(toWellFormedString(subject))}&body=${encodeURIComponent(toWellFormedString(body))}`;
}

// Matches a valid surrogate pair first so only lone halves fall through to the
// replacement branch. No `u` flag: this must operate on UTF-16 code units.
const SURROGATE_PATTERN = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;

// `String.prototype.toWellFormed` is missing in Firefox <= 118 and Safari <= 16.3.
// Encoding a lone surrogate there would throw URIError on every field edit.
function toWellFormedString(value: string): string {
  if (typeof value.toWellFormed === "function") {
    return value.toWellFormed();
  }

  return value.replace(SURROGATE_PATTERN, (match) => (match.length === 2 ? match : "\uFFFD"));
}

export function ContactComposer() {
  const hydrated = useHydrated();
  const statusId = useId();
  const nameId = useId();
  const emailId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const projectTypeId = useId();
  const budgetRangeId = useId();
  const messageId = useId();
  const readyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [values, setValues] = useState<ContactComposerValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactComposerErrors>({});
  const [touched, setTouched] = useState<ContactComposerTouched>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "preparing" | "ready" | "validation-error" | "handoff-error"
  >("idle");

  useEffect(() => {
    return () => {
      if (readyTimer.current) {
        clearTimeout(readyTimer.current);
      }
    };
  }, []);

  const showError = (field: ContactFieldName) => {
    // First reveal the draft-wide limit on submit, so blur cannot move the
    // submit button out from under the pointer. Keep revalidating it thereafter.
    if (field === "message" && errors.message === MAILTO_OVERFLOW_ERROR) {
      return submitAttempted;
    }
    return Boolean((submitAttempted || touched[field]) && errors[field]);
  };

  function updateField(field: ContactFieldName, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    applyDraftErrors(nextValues);

    // Edits are not in the draft that was already handed to the mail app.
    if (status === "preparing" || status === "ready" || status === "handoff-error") {
      if (readyTimer.current) {
        clearTimeout(readyTimer.current);
        readyTimer.current = null;
      }
      setStatus("idle");
    }
  }

  function handleBlur(field: ContactFieldName) {
    setTouched((current) => ({ ...current, [field]: true }));
    applyDraftErrors(values);
  }

  function applyDraftErrors(nextValues: ContactComposerValues) {
    const { errors: nextErrors } = validateContactDraft(nextValues, emailRef.current?.validity.typeMismatch);
    setErrors(nextErrors);

    // A draft-wide error can only clear once every field and the encoded URL fit.
    if (status === "validation-error" && !hasFormErrors(nextErrors)) {
      setStatus("idle");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (status === "preparing") {
      return;
    }

    if (readyTimer.current) {
      clearTimeout(readyTimer.current);
      readyTimer.current = null;
    }

    setSubmitAttempted(true);

    const { errors: nextErrors, trimmedValues, mailtoUrl } = validateContactDraft(
      values,
      emailRef.current?.validity.typeMismatch,
    );
    setErrors(nextErrors);

    const firstInvalidField = (Object.keys(INITIAL_VALUES) as ContactFieldName[]).find(
      (field) => nextErrors[field],
    );

    if (firstInvalidField) {
      setStatus("validation-error");
      setTouched({
        name: true,
        email: true,
        projectType: true,
        budgetRange: true,
        message: true,
      });
      focusField(firstInvalidField, {
        nameId,
        emailId,
        projectTypeId,
        budgetRangeId,
        messageId,
      });
      return;
    }

    // Keep the mailto click in the original user gesture while committing the
    // busy UI first, so browsers do not treat the handoff as a popup.
    flushSync(() => setStatus("preparing"));
    trackAnalyticsEvent("contact_mailto_draft", {
      project_type: trimmedValues.projectType,
      budget_range: trimmedValues.budgetRange,
    });

    try {
      const draftLink = document.createElement("a");
      draftLink.href = mailtoUrl;
      draftLink.rel = "noreferrer noopener";
      draftLink.click();
      readyTimer.current = setTimeout(() => {
        readyTimer.current = null;
        setStatus("ready");
      }, PREPARING_STATUS_DURATION_MS);
    } catch {
      setStatus("handoff-error");
    }
  }

  const statusMessage =
    status === "preparing"
      ? "Preparing your email draft."
      : status === "ready"
        ? "Email draft requested. Nothing was sent. If no mail app opened, use Email Steve or copy the address above."
        : status === "validation-error"
          ? "Check the highlighted fields and try again."
          : status === "handoff-error"
            ? "The email draft could not be opened. Nothing was sent; use Email Steve or copy the address above."
            : "Opens a draft in your email app. You review and send it.";

  const statusTone =
    status === "validation-error" || status === "handoff-error"
        ? "text-rose-300"
        : "text-[var(--muted-foreground)]";

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={status === "preparing"}
      className="sm:rounded-[1.75rem] sm:border sm:border-[var(--border)] sm:bg-[var(--surface)] sm:p-6"
    >
      <fieldset
        disabled={!hydrated}
        className={cx("grid min-w-0 gap-4 md:grid-cols-2", !hydrated && "opacity-60")}
      >
        <legend className="sr-only">Email draft</legend>
        <Field
          label="Your name"
          required
          id={nameId}
          value={values.name}
          error={showError("name") ? errors.name : undefined}
          hint="Use the name you want in the email draft body."
          onBlur={() => handleBlur("name")}
          onChange={(value) => updateField("name", value)}
        >
          {(fieldProps) => (
            <input type="text" autoComplete="name" maxLength={NAME_MAX_LENGTH} {...fieldProps} />
          )}
        </Field>

        <Field
          label="Email address"
          required
          id={emailId}
          value={values.email}
          error={showError("email") ? errors.email : undefined}
          hint="I use this to reply directly."
          onBlur={() => handleBlur("email")}
          onChange={(value) => updateField("email", value)}
        >
          {(fieldProps) => (
            <input
              ref={emailRef}
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={EMAIL_MAX_LENGTH}
              {...fieldProps}
            />
          )}
        </Field>

        <Field
          label="Project type"
          required
          id={projectTypeId}
          value={values.projectType}
          error={showError("projectType") ? errors.projectType : undefined}
          hint="Choose the closest match."
          onBlur={() => handleBlur("projectType")}
          onChange={(value) => updateField("projectType", value)}
        >
          {(fieldProps) => (
            <select {...fieldProps}>
              <option value="" disabled>
                Select a project type
              </option>
              {PROJECT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          label="Budget range"
          required
          id={budgetRangeId}
          value={values.budgetRange}
          error={showError("budgetRange") ? errors.budgetRange : undefined}
          hint="A rough range is enough."
          onBlur={() => handleBlur("budgetRange")}
          onChange={(value) => updateField("budgetRange", value)}
        >
          {(fieldProps) => (
            <select {...fieldProps}>
              <option value="" disabled>
                Select a budget range
              </option>
              {BUDGET_RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          label="Message"
          required
          id={messageId}
          value={values.message}
          error={showError("message") ? errors.message : undefined}
          hint={`A few sentences about the work is enough. ${values.message.length}/${MESSAGE_MAX_LENGTH}`}
          onBlur={() => handleBlur("message")}
          onChange={(value) => updateField("message", value)}
          className="md:col-span-2"
        >
          {(fieldProps) => <textarea rows={6} maxLength={MESSAGE_MAX_LENGTH} {...fieldProps} />}
        </Field>
      </fieldset>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="submit"
          disabled={!hydrated || status === "preparing"}
          className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-bold text-[var(--accent-foreground)] shadow-[0_18px_45px_var(--shadow-warm)] transition-[transform,filter,opacity] duration-300 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 disabled:cursor-wait disabled:opacity-80"
        >
          {status === "preparing" ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[currentColor] border-r-transparent" />
              Preparing draft
            </>
          ) : (
            <>
              <PaperAirplaneIcon aria-hidden="true" className="h-4 w-4" />
              Prepare email draft
            </>
          )}
        </button>
      </div>

      <p
        id={statusId}
        role={status === "validation-error" || status === "handoff-error" ? "alert" : "status"}
        aria-live={status === "validation-error" || status === "handoff-error" ? "assertive" : "polite"}
        aria-atomic="true"
        className={`mt-4 min-h-6 text-sm leading-6 ${statusTone}`}
      >
        {statusMessage}
      </p>
    </form>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  id: string;
  value: string;
  error?: string;
  hint: string;
  onBlur: () => void;
  onChange: (value: string) => void;
  className?: string;
  children: (fieldProps: {
    id: string;
    value: string;
    onBlur: () => void;
    onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
    className: string;
    required?: boolean;
  }) => ReactNode;
}

function Field({
  label,
  required,
  id,
  value,
  error,
  hint,
  onBlur,
  onChange,
  className,
  children,
}: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hintId, error ? errorId : null].filter(Boolean).join(" ");

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
        {label}
        {required ? <span aria-hidden="true" className="text-[var(--accent)]"> *</span> : null}
      </label>

      {children({
        // IDs connect labels to inputs. Omit names so native submissions
        // cannot serialize the private draft, even without a submit handler.
        id,
        value,
        onBlur,
        onChange: (event) => onChange(event.currentTarget.value),
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy || undefined,
        className: [
          "focus-ring block w-full min-h-11 rounded-2xl border bg-[var(--surface-elevated)] px-4 py-3 text-base text-[var(--foreground)] shadow-[0_1px_0_rgba(255,255,255,0.02)] outline-none transition-[border-color,background-color,box-shadow] duration-200 placeholder:text-[var(--muted)] focus-visible:bg-[var(--surface)]",
          error
            ? "border-rose-300 focus-visible:border-rose-300"
            : "border-[var(--border)] focus-visible:border-[color-mix(in_oklab,var(--accent)_55%,var(--border))]",
        ].join(" "),
        required,
      })}

      <p id={hintId} className="mt-2 text-xs leading-5 text-[var(--muted-foreground)]">
        {hint}
      </p>

      {error ? (
        <p id={errorId} className="mt-2 text-xs font-medium leading-5 text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function validateContactDraft(values: ContactComposerValues, emailTypeMismatch = false) {
  const trimmedValues: ContactComposerValues = {
    name: values.name.trim(),
    email: values.email.trim(),
    projectType: values.projectType,
    budgetRange: values.budgetRange,
    message: values.message.trim(),
  };
  const errors: ContactComposerErrors = {
    name: validateField("name", values.name) ?? undefined,
    email: validateField("email", values.email) ?? undefined,
    projectType: validateField("projectType", values.projectType) ?? undefined,
    budgetRange: validateField("budgetRange", values.budgetRange) ?? undefined,
    message: validateField("message", values.message) ?? undefined,
  };
  // noValidate suppresses native prompts, not the email input's syntax check.
  if (!errors.email && (emailTypeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedValues.email))) {
    errors.email = "Enter a valid email address.";
  }
  const mailtoUrl = buildContactMailtoUrl(trimmedValues);
  if (!errors.message && mailtoUrl.length > MAILTO_URL_MAX_LENGTH) {
    errors.message = MAILTO_OVERFLOW_ERROR;
  }
  return { errors, trimmedValues, mailtoUrl };
}

function validateField(
  field: ContactFieldName,
  value: string,
): string | null {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return field === "email"
      ? "Enter your email address."
      : field === "message"
        ? "Add a short message so I can prepare the draft."
        : field === "projectType"
          ? "Choose the kind of project you want help with."
          : field === "budgetRange"
            ? "Choose the budget range that fits best."
            : "Enter your name.";
  }

  if (field === "name" && trimmedValue.length > NAME_MAX_LENGTH) {
    return `Keep your name to ${NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (field === "email" && trimmedValue.length > EMAIL_MAX_LENGTH) {
    return `Keep your email address to ${EMAIL_MAX_LENGTH} characters or fewer.`;
  }

  if (field === "projectType" && !getOptionLabel(PROJECT_TYPE_OPTIONS, trimmedValue)) {
    return "Choose the kind of project you want help with.";
  }

  if (field === "budgetRange" && !getOptionLabel(BUDGET_RANGE_OPTIONS, trimmedValue)) {
    return "Choose the budget range that fits best.";
  }

  if (field === "message" && trimmedValue.length < 10) {
    return "Add a bit more detail so I can prepare the draft.";
  }

  if (field === "message" && trimmedValue.length > MESSAGE_MAX_LENGTH) {
    return `Keep your message to ${MESSAGE_MAX_LENGTH} characters or fewer.`;
  }

  return null;
}

function getOptionLabel(options: readonly OptionValue[], value: string) {
  return options.find((option) => option.value === value)?.label;
}

function hasFormErrors(errors: ContactComposerErrors) {
  return (Object.keys(INITIAL_VALUES) as ContactFieldName[]).some((field) => Boolean(errors[field]));
}

function focusField(
  field: ContactFieldName,
  ids: Record<"nameId" | "emailId" | "projectTypeId" | "budgetRangeId" | "messageId", string>,
) {
  const fieldId =
    field === "name"
      ? ids.nameId
      : field === "email"
        ? ids.emailId
        : field === "projectType"
          ? ids.projectTypeId
          : field === "budgetRange"
            ? ids.budgetRangeId
            : ids.messageId;

  document.getElementById(fieldId)?.focus();
}
