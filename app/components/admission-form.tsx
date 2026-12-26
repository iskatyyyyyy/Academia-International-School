"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  FormProvider,
  useForm,
  useWatch,
  type FieldErrors,
  type Resolver,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ADMISSION_STEP_COUNT,
  getAdmissionStepSchema,
  admissionDefaults,
  admissionSchema,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";
import { AdmissionStepEnrollment } from "./admission-step-enrollment";
import { AdmissionStepStudent } from "./admission-step-student";
import { AdmissionStepParents } from "./admission-step-parents";
import { AdmissionStepAcademic } from "./admission-step-academic";
import { AdmissionStepMedical } from "./admission-step-medical";
import { AdmissionStepConsents } from "./admission-step-consents";

/* ------------------------------------------------------------------ */
/* Public contract                                                     */
/* ------------------------------------------------------------------ */

export type AdmissionSubmitResult = {
  reference: string;
  /** Non-blocking note shown on the success screen (e.g. email delivery). */
  notice?: string;
};

export type AdmissionFormProps = {
  /**
   * Persistence adapter. Return the school's reference number so the success
   * screen can show it. When omitted, the form stays useful as a UI demo and
   * mints a local reference without sending anything.
   */
  onSubmit?: (
    data: AdmissionData,
    onProgress?: (status: string) => void,
  ) => Promise<AdmissionSubmitResult | void>;
  className?: string;
};

const ADMISSION_DRAFT_STORAGE_KEY = "ais-admission-draft-v1";

/**
 * Strips all File blobs, honeypot values, and sensitive government/health ID
 * numbers (QID, Passport, Hamad Health Card) before saving a session draft.
 */
function buildSanitizedAdmissionDraft(values: AdmissionData): AdmissionData {
  return {
    ...values,
    bot_check: "",
    student: {
      ...values.student,
      qid: "",
      passportNo: "",
      photo: null,
    },
    parents: {
      ...values.parents,
      father: {
        ...values.parents.father,
        qid: "",
        passportNo: "",
      },
      mother: {
        ...values.parents.mother,
        qid: "",
        passportNo: "",
      },
    },
    academic: {
      ...values.academic,
      arabicAExemption: null,
      officialDiagnosisFile: null,
    },
    medical: {
      ...values.medical,
      hamadHealthCardNo: "",
    },
    documents: { ...admissionDefaults.documents },
  };
}

function hasMeaningfulAdmissionDraft(values: AdmissionData): boolean {
  return Boolean(
    values.enrollment.category ||
      values.enrollment.gradeLevel ||
      values.student.firstName.trim() ||
      values.student.familyName.trim() ||
      values.parents.father.name.trim() ||
      values.parents.mother.name.trim(),
  );
}

function readAdmissionDraft(): AdmissionData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ADMISSION_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdmissionData>;
    if (!parsed || typeof parsed !== "object") return null;

    const merged: AdmissionData = {
      ...admissionDefaults,
      bot_check: "",
      enrollment: {
        ...admissionDefaults.enrollment,
        ...(parsed.enrollment ?? {}),
      },
      student: {
        ...admissionDefaults.student,
        ...(parsed.student ?? {}),
        qid: "",
        passportNo: "",
        photo: null,
        educationHistory: Array.isArray(parsed.student?.educationHistory)
          ? parsed.student.educationHistory
          : admissionDefaults.student.educationHistory,
      },
      parents: {
        ...admissionDefaults.parents,
        ...(parsed.parents ?? {}),
        father: {
          ...admissionDefaults.parents.father,
          ...(parsed.parents?.father ?? {}),
          qid: "",
          passportNo: "",
        },
        mother: {
          ...admissionDefaults.parents.mother,
          ...(parsed.parents?.mother ?? {}),
          qid: "",
          passportNo: "",
        },
        address: {
          ...admissionDefaults.parents.address,
          ...(parsed.parents?.address ?? {}),
        },
        emergencyContacts:
          Array.isArray(parsed.parents?.emergencyContacts) &&
          parsed.parents.emergencyContacts.length > 0
            ? parsed.parents.emergencyContacts
            : admissionDefaults.parents.emergencyContacts,
      },
      academic: {
        ...admissionDefaults.academic,
        ...(parsed.academic ?? {}),
        arabicAExemption: null,
        officialDiagnosisFile: null,
        languagePreferences:
          Array.isArray(parsed.academic?.languagePreferences) &&
          parsed.academic.languagePreferences.length === 3
            ? parsed.academic.languagePreferences
            : admissionDefaults.academic.languagePreferences,
      },
      medical: {
        ...admissionDefaults.medical,
        ...(parsed.medical ?? {}),
        hamadHealthCardNo: "",
        conditions: {
          ...admissionDefaults.medical.conditions,
          ...(parsed.medical?.conditions ?? {}),
        },
        allergies: {
          ...admissionDefaults.medical.allergies,
          ...(parsed.medical?.allergies ?? {}),
        },
        surgeries: {
          ...admissionDefaults.medical.surgeries,
          ...(parsed.medical?.surgeries ?? {}),
        },
        physicalRestrictions: {
          ...admissionDefaults.medical.physicalRestrictions,
          ...(parsed.medical?.physicalRestrictions ?? {}),
        },
        longTermMedication: {
          ...admissionDefaults.medical.longTermMedication,
          ...(parsed.medical?.longTermMedication ?? {}),
        },
        permissions: {
          ...admissionDefaults.medical.permissions,
          ...(parsed.medical?.permissions ?? {}),
        },
        vaccinations: Array.isArray(parsed.medical?.vaccinations)
          ? parsed.medical.vaccinations
          : admissionDefaults.medical.vaccinations,
      },
      consents: {
        ...admissionDefaults.consents,
        media: {
          ...admissionDefaults.consents.media,
          ...(parsed.consents?.media ?? {}),
          signature: {
            ...admissionDefaults.consents.media.signature,
            ...(parsed.consents?.media?.signature ?? {}),
          },
        },
        financial: {
          ...admissionDefaults.consents.financial,
          ...(parsed.consents?.financial ?? {}),
          signature: {
            ...admissionDefaults.consents.financial.signature,
            ...(parsed.consents?.financial?.signature ?? {}),
          },
        },
        privacy: {
          ...admissionDefaults.consents.privacy,
          ...(parsed.consents?.privacy ?? {}),
        },
        medical: {
          ...admissionDefaults.consents.medical,
          signature: {
            ...admissionDefaults.consents.medical.signature,
            ...(parsed.consents?.medical?.signature ?? {}),
          },
        },
      },
      documents: { ...admissionDefaults.documents },
    };

    return hasMeaningfulAdmissionDraft(merged) ? merged : null;
  } catch {
    return null;
  }
}

function clearAdmissionDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ADMISSION_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors in private browsing modes.
  }
}

/* ------------------------------------------------------------------ */
/* Step metadata                                                       */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    id: "enrollment",
    label: "Category",
    title: "Enrollment category",
    description:
      "Choose Pre-KG / KG or Primary / Secondary, then the exact grade. This unlocks the rest of the application and selects grade-specific requirements.",
  },
  {
    id: "student",
    label: "Student",
    title: "Student & education",
    description:
      "Personal details, nationality, language background, a recent photo, and previous schooling.",
  },
  {
    id: "parents",
    label: "Parents",
    title: "Parents & contacts",
    description:
      "Guardian details, family logistics, the residential address, and emergency contacts.",
  },
  {
    id: "academic",
    label: "Academic",
    title: "Academic & additional needs",
    description:
      "Language programme, readiness, learning support, behavioural history, and diagnosis.",
  },
  {
    id: "medical",
    label: "Medical",
    title: "Medical & permissions",
    description:
      "Health card, conditions, allergies, medication, emergency permissions, and vaccinations.",
  },
  {
    id: "consents",
    label: "Consents",
    title: "Consents & documents",
    description:
      "Media choices, financial acknowledgments, PDPPL consent, e-signatures, and the document checklist.",
  },
] as const;

function stepIndexForPath(path: string): number {
  if (path.startsWith("enrollment.")) return 0;
  if (path.startsWith("student.")) return 1;
  if (path.startsWith("parents.")) return 2;
  if (path.startsWith("academic.")) return 3;
  if (path.startsWith("medical.")) return 4;
  return 5;
}

function findFirstErrorPath(
  value: unknown,
  prefix = "",
): string | undefined {
  if (!value || typeof value !== "object") return undefined;

  const record = value as Record<string, unknown>;
  if (typeof record.message === "string") {
    return prefix;
  }

  for (const [key, child] of Object.entries(record)) {
    if (key === "ref" || key === "type" || key === "types") continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const found = findFirstErrorPath(child, path);
    if (found) return found;
  }

  return undefined;
}

function localReference(): string {
  return `AIS-ADM-${Date.now().toString(36).toUpperCase()}`;
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m0 0l-6-6m6 6l-6 6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v8a1 1 0 01-1 1H6a1 1 0 01-1-1v-8a1 1 0 011-1z"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Stepper                                                             */
/* ------------------------------------------------------------------ */

function Stepper({
  current,
  maxReached,
  enrollmentReady,
  onSelect,
}: {
  current: number;
  maxReached: number;
  enrollmentReady: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <nav aria-label="Application progress">
      <ol className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
        {STEPS.map((step, index) => {
          const isCurrent = index === current;
          const isComplete = index < maxReached;
          const isReachable =
            index === 0 || (enrollmentReady && index <= maxReached);

          return (
            <li key={step.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(index)}
                disabled={!isReachable}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${step.title}${
                  isComplete ? " (completed)" : isCurrent ? " (current)" : ""
                }`}
                className="group flex w-full flex-col items-center gap-1.5 rounded-lg px-1 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:cursor-not-allowed"
              >
                <span
                  className={[
                    "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition sm:h-9 sm:w-9",
                    isCurrent
                      ? "border-forest bg-forest text-white shadow-sm"
                      : isComplete
                        ? "border-forest/20 bg-forest/10 text-forest group-hover:bg-forest/15"
                        : "border-white/70 bg-white/45 text-forest/45",
                  ].join(" ")}
                >
                  {isComplete ? <CheckIcon className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span
                  className={[
                    "w-full truncate text-[10px] font-semibold leading-tight sm:text-[11px]",
                    isCurrent
                      ? "text-forest"
                      : isComplete
                        ? "text-forest/75"
                        : "text-forest/45",
                  ].join(" ")}
                >
                  {step.label}
                </span>
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-white/45"
                >
                  <span
                    className={[
                      "block h-full rounded-full transition-all duration-300",
                      isComplete || isCurrent ? "bg-forest" : "bg-transparent",
                    ].join(" ")}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Parent form                                                         */
/* ------------------------------------------------------------------ */

export function AdmissionForm({
  onSubmit,
  className,
}: AdmissionFormProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [submitted, setSubmitted] = useState<{
    reference: string;
    studentName: string;
    gradeLevel: string;
  } | null>(null);
  const [invalidStep, setInvalidStep] = useState<number | null>(null);
  const [maxStepReached, setMaxStepReached] = useState(0);
  const [submitStatus, setSubmitStatus] = useState("Uploading documents…");
  const [draftRestored, setDraftRestored] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);
  const submitLockRef = useRef(false);
  const draftHydratedRef = useRef(false);

  const activeSchema =
    stepIndex === ADMISSION_STEP_COUNT - 1
      ? admissionSchema
      : getAdmissionStepSchema(stepIndex);

  const resolver = useMemo(
    () =>
      zodResolver(activeSchema) as unknown as Resolver<AdmissionData>,
    [activeSchema],
  );

  const methods = useForm<AdmissionData>({
    resolver,
    defaultValues: admissionDefaults,
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldUnregister: false,
    shouldFocusError: true,
  });

  const {
    handleSubmit,
    reset,
    register,
    formState: { isSubmitting },
  } = methods;

  const watchedValues = useWatch({ control: methods.control });
  const stepIsValid = useMemo(
    () => activeSchema.safeParse(watchedValues).success,
    [activeSchema, watchedValues],
  );
  const enrollmentReady = Boolean(
    watchedValues.enrollment?.category && watchedValues.enrollment?.gradeLevel,
  );

  // Restore non-sensitive session draft once on mount (in a rAF callback to
  // avoid hydration mismatch and synchronous setState inside an effect).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = readAdmissionDraft();
      draftHydratedRef.current = true;
      if (saved) {
        reset(saved);
        setDraftRestored(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [reset]);

  // Persist non-sensitive fields to sessionStorage (debounced), never storing
  // files, QID/Passport numbers, Hamad Health Card numbers, or honeypot fields.
  useEffect(() => {
    if (!draftHydratedRef.current || submitted || typeof window === "undefined") {
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        const currentValues = methods.getValues();
        if (!hasMeaningfulAdmissionDraft(currentValues)) {
          window.sessionStorage.removeItem(ADMISSION_DRAFT_STORAGE_KEY);
          return;
        }
        const sanitized = buildSanitizedAdmissionDraft(currentValues);
        window.sessionStorage.setItem(
          ADMISSION_DRAFT_STORAGE_KEY,
          JSON.stringify(sanitized),
        );
      } catch {
        // Ignore storage quota or private-mode errors.
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [methods, submitted, watchedValues]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    document
      .getElementById("admission-form-top")
      ?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    headingRef.current?.focus({ preventScroll: true });
  }, [stepIndex]);

  async function finishSubmission(values: AdmissionData) {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitStatus("Uploading documents…");

    try {
      const result = onSubmit
        ? await onSubmit(values, (status) => setSubmitStatus(status))
        : undefined;
      const reference = result?.reference ?? localReference();

      const studentName = [values.student.firstName, values.student.familyName]
        .filter(Boolean)
        .join(" ");

      clearAdmissionDraft();
      setDraftRestored(false);
      setSubmitted({
        reference,
        studentName,
        gradeLevel: values.enrollment.gradeLevel,
      });

      if (result?.notice) {
        toast.warning("Application received", {
          description: result.notice,
        });
      } else {
        toast.success("Application received", {
          description: `Your reference is ${reference}.`,
        });
      }
    } catch (error) {
      toast.error("Application not submitted", {
        description:
          error instanceof Error
            ? error.message
            : "We could not submit the application. Please try again.",
      });
    } finally {
      submitLockRef.current = false;
    }
  }

  async function onValid(values: AdmissionData) {
    setInvalidStep(null);

    if (stepIndex < ADMISSION_STEP_COUNT - 1) {
      setMaxStepReached((current) =>
        Math.max(current, Math.min(stepIndex + 1, ADMISSION_STEP_COUNT - 1)),
      );
      setStepIndex((current) =>
        Math.min(current + 1, ADMISSION_STEP_COUNT - 1),
      );
      return;
    }

    await finishSubmission(values);
  }

  function onInvalid(errors: FieldErrors<AdmissionData>) {
    const firstPath = findFirstErrorPath(errors);
    if (!firstPath) return;

    const target = stepIndexForPath(firstPath);
    setInvalidStep(target);
    if (target !== stepIndex) {
      setStepIndex(target);
    }
  }

  function goBack() {
    setInvalidStep(null);
    setStepIndex((current) => Math.max(0, current - 1));
  }

  function restart() {
    clearAdmissionDraft();
    reset(admissionDefaults);
    setStepIndex(0);
    setMaxStepReached(0);
    setSubmitted(null);
    setInvalidStep(null);
    setDraftRestored(false);
    isFirstRender.current = true;
  }

  function renderStep(): ReactNode {
    switch (stepIndex) {
      case 0:
        return <AdmissionStepEnrollment />;
      case 1:
        return <AdmissionStepStudent />;
      case 2:
        return <AdmissionStepParents />;
      case 3:
        return <AdmissionStepAcademic />;
      case 4:
        return <AdmissionStepMedical />;
      case 5:
        return <AdmissionStepConsents />;
      default:
        return <AdmissionStepEnrollment />;
    }
  }

  if (submitted) {
    return (
      <div
        className={[
          "animate-fade-in rounded-3xl border border-white/50 bg-white/35 p-6 text-center shadow-xl backdrop-blur-md motion-reduce:animate-none sm:p-10",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest/10 text-forest">
          <CheckIcon className="h-7 w-7" />
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-forest/55">
          Application received
        </p>
        <h3 className="mt-1 font-serif text-2xl font-bold text-forest sm:text-3xl">
          Thank you{submitted.studentName ? `, ${submitted.studentName}` : ""}
        </h3>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-forest/70">
          Your application for {submitted.gradeLevel} has been submitted. The
          Admissions team will review the documents and contact you within two
          working days to arrange the next assessment step.
        </p>

        <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-white/70 bg-white/55 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest/55">
            Your reference
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-forest">
            {submitted.reference}
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-forest/10 bg-forest/5 p-4 text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-forest/60">
            What happens next
          </p>
          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-forest/75">
            <li>1. Admissions checks your documents and eligibility.</li>
            <li>2. We call you to book the classroom readiness assessment.</li>
            <li>3. The school confirms the placement and start date.</li>
          </ol>
        </div>

        <button
          type="button"
          onClick={restart}
          className="mt-6 rounded-full border border-forest/20 bg-white/50 px-6 py-2.5 text-xs font-semibold text-forest transition hover:bg-white/80"
        >
          Start another application
        </button>
      </div>
    );
  }

  const isLastStep = stepIndex === ADMISSION_STEP_COUNT - 1;
  const step = STEPS[stepIndex];

  return (
    <div
      className={[
        "rounded-3xl border border-white/50 bg-white/30 p-5 shadow-xl backdrop-blur-md sm:p-7 md:p-8",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div id="admission-form-top" className="scroll-mt-28">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-forest/55">
              Admissions · Pre-KG → Grade 12 · 2026/27
            </p>
            <h3
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 font-serif text-2xl font-bold leading-tight text-forest focus:outline-none sm:text-3xl"
            >
              Step {stepIndex + 1}: {step.title}
            </h3>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-forest/65 sm:text-sm">
              {step.description}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/70 bg-white/55 px-3 py-1.5 text-[11px] font-semibold text-forest">
            <LockIcon />
            Secure application
          </span>
        </div>

        <p aria-live="polite" className="sr-only">
          Step {stepIndex + 1} of {ADMISSION_STEP_COUNT}: {step.title}
        </p>

        <div className="mt-5">
          <Stepper
            current={stepIndex}
            maxReached={maxStepReached}
            enrollmentReady={enrollmentReady}
            onSelect={(index) => {
              if (index === 0 || (enrollmentReady && index <= maxStepReached)) {
                setInvalidStep(null);
                setStepIndex(index);
              }
            }}
          />
        </div>
      </div>

      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onValid, onInvalid)(event);
        }}
        aria-busy={isSubmitting}
        className="mt-6 space-y-5"
      >
        {draftRestored ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-white/55 px-4 py-3 text-xs text-forest">
            <p className="leading-relaxed">
              Your previous text entries from this session were restored. ID
              numbers (QID / Passport) and uploaded files are never saved and
              must be re-entered.
            </p>
            <button
              type="button"
              onClick={restart}
              className="shrink-0 rounded-full border border-forest/20 bg-white/70 px-3 py-1 font-semibold text-forest transition hover:bg-white"
            >
              Clear draft
            </button>
          </div>
        ) : null}

        {/*
          Honeypot: hidden from real users and assistive technology. Bots that
          auto-fill every input will populate this field, and the server action
          will abort the submission before sending email or writing to the DB.
        */}
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="admission-bot-check">Website</label>
          <input
            id="admission-bot-check"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("bot_check")}
          />
        </div>

        <FormProvider {...methods}>
          <div
            key={step.id}
            className="animate-fade-in motion-reduce:animate-none"
          >
            {renderStep()}
          </div>
        </FormProvider>

        {invalidStep !== null ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50/90 p-4 text-xs leading-relaxed text-red-800"
          >
            <p className="font-bold">Some fields need your attention</p>
            <p className="mt-1">
              Review the highlighted fields in step {invalidStep + 1} (
              {STEPS[invalidStep].label}) before continuing.
            </p>
          </div>
        ) : null}

        <div className="flex flex-col-reverse items-stretch gap-3 border-t border-forest/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={stepIndex === 0 || isSubmitting}
            className="rounded-full border border-forest/20 bg-white/50 px-6 py-3 text-sm font-semibold text-forest transition hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>

          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="text-center sm:text-right">
              <p className="text-[11px] font-medium text-forest/55">
                Step {stepIndex + 1} of {ADMISSION_STEP_COUNT} ·{" "}
                {isLastStep ? "Final check" : "About 15 minutes in total"}
              </p>
              {!stepIsValid && !isSubmitting ? (
                <p className="mt-0.5 text-[11px] font-semibold text-amber-700">
                  Complete the required fields to{" "}
                  {isLastStep ? "submit" : "continue"}.
                </p>
              ) : null}
            </div>
            <button
              type="submit"
              disabled={!stepIsValid || isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-7 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting
                ? submitStatus
                : isLastStep
                  ? "Submit application"
                  : "Continue"}
              {!isSubmitting ? <ArrowIcon /> : null}
            </button>
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {isSubmitting ? submitStatus : ""}
        </p>
      </form>
    </div>
  );
}
