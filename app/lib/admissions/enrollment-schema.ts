import { z } from "zod";
import type { DeepPartial } from "react-hook-form";

/**
 * Zod validation layer for the 5-step Pre-KG → KG2 admission form
 * (mirrors the admissions_kg PocketBase collection payload).
 *
 * The form is collected across five steps and validated one step at a time
 * through `STEP_SCHEMAS`, then re-validated in full before the final submission
 * is persisted.
 */

/* ------------------------------------------------------------------ */
/* Shared option sets                                                  */
/* ------------------------------------------------------------------ */

export const GENDERS = ["Male", "Female"] as const;
export const MARITAL_STATUSES = ["Married", "Divorced", "Other"] as const;
export const PRIMARY_CONTACTS = ["Father", "Mother", "Other"] as const;
export const INVOICE_BILLED_TO = ["Father", "Mother", "Company"] as const;
export const TOILET_TRAINED_OPTIONS = ["Yes", "No"] as const;
export const ALLERGY_SEVERITIES = ["Mild", "Moderate", "Severe"] as const;
export const EMERGENCY_CONTACT_LOCATIONS = ["Inside Qatar", "Outside Qatar"] as const;
export const LANGUAGE_OPTIONS = ["Arabic A", "French B", "Spanish B", "Arabic B"] as const;
export const PASSPORT_QID_KINDS = ["passport", "qatar", "both"] as const;

export const VACCINATION_OPTIONS = [
  "BCG",
  "DTaP",
  "Hep A/B",
  "Hexa",
  "Flu",
  "Meningococcal",
  "MMR",
  "OPV",
  "PCV13",
  "PENTA",
  "Rotavirus",
  "Tdap",
  "TETRA",
  "Varicella",
  "COVID-19",
] as const;

export type Vaccination = (typeof VACCINATION_OPTIONS)[number];

/* ------------------------------------------------------------------ */
/* Small field helpers                                                 */
/* ------------------------------------------------------------------ */

const requiredText = (message = "This field is required") =>
  z.string({ error: message }).trim().min(1, { error: message });

const optionalText = () => z.string().trim().optional();

const requiredEmail = (message = "A valid email address is required") =>
  z.email({ error: message });

const requiredBoolean = (message = "This field is required") =>
  z.boolean({ error: message });

/* ------------------------------------------------------------------ */
/* Step 1 — Student info                                               */
/* ------------------------------------------------------------------ */

export const studentInfoSchema = z.object({
  firstName: requiredText("Student first name is required"),
  middleName: optionalText(),
  familyName: requiredText("Student family name is required"),
  addressInDoha: requiredText("Student address in Doha is required"),
  email: requiredEmail(),
  dob: requiredText("Date of birth is required"),
  religion: requiredText("Religion is required"),
  gender: z.enum(GENDERS, { error: "Gender must be Male or Female" }),
  countryOfBirth: requiredText("Country of birth is required"),
  qid: optionalText(),
  passport: optionalText(),
  nationalityPrimary: requiredText("Primary nationality is required"),
  nationalityOther: optionalText(),
  firstLanguage: requiredText("First language is required"),
  secondLanguage: optionalText(),
});

export const siblingSchema = z.object({
  name: requiredText("Sibling name is required"),
  grade: requiredText("Sibling grade is required"),
});

export const siblingsSchema = z.array(siblingSchema).default([]);

export const previousEducationSchema = z.object({
  grade: requiredText("Previous education grade is required"),
  dates: requiredText("Previous education dates are required"),
  school: requiredText("Previous education school is required"),
  country: requiredText("Previous education country is required"),
  curriculum: requiredText("Previous education curriculum is required"),
});

export const previousEducationsSchema = z.array(previousEducationSchema).default([]);

export const studentStepSchema = z.object({
  student: studentInfoSchema,
  siblings: siblingsSchema,
  previousEducation: previousEducationsSchema,
});

/* ------------------------------------------------------------------ */
/* Step 2 — Parents & contacts                                        */
/* ------------------------------------------------------------------ */

const parentDetailsSchema = z.object({
  fullName: requiredText("Parent full name is required"),
  nationality: requiredText("Parent nationality is required"),
  profession: requiredText("Parent profession is required"),
  passport: optionalText(),
  qid: optionalText(),
  mobile: requiredText("Parent mobile number is required"),
  employer: requiredText("Parent employer is required"),
  email: requiredEmail(),
});

export const parentsSchema = z.object({
  father: parentDetailsSchema,
  mother: parentDetailsSchema,
  maritalStatus: z.enum(MARITAL_STATUSES, {
    error: "Marital status must be Married, Divorced, or Other",
  }),
  primaryContact: z.enum(PRIMARY_CONTACTS, {
    error: "Primary contact must be Father, Mother, or Other",
  }),
  invoiceBilledTo: z.enum(INVOICE_BILLED_TO, {
    error: "Invoice billed-to must be Father, Mother, or Company",
  }),
  residentialAddress: z.object({
    area: requiredText("Residential area is required"),
    street: requiredText("Residential street is required"),
    zone: requiredText("Residential zone is required"),
    unit: optionalText(),
    building: optionalText(),
  }),
  emergencyContacts: z
    .array(
      z.object({
        name: requiredText("Emergency contact name is required"),
        number: requiredText("Emergency contact number is required"),
        relationship: requiredText("Emergency contact relationship is required"),
        location: z.enum(EMERGENCY_CONTACT_LOCATIONS, {
          error: "Emergency contact location must be Inside or Outside Qatar",
        }),
      }),
    )
    .min(1, { error: "Add at least one emergency contact" })
    .default([]),
});

export const parentsStepSchema = z.object({ parents: parentsSchema });

/* ------------------------------------------------------------------ */
/* Step 3 — Academic & needs                                           */
/* ------------------------------------------------------------------ */

const yesNoDetailsSchema = z.object({
  has: requiredBoolean("An answer is required"),
  details: optionalText(),
});

export const academicSchema = z.object({
  languageOption: z.enum(LANGUAGE_OPTIONS, {
    error: "Select the student's preferred language option",
  }),
  toiletTrained: z.enum(TOILET_TRAINED_OPTIONS, {
    error: "Toilet-trained status must be Yes or No",
  }),
  additionalLearningNeeds: yesNoDetailsSchema,
  behavioralSupport: yesNoDetailsSchema,
  diagnosis: yesNoDetailsSchema,
});

export const academicStepSchema = z.object({ academic: academicSchema });

/* ------------------------------------------------------------------ */
/* Step 4 — Medical & consents                                        */
/* ------------------------------------------------------------------ */

export const medicalConditionsSchema = z
  .object({
    asthma: yesNoDetailsSchema,
    epilepsy: yesNoDetailsSchema,
    heartDisease: yesNoDetailsSchema,
    allergies: z.object({
      has: requiredBoolean("An answer is required"),
      severity: z.enum(ALLERGY_SEVERITIES, {
        error: "Allergy severity must be Mild, Moderate, or Severe",
      }),
      details: optionalText(),
    }),
    diabetes: yesNoDetailsSchema,
    foodIntolerance: yesNoDetailsSchema,
    surgery: yesNoDetailsSchema,
    physicalRestrictions: yesNoDetailsSchema,
  })
  .superRefine((value, ctx) => {
    const needsDetails = (key: string, has: boolean, details?: string) => {
      if (has && !details) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: `${labelFor(key)} details are required when the condition is reported`,
        });
      }
    };

    needsDetails("asthma", value.asthma.has, value.asthma.details);
    needsDetails("epilepsy", value.epilepsy.has, value.epilepsy.details);
    needsDetails("heartDisease", value.heartDisease.has, value.heartDisease.details);
    needsDetails("diabetes", value.diabetes.has, value.diabetes.details);
    needsDetails("foodIntolerance", value.foodIntolerance.has, value.foodIntolerance.details);
    needsDetails("surgery", value.surgery.has, value.surgery.details);
    needsDetails("physicalRestrictions", value.physicalRestrictions.has, value.physicalRestrictions.details);

    if (value.allergies.has && !value.allergies.severity) {
      ctx.addIssue({
        code: "custom",
        path: ["allergies", "severity"],
        message: "Allergy severity is required when allergies are reported",
      });
    }
  });

const conditionLabel: Record<string, string> = {
  asthma: "Asthma",
  epilepsy: "Epilepsy",
  heartDisease: "Heart disease",
  diabetes: "Diabetes",
  foodIntolerance: "Food intolerance",
  surgery: "Surgery",
  physicalRestrictions: "Physical restrictions",
};

function labelFor(key: string): string {
  return conditionLabel[key] ?? key;
}

export const medicalSchema = z.object({
  hamadHealthCardNumber: optionalText(),
  conditions: medicalConditionsSchema,
  permissions: z.object({
    emergencyCare: z.object({ granted: requiredBoolean() }),
    calpol: z.object({ granted: requiredBoolean() }),
    buscopan: z.object({ granted: requiredBoolean() }),
    longTermMeds: z.object({
      granted: requiredBoolean(),
      details: optionalText(),
    }),
  }),
  vaccinations: z.array(z.enum(VACCINATION_OPTIONS)).default([]),
  mediaRelease: requiredBoolean("Media release acknowledgment is required"),
  noRefundAcknowledgment: requiredBoolean("No-refund acknowledgment is required"),
});

export const medicalStepSchema = z.object({ medical: medicalSchema });

/* ------------------------------------------------------------------ */
/* Uploads                                                            */
/* ------------------------------------------------------------------ */

/**
 * Upload values are collected as `File` instances client-side (or as file
 * names once a document has been chosen) and stay optional at every step.
 */
const uploadValue = z.union([z.string(), z.instanceof(File)]).optional();

export const enrollmentUploadsSchema = z.object({
  studentPhoto: uploadValue,
  passportOrQid: z
    .object({
      kind: z.enum(PASSPORT_QID_KINDS, {
        error: "Passport/QID type must be passport, qatar, or both",
      }),
      fileName: z.string().optional(),
      file: uploadValue,
    })
    .optional(),
  parentsQidPassport: uploadValue,
  birthCertificate: uploadValue,
  immunization: uploadValue,
  reports: uploadValue,
  undertaking: uploadValue,
  diagnosticReports: uploadValue,
});

/* ------------------------------------------------------------------ */
/* Full submission schema                                             */
/* ------------------------------------------------------------------ */

export const enrollmentFormSchema = z.object({
  student: studentInfoSchema,
  siblings: siblingsSchema,
  previousEducation: previousEducationsSchema,
  parents: parentsSchema,
  academic: academicSchema,
  medical: medicalSchema,
  uploads: enrollmentUploadsSchema.optional(),
});

/* ------------------------------------------------------------------ */
/* Step list + per-step resolvers                                     */
/* ------------------------------------------------------------------ */

export const STEP_SCHEMAS = [
  studentStepSchema,
  parentsStepSchema,
  academicStepSchema,
  medicalStepSchema,
  enrollmentUploadsSchema,
] as const;

export const STEP_COUNT = STEP_SCHEMAS.length;

export function getStepSchema(step: number) {
  return STEP_SCHEMAS[step];
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type EnrollmentFormValues = z.infer<typeof enrollmentFormSchema>;
export type StudentInfo = z.infer<typeof studentInfoSchema>;
export type Parents = z.infer<typeof parentsSchema>;
export type Academic = z.infer<typeof academicSchema>;
export type Medical = z.infer<typeof medicalSchema>;
export type Uploads = z.infer<typeof enrollmentUploadsSchema>;

export const enrollmentFormDefaults: DeepPartial<EnrollmentFormValues> = {
  student: {
    firstName: "",
    middleName: "",
    familyName: "",
    addressInDoha: "",
    email: "",
    dob: "",
    religion: "",
    gender: "Male",
    countryOfBirth: "",
    qid: "",
    passport: "",
    nationalityPrimary: "",
    nationalityOther: "",
    firstLanguage: "",
    secondLanguage: "",
  },
  siblings: [],
  previousEducation: [],
  parents: {
    father: {
      fullName: "",
      nationality: "",
      profession: "",
      passport: "",
      qid: "",
      mobile: "",
      employer: "",
      email: "",
    },
    mother: {
      fullName: "",
      nationality: "",
      profession: "",
      passport: "",
      qid: "",
      mobile: "",
      employer: "",
      email: "",
    },
    maritalStatus: "Married",
    primaryContact: "Father",
    invoiceBilledTo: "Father",
    residentialAddress: {
      area: "",
      street: "",
      zone: "",
      unit: "",
      building: "",
    },
    emergencyContacts: [{ name: "", number: "", relationship: "", location: "Inside Qatar" }],
  },
  academic: {
    languageOption: "Arabic A",
    toiletTrained: "Yes",
    additionalLearningNeeds: { has: false, details: "" },
    behavioralSupport: { has: false, details: "" },
    diagnosis: { has: false, details: "" },
  },
  medical: {
    hamadHealthCardNumber: "",
    conditions: {
      asthma: { has: false, details: "" },
      epilepsy: { has: false, details: "" },
      heartDisease: { has: false, details: "" },
      allergies: { has: false, severity: "Mild", details: "" },
      diabetes: { has: false, details: "" },
      foodIntolerance: { has: false, details: "" },
      surgery: { has: false, details: "" },
      physicalRestrictions: { has: false, details: "" },
    },
    permissions: {
      emergencyCare: { granted: false },
      calpol: { granted: false },
      buscopan: { granted: false },
      longTermMeds: { granted: false, details: "" },
    },
    vaccinations: [],
    mediaRelease: false,
    noRefundAcknowledgment: false,
  },
  uploads: {},
};
