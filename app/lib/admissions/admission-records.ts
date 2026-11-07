/**
 * Client-safe mapping for enrollment applications.
 *
 * Applications are split between two collections based on the grade the family
 * selected:
 *
 * - `ais_admission_prekg`  — Pre-KG, KG1, KG2
 * - `ais_admission_primary` — Grade 1 to Grade 12
 *
 * Both collections are public-create only (`createRule = ""`), so the browser
 * writes directly through the PocketBase client SDK and never touches the
 * superuser credentials. Keeping the mapping here (rather than in the server
 * action) means the multipart body — including every uploaded document — is
 * built without importing any server-only APIs.
 */

import {
  PRE_KG_GRADES,
  PRIMARY_SECONDARY_GRADES,
  isPrimarySecondary,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";

export const ADMISSION_COLLECTIONS = {
  prekg: "ais_admission_prekg",
  primary: "ais_admission_primary",
} as const;

export type AdmissionCollection =
  (typeof ADMISSION_COLLECTIONS)[keyof typeof ADMISSION_COLLECTIONS];

/** Human-readable reference shown on the confirmation screen and in emails. */
export function createAdmissionReference(now = new Date()): string {
  const day = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("");

  const token =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();

  return `AIS-ADM-${day}-${token}`;
}

export function collectionForAdmission(
  data: AdmissionData,
): AdmissionCollection {
  const { category, gradeLevel } = data.enrollment;

  if ((PRE_KG_GRADES as readonly string[]).includes(gradeLevel)) {
    return ADMISSION_COLLECTIONS.prekg;
  }

  if ((PRIMARY_SECONDARY_GRADES as readonly string[]).includes(gradeLevel)) {
    return ADMISSION_COLLECTIONS.primary;
  }

  // Defensive fallback for an incomplete payload; the full client schema
  // rejects this case before the upload runs.
  return isPrimarySecondary(category)
    ? ADMISSION_COLLECTIONS.primary
    : ADMISSION_COLLECTIONS.prekg;
}

type FieldValue = string | boolean;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optional(value: string): string | undefined {
  return value === "" ? undefined : value;
}

function jsonValue(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function isUpload(value: unknown): value is File {
  return typeof File !== "undefined" && value instanceof File;
}

function medicationSummary(medical: AdmissionData["medical"]): string {
  const { present, type, dosage, duration } = medical.longTermMedication;
  if (!present) return "";

  return [type, dosage, duration].map(text).filter(Boolean).join(" · ");
}

/**
 * Maps the form model onto the PocketBase column names. Empty strings are
 * dropped by the caller so optional columns keep their zero value.
 */
function buildAdmissionFields(
  data: AdmissionData,
  reference: string,
  collection: AdmissionCollection,
): Record<string, FieldValue | undefined> {
  const { enrollment, student, parents, academic, medical, consents } = data;
  const financialSignature = consents.financial.signature;

  const fields: Record<string, FieldValue | undefined> = {
    reference,
    enrollment_category: text(enrollment.category),
    grade_level: text(enrollment.gradeLevel),

    // Student
    first_name: text(student.firstName),
    middle_name: text(student.middleName),
    family_name: text(student.familyName),
    dob: optional(text(student.dob)),
    gender: optional(text(student.gender)),
    religion: optional(text(student.religion)),
    religion_other: optional(text(student.religionOther)),
    country_of_birth: optional(text(student.countryOfBirth)),
    country_of_birth_other: optional(text(student.countryOfBirthOther)),
    primary_nationality: optional(text(student.primaryNationality)),
    primary_nationality_other: optional(text(student.primaryNationalityOther)),
    qid_number: optional(text(student.qid)),
    passport_number: optional(text(student.passportNo)),
    first_language: optional(text(student.firstLanguage)),
    first_language_other: optional(text(student.firstLanguageOther)),
    second_language: optional(text(student.secondLanguage)),
    second_language_other: optional(text(student.secondLanguageOther)),
    other_citizenship: optional(text(student.otherCitizenship)),
    siblings_in_school: student.siblingsInSchool,
    siblings_details: optional(text(student.siblingsDetails)),
    education_history: jsonValue(student.educationHistory),
    emergency_contacts: jsonValue(parents.emergencyContacts),

    // Parents / guardians
    father_name: text(parents.father.name),
    father_nationality: optional(text(parents.father.nationality)),
    father_nationality_other: optional(text(parents.father.nationalityOther)),
    father_profession: optional(text(parents.father.profession)),
    father_passport: optional(text(parents.father.passportNo)),
    father_qid: optional(text(parents.father.qid)),
    father_email: optional(text(parents.father.email)),
    father_mobile: optional(text(parents.father.mobile)),
    father_employer: optional(text(parents.father.employer)),

    mother_name: text(parents.mother.name),
    mother_nationality: optional(text(parents.mother.nationality)),
    mother_nationality_other: optional(text(parents.mother.nationalityOther)),
    mother_profession: optional(text(parents.mother.profession)),
    mother_passport: optional(text(parents.mother.passportNo)),
    mother_qid: optional(text(parents.mother.qid)),
    mother_email: optional(text(parents.mother.email)),
    mother_mobile: optional(text(parents.mother.mobile)),
    mother_employer: optional(text(parents.mother.employer)),

    // Family logistics + address
    marital_status: optional(text(parents.maritalStatus)),
    custody: optional(text(parents.custody)),
    custody_other: optional(text(parents.custodyOther)),
    primary_contact: optional(text(parents.primaryContact)),
    invoice_billed_to: optional(text(parents.invoiceBilledTo)),
    address_area: optional(text(parents.address.area)),
    address_street: optional(text(parents.address.street)),
    address_zone: optional(text(parents.address.zone)),
    address_unit: optional(text(parents.address.unit)),
    address_building: optional(text(parents.address.building)),

    // Academic profile
    passport_type: optional(text(academic.passportType)),
    arabic_a_mandatory: academic.passportType === "Arabic",
    language_choices: jsonValue(academic.languagePreferences),
    additional_learning_needs: academic.additionalLearningNeeds,
    learning_needs_details: optional(
      text(academic.additionalLearningNeedsDetails),
    ),
    behavioral_support: academic.previousBehavioralSupport,
    behavioral_details: optional(
      text(academic.previousBehavioralSupportDetails),
    ),
    official_diagnosis: academic.officialDiagnosis,
    diagnosis_details: optional(text(academic.officialDiagnosisDetails)),

    // Medical
    health_card_number: optional(text(medical.hamadHealthCardNo)),
    medical_conditions_matrix: jsonValue(medical.conditions),
    allergies_severity: optional(text(medical.allergies.severity)),
    allergies_details: optional(text(medical.allergies.details)),
    surgery_present: medical.surgeries.present,
    surgeries_details: optional(text(medical.surgeries.details)),
    physical_restrictions_present: medical.physicalRestrictions.present,
    physical_restrictions: optional(text(medical.physicalRestrictions.details)),
    long_term_medication_present: medical.longTermMedication.present,
    long_term_medication: optional(medicationSummary(medical)),
    emergency_care_consent: medical.permissions.emergencyCare,
    administer_paracetamol: medical.permissions.paracetamol,
    administer_buscopan: medical.permissions.buscopan,
    vaccination_records: jsonValue(medical.vaccinations),

    // Consents + signatures
    media_social_consent: consents.media.socialMedia === "Agree",
    media_external_consent: consents.media.externalOrganizations === "Agree",
    pdppl_consent: consents.privacy.dataProcessing,
    no_refund_policy_ack: consents.financial.noRefundAcknowledged,
    information_accurate: consents.financial.informationAccurate,
    signatures: jsonValue({
      media: consents.media.signature,
      financial: consents.financial.signature,
      medical: consents.medical.signature,
    }),
    parent_guardian_name: optional(text(financialSignature.parentName)),
    signature_date: optional(text(financialSignature.date)),
  };

  if (collection === ADMISSION_COLLECTIONS.prekg) {
    fields.toilet_trained = academic.toiletTrained;
  }

  return fields;
}

function appendFile(form: FormData, name: string, value: unknown): void {
  if (isUpload(value) && value.size > 0) {
    form.append(name, value, value.name || name);
  }
}

function appendFiles(form: FormData, name: string, values: unknown[]): void {
  let index = 0;
  for (const value of values) {
    if (isUpload(value) && value.size > 0) {
      form.append(name, value, value.name || `${name}-${++index}`);
    }
  }
}

function appendAdmissionFiles(
  form: FormData,
  data: AdmissionData,
  collection: AdmissionCollection,
): void {
  const { student, academic, documents } = data;

  appendFile(form, "student_picture", student.photo);
  appendFile(form, "arabic_exemption", academic.arabicAExemption);
  appendFile(form, "diagnosis_report", academic.officialDiagnosisFile);

  appendFiles(form, "passport_copies", [
    documents.fatherPassport,
    documents.motherPassport,
    documents.childPassport,
  ]);
  appendFiles(form, "qid_copies", [
    documents.fatherQid,
    documents.motherQid,
    documents.childQid,
  ]);

  appendFile(form, "birth_certificate", documents.birthCertificate);
  appendFile(form, "immunization_records", documents.immunizationRecords);
  appendFile(form, "good_moral", documents.goodMoralCharacter);
  appendFile(form, "school_reports", documents.lastTwoYearsReports);

  if (collection === ADMISSION_COLLECTIONS.primary) {
    appendFile(form, "confidential_form", documents.confidentialForm);
  }
}

/**
 * Builds the multipart body for a PocketBase create call: scalar columns plus
 * every attached document, ready to hand to `collection(...).create(form)`.
 */
export function buildAdmissionFormData(
  data: AdmissionData,
  reference: string,
  collection: AdmissionCollection = collectionForAdmission(data),
): FormData {
  const form = new FormData();

  for (const [name, value] of Object.entries(
    buildAdmissionFields(data, reference, collection),
  )) {
    if (value === undefined) continue;
    if (typeof value === "string" && value === "") continue;

    form.append(name, typeof value === "boolean" ? String(value) : value);
  }

  appendAdmissionFiles(form, data, collection);

  return form;
}
