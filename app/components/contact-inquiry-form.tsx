"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { sendTicketEmail } from "@/app/actions/sendTicketEmail";

const CONTACT_DRAFT_STORAGE_KEY = "ais-contact-draft-v1";

const FIELD =
  "w-full min-w-0 rounded-2xl border border-white/50 bg-white/40 px-4 py-3 text-sm text-forest backdrop-blur-sm transition-colors placeholder:text-forest/60 focus:border-forest focus:bg-white/60 focus:outline-none focus:ring-1 focus:ring-forest";
const LABEL =
  "mb-2 block text-xs font-semibold uppercase tracking-wider text-forest";

const DEPARTMENT_OPTIONS = [
  { value: "admissions", label: "Admissions Desk (KG to Grade 6)" },
  { value: "general", label: "General Campus Inquiry" },
] as const;

const GRADE_OPTIONS = [
  { value: "", label: "Please select a grade entry cohort..." },
  { value: "kg1", label: "Early Years (KG1 - Age 3 to 4)" },
  { value: "kg2", label: "Kindergarten (KG2 - Age 4 to 5)" },
  { value: "lower_primary", label: "Lower Primary (Grades 1 – 3)" },
  { value: "upper_primary", label: "Upper Primary (Grades 4 – 6)" },
] as const;

type ContactDraft = {
  parent_name: string;
  email: string;
  mobile: string;
  department: string;
  grade_level: string;
  message: string;
};

const EMPTY_DRAFT: ContactDraft = {
  parent_name: "",
  email: "",
  mobile: "",
  department: "admissions",
  grade_level: "",
  message: "",
};

function readContactDraft(): ContactDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CONTACT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ContactDraft>;
    return {
      parent_name: typeof parsed.parent_name === "string" ? parsed.parent_name : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      mobile: typeof parsed.mobile === "string" ? parsed.mobile : "",
      department:
        parsed.department === "general" || parsed.department === "admissions"
          ? parsed.department
          : "admissions",
      grade_level: typeof parsed.grade_level === "string" ? parsed.grade_level : "",
      message: typeof parsed.message === "string" ? parsed.message : "",
    };
  } catch {
    return null;
  }
}

function clearContactDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CONTACT_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors in private browsing modes.
  }
}

export function ContactInquiryForm() {
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_DRAFT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState("Submitting inquiry…");
  const [dataConsent, setDataConsent] = useState(false);
  const submitLockRef = useRef(false);
  const hydratedDraftRef = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = readContactDraft();
      hydratedDraftRef.current = true;
      if (saved) {
        setDraft(saved);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!hydratedDraftRef.current || typeof window === "undefined") return;
    const hasContent = Boolean(
      draft.parent_name ||
        draft.email ||
        draft.mobile ||
        draft.grade_level ||
        draft.message ||
        draft.department !== "admissions",
    );

    const timer = window.setTimeout(() => {
      try {
        if (!hasContent) {
          window.sessionStorage.removeItem(CONTACT_DRAFT_STORAGE_KEY);
        } else {
          window.sessionStorage.setItem(
            CONTACT_DRAFT_STORAGE_KEY,
            JSON.stringify(draft),
          );
        }
      } catch {
        // Ignore storage quota or private-mode errors.
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [draft]);

  function updateField<K extends keyof ContactDraft>(
    key: K,
    value: ContactDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitLockRef.current || isSubmitting) return;

    /*
     * The checkbox is `required`, so the browser normally blocks this. Keep an
     * explicit guard as well for programmatic submits and assistive tech.
     */
    if (!dataConsent) {
      toast.error("Consent required", {
        description:
          "Please tick the data privacy consent box before submitting your inquiry.",
      });
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    const parentName = draft.parent_name.trim();
    const email = draft.email.trim();
    const mobileInput = draft.mobile.trim();
    const department = draft.department || "admissions";
    const gradeValue = draft.grade_level;
    const message = draft.message.trim();

    const departmentLabel =
      DEPARTMENT_OPTIONS.find((option) => option.value === department)?.label ??
      "General Campus Inquiry";

    const gradeLabel = gradeValue
      ? (GRADE_OPTIONS.find((option) => option.value === gradeValue)?.label ??
        gradeValue)
      : "";

    // The UI shows a fixed +974 prefix, so store the full international number.
    const mobile = mobileInput ? `+974 ${mobileInput}` : "";

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitStatus("Submitting inquiry…");

    const statusTimer = window.setTimeout(() => {
      setSubmitStatus("Sending confirmation…");
    }, 900);

    try {
      const result = await sendTicketEmail({
        parent_name: parentName,
        email,
        mobile,
        department: departmentLabel,
        grade_level: gradeLabel,
        message,
        // Required data-processing consent, enforced again server-side.
        data_consent: true,
        // Hidden anti-bot field. Real users leave this empty.
        bot_check: String(formData.get("bot_check") ?? ""),
      });

      if ("error" in result) {
        toast.error("Message not sent", { description: result.error });
        return;
      }

      form.reset();
      setDraft(EMPTY_DRAFT);
      setDataConsent(false);
      clearContactDraft();
      toast.success("Message sent successfully", {
        description:
          "Thank you for reaching out. An admissions or department officer will reply to your email within 24 business hours.",
      });
    } catch {
      toast.error("Message not sent", {
        description:
          "We could not send your message right now. Please try again in a moment, or email info@academiaedu.org.",
      });
    } finally {
      window.clearTimeout(statusTimer);
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} aria-busy={isSubmitting}>
      {/*
        Honeypot: hidden from real users and assistive technology. Bots that
        auto-fill every input will populate this field, and the server action
        will abort the submission before sending email or writing to the DB.
      */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="contact-bot-check">Website</label>
        <input
          id="contact-bot-check"
          name="bot_check"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="parent_name" className={LABEL}>
            Parent / Guardian Name *
          </label>
          <input
            id="parent_name"
            name="parent_name"
            className={FIELD}
            placeholder="e.g. Fatima Al-Kuwari"
            type="text"
            minLength={2}
            maxLength={120}
            value={draft.parent_name}
            onChange={(event) => updateField("parent_name", event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="email" className={LABEL}>
            Email Address *
          </label>
          <input
            id="email"
            name="email"
            className={FIELD}
            placeholder="name@domain.qa"
            type="email"
            maxLength={254}
            value={draft.email}
            onChange={(event) => updateField("email", event.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="mobile" className={LABEL}>
            Mobile / WhatsApp (+974) *
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-sm font-medium text-forest/70">
              +974
            </span>
            <input
              id="mobile"
              name="mobile"
              className={`${FIELD} pl-16`}
              placeholder="5500 0000"
              type="tel"
              maxLength={20}
              value={draft.mobile}
              onChange={(event) => updateField("mobile", event.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <label htmlFor="department" className={LABEL}>
            Inquiring Department *
          </label>
          <select
            id="department"
            name="department"
            className={FIELD}
            value={draft.department}
            onChange={(event) => updateField("department", event.target.value)}
          >
            {DEPARTMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="grade_level" className={LABEL}>
          Child&apos;s Expected Grade Level (2025/26)
        </label>
        <select
          id="grade_level"
          name="grade_level"
          className={FIELD}
          value={draft.grade_level}
          onChange={(event) => updateField("grade_level", event.target.value)}
        >
          {GRADE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="message" className={LABEL}>
          Your Inquiry or Questions *
        </label>
        <textarea
          id="message"
          name="message"
          className={`${FIELD} resize-none`}
          placeholder="Tell us how we can assist your child's educational pathway or request specific tour dates..."
          rows={4}
          minLength={10}
          maxLength={5000}
          value={draft.message}
          onChange={(event) => updateField("message", event.target.value)}
          required
        />
      </div>

      <div className="flex items-start gap-3 pt-1">
        <input
          id="data_consent"
          name="data_consent"
          type="checkbox"
          required
          checked={dataConsent}
          onChange={(event) => setDataConsent(event.target.checked)}
          aria-describedby="data-consent-note"
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-white/70 bg-white/40 text-forest focus:ring-forest"
        />
        <div>
          <label
            htmlFor="data_consent"
            className="cursor-pointer text-xs font-normal leading-normal tracking-normal text-forest/80"
          >
            I consent to the collection and processing of my personal data by
            Academia International School for the purpose of handling this
            inquiry. *
          </label>
          <p
            id="data-consent-note"
            className="mt-1 text-[11px] leading-normal text-forest/60"
          >
            Required. Your details are used only to respond to this inquiry.
          </p>
        </div>
      </div>

      <div className="pt-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center rounded-full bg-forest px-8 py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {isSubmitting ? submitStatus : "Submit Inquiry Message →"}
        </button>
        <p aria-live="polite" className="sr-only">
          {isSubmitting ? submitStatus : ""}
        </p>
      </div>
    </form>
  );
}
