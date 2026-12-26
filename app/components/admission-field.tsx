"use client";

import {
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  useFormContext,
  type FieldErrors,
  type FieldPath,
} from "react-hook-form";
import type {
  DocumentUploads,
  AdmissionData,
} from "@/app/lib/admissions/admission-form";
import {
  DOCUMENT_ACCEPT_ATTR,
  MAX_ADMISSION_FILE_SIZE_MB,
  maybeDownscaleCameraImage,
  validateAdmissionFile,
} from "@/app/lib/admissions/file-validation";

/* ------------------------------------------------------------------ */
/* Shared styles + helpers                                             */
/* ------------------------------------------------------------------ */

export const FIELD_CLASS =
  "w-full min-w-0 rounded-xl border border-white/70 bg-white/60 px-4 py-2.5 text-sm text-forest placeholder:text-forest/45 transition focus:bg-white/85 focus:outline-none focus:ring-2 focus:ring-forest";

export const FIELD_ERROR_CLASS =
  "border-red-400 bg-red-50/60 focus:ring-red-500";

export const LABEL_CLASS = "text-xs font-semibold text-forest";

export const SECTION_CLASS =
  "rounded-2xl border border-white/60 bg-white/35 p-4 shadow-sm sm:p-5";

export function cx(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}

export function toId(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, "-");
}

export function getErrorMessage(
  errors: FieldErrors<AdmissionData>,
  name: string,
): string | undefined {
  let cursor: unknown = errors;

  for (const segment of name.split(".")) {
    if (cursor == null || typeof cursor !== "object") return undefined;
    cursor = (cursor as Record<string, unknown>)[segment];
  }

  if (cursor && typeof cursor === "object" && "message" in cursor) {
    const message = (cursor as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }

  return undefined;
}

function describedBy(
  id: string,
  hint?: string,
  error?: string,
): string | undefined {
  const ids = [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export type AdmissionFieldName = FieldPath<AdmissionData>;

export type AdmissionFilePath =
  | "student.photo"
  | "academic.arabicAExemption"
  | "academic.officialDiagnosisFile"
  | `documents.${keyof DocumentUploads}`;

/* ------------------------------------------------------------------ */
/* Field shell                                                         */
/* ------------------------------------------------------------------ */

type AdmissionFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Label + control + hint + error. The control must reference the generated
 * `id` and, where relevant, the `${id}-hint` / `${id}-error` descriptions.
 */
export function AdmissionField({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: AdmissionFieldProps) {
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-snug text-forest/65">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[11px] font-semibold leading-snug text-red-700"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Text / textarea / select                                            */
/* ------------------------------------------------------------------ */

type BaseFieldProps = {
  name: AdmissionFieldName;
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
  inputClassName?: string;
};

type TextFieldProps = BaseFieldProps & {
  type?: "text" | "email" | "tel" | "date" | "number" | "password";
  placeholder?: string;
  autoComplete?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  maxLength?: number;
  inputMode?: "text" | "numeric" | "tel" | "email" | "decimal";
};

export function TextField({
  name,
  label,
  required,
  hint,
  className,
  inputClassName,
  type = "text",
  placeholder,
  autoComplete,
  min,
  max,
  step,
  maxLength,
  inputMode,
}: TextFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);

  return (
    <AdmissionField
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        min={min}
        max={max}
        step={step}
        maxLength={maxLength}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        aria-required={required || undefined}
        className={cx(
          FIELD_CLASS,
          error && FIELD_ERROR_CLASS,
          inputClassName,
        )}
        {...register(name)}
      />
    </AdmissionField>
  );
}

type TextAreaFieldProps = BaseFieldProps & {
  rows?: number;
  placeholder?: string;
};

export function TextAreaField({
  name,
  label,
  required,
  hint,
  className,
  inputClassName,
  rows = 2,
  placeholder,
}: TextAreaFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);

  return (
    <AdmissionField
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        aria-required={required || undefined}
        className={cx(
          FIELD_CLASS,
          "resize-y",
          error && FIELD_ERROR_CLASS,
          inputClassName,
        )}
        {...register(name)}
      />
    </AdmissionField>
  );
}

type SelectOption = {
  value: string;
  label: string;
};

type SelectFieldProps = BaseFieldProps & {
  options: ReadonlyArray<SelectOption | string>;
  placeholder?: string;
};

export function SelectField({
  name,
  label,
  required,
  hint,
  className,
  inputClassName,
  options,
  placeholder = "Select…",
}: SelectFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);

  return (
    <AdmissionField
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        aria-required={required || undefined}
        className={cx(
          FIELD_CLASS,
          "appearance-none bg-[length:12px] bg-[right_1rem_center] bg-no-repeat pr-10",
          error && FIELD_ERROR_CLASS,
          inputClassName,
        )}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%230b3b24' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        {...register(name)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;
          return (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    </AdmissionField>
  );
}

/* ------------------------------------------------------------------ */
/* Radio group                                                         */
/* ------------------------------------------------------------------ */

type RadioOption = {
  value: string;
  label: string;
  description?: string;
};

type RadioGroupFieldProps = {
  name: AdmissionFieldName;
  label: string;
  options: ReadonlyArray<RadioOption | string>;
  required?: boolean;
  hint?: string;
  className?: string;
  columns?: 1 | 2 | 3 | 4;
  onValueChange?: (value: string) => void;
};

export function RadioGroupField({
  name,
  label,
  options,
  required,
  hint,
  className,
  columns = 4,
  onValueChange,
}: RadioGroupFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);

  const columnClass = {
    1: "grid-cols-1",
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
  }[columns];

  return (
    <fieldset
      className={cx("space-y-2", className)}
      aria-describedby={describedBy(id, hint, error)}
      aria-invalid={error ? true : undefined}
    >
      <legend className={LABEL_CLASS}>
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </legend>
      <div className={cx("grid grid-cols-1 gap-2", columnClass)}>
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const optionLabel = typeof option === "string" ? option : option.label;
          const optionDescription =
            typeof option === "string" ? undefined : option.description;
          const optionId = `${id}-${toId(value)}`;
          const registration = register(name);

          return (
            <label
              key={value}
              htmlFor={optionId}
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/70 bg-white/45 px-3.5 py-2.5 text-sm text-forest transition has-checked:border-forest/40 has-checked:bg-forest/8 has-focus-visible:ring-2 has-focus-visible:ring-forest"
            >
              <input
                id={optionId}
                type="radio"
                value={value}
                className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
                {...registration}
                onChange={(event) => {
                  void registration.onChange(event);
                  onValueChange?.(event.target.value);
                }}
              />
              <span>
                <span className="block font-medium leading-snug">
                  {optionLabel}
                </span>
                {optionDescription ? (
                  <span className="mt-0.5 block text-[11px] leading-snug text-forest/65">
                    {optionDescription}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-snug text-forest/65">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[11px] font-semibold leading-snug text-red-700"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Boolean radio (Yes / No)                                            */
/* ------------------------------------------------------------------ */

type BooleanRadioProps = {
  name: AdmissionFieldName;
  label: string;
  required?: boolean;
  hint?: string;
  yesLabel?: string;
  noLabel?: string;
  className?: string;
};

export function BooleanRadio({
  name,
  label,
  required,
  hint,
  yesLabel = "Yes",
  noLabel = "No",
  className,
}: BooleanRadioProps) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);
  const value = watch(name) as boolean;

  return (
    <fieldset
      className={cx("space-y-2", className)}
      aria-describedby={describedBy(id, hint, error)}
    >
      <legend className={LABEL_CLASS}>
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {[
          { value: true, text: yesLabel },
          { value: false, text: noLabel },
        ].map((option) => (
          <label
            key={option.text}
            htmlFor={`${id}-${option.value}`}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-white/70 bg-white/45 px-4 py-2 text-sm font-medium text-forest transition has-checked:border-forest/40 has-checked:bg-forest/10"
          >
            <input
              id={`${id}-${option.value}`}
              type="radio"
              name={id}
              checked={value === option.value}
              onChange={() =>
                setValue(name, option.value, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              className="h-4 w-4 accent-forest"
            />
            {option.text}
          </label>
        ))}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-snug text-forest/65">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[11px] font-semibold leading-snug text-red-700"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Checkbox + switch                                                   */
/* ------------------------------------------------------------------ */

type CheckboxFieldProps = {
  name: AdmissionFieldName;
  label: string;
  description?: string;
  required?: boolean;
  className?: string;
};

export function CheckboxField({
  name,
  label,
  description,
  required,
  className,
}: CheckboxFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);

  return (
    <div className={cx("space-y-1", className)}>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/70 bg-white/45 p-3.5 text-sm text-forest transition hover:bg-white/60"
      >
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
          {...register(name)}
        />
        <span>
          <span className="block font-medium leading-snug">
            {label}
            {required ? (
              <span className="ml-0.5 text-red-600" aria-hidden="true">
                *
              </span>
            ) : null}
          </span>
          {description ? (
            <span className="mt-0.5 block text-[11px] leading-snug text-forest/65">
              {description}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-[11px] font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type SwitchFieldProps = {
  name: AdmissionFieldName;
  label: string;
  description?: string;
  className?: string;
  onCheckedChange?: (checked: boolean) => void;
};

export function SwitchField({
  name,
  label,
  description,
  className,
  onCheckedChange,
}: SwitchFieldProps) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const id = toId(name);
  const error = getErrorMessage(errors, name);
  const checked = Boolean(watch(name));

  return (
    <div className={cx("space-y-1", className)}>
      <label
        htmlFor={id}
        className={cx(
          "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition",
          checked
            ? "border-forest/35 bg-forest/8"
            : "border-white/70 bg-white/45 hover:bg-white/60",
        )}
      >
        <span className="relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center">
          <input
            id={id}
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={checked}
            aria-checked={checked}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              const next = event.target.checked;
              setValue(name, next, {
                shouldValidate: true,
                shouldDirty: true,
              });
              onCheckedChange?.(next);
            }}
          />
          <span
            aria-hidden="true"
            className={cx(
              "absolute inset-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-forest peer-focus-visible:ring-offset-2",
              checked ? "bg-forest" : "bg-forest/20",
            )}
          />
          <span
            aria-hidden="true"
            className={cx(
              "absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
              checked && "translate-x-4",
            )}
          />
        </span>
        <span>
          <span className="block text-sm font-medium leading-snug text-forest">
            {label}
          </span>
          {description ? (
            <span className="mt-0.5 block text-[11px] leading-snug text-forest/65">
              {description}
            </span>
          ) : null}
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-[11px] font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* File upload                                                         */
/* ------------------------------------------------------------------ */

type FileFieldProps = {
  name: AdmissionFilePath;
  label: string;
  required?: boolean;
  hint?: string;
  accept?: string;
  maxSizeMB?: number;
  imageOnly?: boolean;
  className?: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileField({
  name,
  label,
  required,
  hint,
  accept = DOCUMENT_ACCEPT_ATTR,
  maxSizeMB = MAX_ADMISSION_FILE_SIZE_MB,
  imageOnly = false,
  className,
}: FileFieldProps) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<AdmissionData>();
  const inputRef = useRef<HTMLInputElement>(null);
  const [clientError, setClientError] = useState<string>();
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationNote, setOptimizationNote] = useState<string>();
  const fallbackId = useId();
  const id = `${toId(name)}-${fallbackId}`;
  const file = watch(name) as unknown as File | null;
  const error = getErrorMessage(errors, name) ?? clientError;
  const isImageOnlyField = imageOnly || !accept.toLowerCase().includes("pdf");

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setClientError(undefined);
    setOptimizationNote(undefined);

    if (!selected) {
      setValue(name, null as never, {
        shouldValidate: true,
        shouldDirty: true,
      });
      return;
    }

    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    const typeCheck = validateAdmissionFile(selected, {
      imageOnly: isImageOnlyField,
      // Allow oversized JPEG/PNG camera shots (> 2 MB) to attempt downscaling
      // first, while still immediately blocking disallowed types / SVGs / empty files.
      maxSizeBytes: Number.MAX_SAFE_INTEGER,
    });

    if (!typeCheck.ok) {
      setClientError(typeCheck.message);
      event.target.value = "";
      return;
    }

    setIsOptimizing(true);
    let finalFile = selected;
    try {
      const optimized = await maybeDownscaleCameraImage(selected);
      finalFile = optimized.file;
      if (optimized.downscaled) {
        setOptimizationNote(
          `Optimized from ${formatBytes(optimized.originalSize)} to ${formatBytes(finalFile.size)}`,
        );
      }
    } finally {
      setIsOptimizing(false);
    }

    const finalCheck = validateAdmissionFile(finalFile, {
      imageOnly: isImageOnlyField,
      maxSizeBytes,
    });

    if (!finalCheck.ok) {
      setOptimizationNote(undefined);
      setClientError(finalCheck.message);
      event.target.value = "";
      return;
    }

    setValue(name, finalFile as never, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  function clearFile() {
    setClientError(undefined);
    setOptimizationNote(undefined);
    setValue(name, null as never, {
      shouldValidate: true,
      shouldDirty: true,
    });
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className={cx("w-full space-y-1.5", className)}>
      <p className={LABEL_CLASS}>
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </p>

      <div
        className={cx(
          "w-full rounded-xl border border-dashed p-3.5 transition",
          error
            ? "border-red-400 bg-red-50/50"
            : file
              ? "border-forest/35 bg-forest/5"
              : "border-forest/25 bg-white/40",
        )}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          className="peer sr-only w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          aria-required={required || undefined}
          onChange={handleChange}
        />

        {isOptimizing ? (
          <div className="flex items-center justify-center py-3 text-xs font-semibold text-forest/75">
            Optimizing image for upload…
          </div>
        ) : file ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-forest">
                {file.name}
              </p>
              <p className="text-[11px] text-forest/65">
                {optimizationNote
                  ? `${optimizationNote} · Ready to upload`
                  : `${formatBytes(file.size)} · Ready to upload`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor={id}
                className="cursor-pointer rounded-full border border-forest/20 bg-white/60 px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-white"
              >
                Replace
              </label>
              <button
                type="button"
                onClick={clearFile}
                className="rounded-full px-3 py-1.5 text-[11px] font-semibold text-red-700 transition hover:bg-red-50"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor={id}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-4 py-3 text-center text-forest transition peer-focus-visible:ring-2 peer-focus-visible:ring-forest peer-focus-visible:ring-offset-2"
          >
            <span className="text-sm font-semibold">
              Choose a file<span className="sr-only"> for {label}</span>
            </span>
            <span className="text-[11px] text-forest/60">
              {isImageOnlyField
                ? `JPG, PNG or WebP · max ${maxSizeMB} MB`
                : `PDF, JPG, PNG or WebP · max ${maxSizeMB} MB`}
            </span>
          </label>
        )}
      </div>

      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-snug text-forest/65">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[11px] font-semibold leading-snug text-red-700"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section + signature                                                 */
/* ------------------------------------------------------------------ */

type FormSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function FormSection({
  title,
  description,
  children,
  className,
}: FormSectionProps) {
  const id = `section-${toId(title)}`;

  return (
    <section aria-labelledby={id} className={cx(SECTION_CLASS, className)}>
      <div className="mb-4">
        <h4 id={id} className="font-serif text-lg font-bold text-forest">
          {title}
        </h4>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-forest/65">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

type SignatureBlockFieldProps = {
  base:
    | "consents.media.signature"
    | "consents.financial.signature"
    | "consents.medical.signature";
  title: string;
  description: string;
};

export function SignatureBlockField({
  base,
  title,
  description,
}: SignatureBlockFieldProps) {
  const { watch } = useFormContext<AdmissionData>();
  const signature = watch(`${base}.signature` as AdmissionFieldName) as string;

  return (
    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
      <div className="mb-3">
        <p className="text-sm font-semibold text-forest">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-forest/65">
          {description}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          name={`${base}.parentName` as AdmissionFieldName}
          label="Parent / Guardian Name"
          required
          autoComplete="name"
        />
        <TextField
          name={`${base}.date` as AdmissionFieldName}
          label="Date"
          required
          type="date"
        />
      </div>
      <TextField
        name={`${base}.signature` as AdmissionFieldName}
        label="Signature"
        required
        placeholder="Type your full legal name to sign"
        hint="A typed signature carries the same intent as a handwritten one."
        className="mt-4"
        inputClassName="font-serif text-lg italic"
      />
      {signature ? (
        <p
          aria-hidden="true"
          className="mt-2 rounded-xl border border-forest/10 bg-white/50 px-4 py-2 font-serif text-2xl italic text-forest/80"
        >
          {signature}
        </p>
      ) : null}
    </div>
  );
}
