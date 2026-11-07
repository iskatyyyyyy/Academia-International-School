"use client";

import { useState } from "react";
import { toast } from "sonner";

import { sendTicketEmail } from "@/app/actions/sendTicketEmail";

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

export function ContactInquiryForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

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

    const parentName = String(formData.get("parent_name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const mobileInput = String(formData.get("mobile") ?? "").trim();
    const department =
      String(formData.get("department") ?? "admissions") || "admissions";
    const gradeValue = String(formData.get("grade_level") ?? "");
    const message = String(formData.get("message") ?? "").trim();

    const departmentLabel =
      DEPARTMENT_OPTIONS.find((option) => option.value === department)?.label ??
      "General Campus Inquiry";

    const gradeLabel = gradeValue
      ? (GRADE_OPTIONS.find((option) => option.value === gradeValue)?.label ??
        gradeValue)
      : "";

    // The UI shows a fixed +974 prefix, so store the full international number.
    const mobile = mobileInput ? `+974 ${mobileInput}` : "";

    setIsSubmitting(true);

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
      setDataConsent(false);
      toast.success("Message sent successfully", {
        description:
          "Thank you for reaching out. An admissions or department officer will reply to your email within 24 business hours.",
      });
    } catch {
      toast.error("Message not sent", {
        description:
          "We could not send your message right now. Please try again in a moment.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {/*
        Honeypot: hidden from real users and assistive technology. Bots that
        auto-fill every input will populate this field, and the server action
        will abort the submission before sending email or writing to the DB.
      */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] top-auto h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="contact-bot-check">Leave this field empty</label>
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
            maxLength={120}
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
            defaultValue="admissions"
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
          defaultValue=""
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
          maxLength={5000}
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
          {isSubmitting ? "Sending Message…" : "Submit Inquiry Message →"}
        </button>
      </div>
    </form>
  );
}
