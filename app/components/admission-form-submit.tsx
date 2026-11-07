"use client";

import { sendEnrollmentEmail } from "@/app/actions/sendEnrollmentEmail";
import type { AdmissionData } from "@/app/lib/admissions/admission-form";
import {
  collectionForAdmission,
  createAdmissionReference,
} from "@/app/lib/admissions/admission-records";
import { uploadAdmission } from "@/app/lib/admissions/admission-upload";
import { isHoneypotTripped } from "@/app/lib/security/honeypot";
import {
  AdmissionForm,
  type AdmissionSubmitResult,
} from "./admission-form";

/**
 * Client bridge between the six-step form and persistence.
 *
 * 1. The full application (documents included) is uploaded straight to
 *    PocketBase from the browser.
 * 2. Only the resulting record metadata is sent to `sendEnrollmentEmail`,
 *    which dispatches the Resend confirmation emails.
 *
 * This keeps multi-megabyte uploads out of the Server Action request body.
 */
export function AdmissionFormWithSubmit({
  className,
}: {
  className?: string;
}) {
  async function handleSubmit(
    data: AdmissionData,
  ): Promise<AdmissionSubmitResult> {
    /*
     * Bots that filled the honeypot skip storage entirely, but still hit the
     * action so the server can log the `[SECURITY BLOCK]` warning.
     */
    if (isHoneypotTripped(data)) {
      const reference = createAdmissionReference();

      await sendEnrollmentEmail({
        bot_check: data.bot_check,
        reference,
        recordId: "honeypot-blocked",
        collection: collectionForAdmission(data),
        enrollment: { gradeLevel: data.enrollment.gradeLevel },
        student: {
          firstName: data.student.firstName,
          middleName: data.student.middleName,
          familyName: data.student.familyName,
        },
        parents: {
          primaryContact: data.parents.primaryContact,
          father: {
            name: data.parents.father.name,
            email: data.parents.father.email,
          },
          mother: {
            name: data.parents.mother.name,
            email: data.parents.mother.email,
          },
        },
      });

      return { reference };
    }

    const upload = await uploadAdmission(data);

    if (!upload.ok) {
      throw new Error(upload.message);
    }

    try {
      const result = await sendEnrollmentEmail({
        bot_check: data.bot_check,
        reference: upload.reference,
        recordId: upload.recordId,
        collection: upload.collection,
        enrollment: { gradeLevel: data.enrollment.gradeLevel },
        student: {
          firstName: data.student.firstName,
          middleName: data.student.middleName,
          familyName: data.student.familyName,
        },
        parents: {
          primaryContact: data.parents.primaryContact,
          father: {
            name: data.parents.father.name,
            email: data.parents.father.email,
          },
          mother: {
            name: data.parents.mother.name,
            email: data.parents.mother.email,
          },
        },
      });

      if ("error" in result) {
        return {
          reference: upload.reference,
          notice: `Your application was saved, but the confirmation email could not be sent: ${result.error}`,
        };
      }

      return { reference: result.reference, notice: result.warning };
    } catch (error) {
      /*
       * The application is already stored. Surface a warning instead of an
       * error so the family does not submit a duplicate application.
       */
      console.error(
        "[admission-submit] Email dispatch failed after a successful upload:",
        error,
      );

      return {
        reference: upload.reference,
        notice:
          "Your application was saved, but the confirmation email could not be sent. Keep your reference and contact info@academiaedu.org if you need confirmation.",
      };
    }
  }

  return <AdmissionForm onSubmit={handleSubmit} className={className} />;
}
