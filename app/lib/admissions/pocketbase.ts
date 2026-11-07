/**
 * PocketBase persistence for the Pre-KG ΓåÆ KG2 admission form.
 *
 * Writes the enrollment payload to the `enrollments_kg` collection and
 * returns the created record id (used for the confirmation email subject and
 * the Undertaking document link).
 */

import type { EnrollmentFormValues } from "./enrollment-schema";

const POCKETBASE_URL =
  process.env.POCKBASE_URL?.replace(/\/$/, "") ?? "http://localhost:8090";
export const POCKETBASE_COLLECTION_NAME = "enrollments_kg";

export type PocketBaseSaveResult = {
  ok: true;
  recordId: string;
};

export type PocketBaseError = {
  ok: false;
  message: string;
};

export type PocketBaseResult = PocketBaseSaveResult | PocketBaseError;

/**
 * Maps the nested Zod enrollment values to the flat field names used by the
 * `enrollments_kg` PocketBase collection.
 */
export function toPocketBaseFields(
  enrollment: EnrollmentFormValues,
): Record<string, unknown> {
  const student = (enrollment.student ?? {}) as Record<string, unknown>;
  const parents = (enrollment.parents ?? {}) as Record<string, unknown>;
  const father = (parents.father ?? {}) as Record<string, unknown>;
  const mother = (parents.mother ?? {}) as Record<string, unknown>;
  const academic = (enrollment.academic ?? {}) as Record<string, unknown>;
  const medical = (enrollment.medical ?? {}) as Record<string, unknown>;

  const str = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback);

  const address = (parents.residentialAddress ?? {}) as Record<string, unknown>;

  return {
    // Step 1 ΓÇö student
    student_first_name: str(student.firstName),
    student_middle_name: str(student.middleName) || null,
    student_family_name: str(student.familyName),
    student_address_doha: str(student.addressInDoha),
    student_email: str(student.email),
    student_dob: str(student.dob),
    student_religion: str(student.religion),
    student_gender: str(student.gender),
    student_country_of_birth: str(student.countryOfBirth),
    student_qid: str(student.qid) || null,
    student_passport: str(student.passport) || null,
    student_nationality_primary: str(student.nationalityPrimary),
    student_nationality_other: str(student.nationalityOther) || null,
    student_first_language: str(student.firstLanguage),
    student_second_language: str(student.secondLanguage) || null,

    siblings: enrollment.siblings ?? [],
    previous_education: enrollment.previousEducation ?? [],

    // Step 2 ΓÇö parents & contacts
    father_full_name: str(father.fullName),
    father_nationality: str(father.nationality),
    father_profession: str(father.profession),
    father_passport: str(father.passport) || null,
    father_qid: str(father.qid) || null,
    father_mobile: str(father.mobile),
    father_employer: str(father.employer),
    father_email: str(father.email),
    mother_full_name: str(mother.fullName),
    mother_nationality: str(mother.nationality),
    mother_profession: str(mother.profession),
    mother_passport: str(mother.passport) || null,
    mother_qid: str(mother.qid) || null,
    mother_mobile: str(mother.mobile),
    mother_employer: str(mother.employer),
    mother_email: str(mother.email),
    marital_status: str(parents.maritalStatus),
    primary_contact: str(parents.primaryContact),
    invoice_billed_to: str(parents.invoiceBilledTo),
    residential_area: str(address.area),
    residential_street: str(address.street),
    residential_zone: str(address.zone),
    residential_unit: str(address.unit) || null,
    residential_building: str(address.building) || null,
    emergency_contacts: enrollment.parents?.emergencyContacts ?? [],

    // Step 3 ΓÇö academic & needs
    language_option: str(academic.languageOption),
    toilet_trained: str(academic.toiletTrained),
    additional_learning_needs_has: Boolean((academic.additionalLearningNeeds as Record<string, unknown> | undefined)?.has),
    additional_learning_needs_details: str((academic.additionalLearningNeeds as Record<string, unknown> | undefined)?.details),

    // Step 4 ΓÇö medical & consents
    hamad_health_card_number: str(medical.hamadHealthCardNumber),
    medical_conditions: medical.conditions ?? {},
    medical_permissions: medical.permissions ?? {},
    vaccinations: medical.vaccinations ?? [],
    media_release: Boolean(medical.mediaRelease),
    no_refund_acknowledgment: Boolean(medical.noRefundAcknowledgment),

    uploads: enrollment.uploads ?? {},
  };
}

export async function saveEnrollmentToPocketBase(
  enrollment: EnrollmentFormValues,
): Promise<PocketBaseResult> {
  try {
    const response = await fetch(
      `${POCKETBASE_URL}/api/collections/${POCKETBASE_COLLECTION_NAME}/records`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.POCKBASE_API_KEY ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: toPocketBaseFields(enrollment) }),
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      return {
        ok: false,
        message: `PocketBase rejected the enrollment (HTTP ${response.status}): ${detail}`,
      };
    }

    const record = (await response.json()) as { id?: string };
    if (!record.id) {
      return { ok: false, message: "PocketBase returned an enrollment record without an id." };
    }

    return { ok: true, recordId: record.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown PocketBase error";
    return { ok: false, message: `Failed to reach PocketBase: ${message}` };
  }
}
