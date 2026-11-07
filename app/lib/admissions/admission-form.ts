import { z } from "zod";

/**
 * Pre-KG → Grade 12 admission form model and validation.
 *
 * `AdmissionData` is the single source of truth for the form state. The
 * Zod schemas below validate one step at a time while the parent form is being
 * filled in, then re-validate the whole payload on the final submit.
 *
 * Files stay as `File` instances in client state. If the payload is ever sent
 * to a server, map each `File` to a `FormData` entry first (see the prop-based
 * `onSubmit` adapter on `<AdmissionForm />`).
 */

/* ------------------------------------------------------------------ */
/* Option sets                                                         */
/* ------------------------------------------------------------------ */

export const GENDERS = ["Male", "Female"] as const;
export const MARITAL_STATUSES = [
  "Married",
  "Divorced",
  "Widowed",
  "Separated",
  "Other",
] as const;
export const CUSTODY_OPTIONS = ["Father", "Mother", "Joint", "Other"] as const;
export const PRIMARY_CONTACTS = ["Father", "Mother", "Other"] as const;
export const INVOICE_BILLED_TO = ["Father", "Mother", "Other"] as const;
export const EMERGENCY_LOCATIONS = ["Inside Qatar", "Outside Qatar"] as const;
export const PASSPORT_TYPES = ["Arabic", "Non-Arabic"] as const;
export const LANGUAGE_OPTIONS = ["French", "Spanish", "Arabic B"] as const;

export const ENROLLMENT_CATEGORIES = [
  "Pre-KG / KG",
  "Primary / Secondary",
] as const;

export const PRE_KG_GRADES = ["Pre-KG", "KG1", "KG2"] as const;

export const PRIMARY_SECONDARY_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
] as const;

export const GRADE_LEVELS = [
  ...PRE_KG_GRADES,
  ...PRIMARY_SECONDARY_GRADES,
] as const;

export const RELIGIONS = [
  "Islam",
  "Christianity",
  "Hinduism",
  "Buddhism",
  "Judaism",
  "Sikhism",
  "Other",
] as const;

export const NATIONALITIES = [
  "Qatari",
  "Saudi",
  "Emirati",
  "Kuwaiti",
  "Bahraini",
  "Omani",
  "Indian",
  "Pakistani",
  "Bangladeshi",
  "Filipino",
  "Nepali",
  "Sri Lankan",
  "Egyptian",
  "Sudanese",
  "Jordanian",
  "Lebanese",
  "Syrian",
  "Palestinian",
  "Yemeni",
  "British",
  "Irish",
  "American",
  "Canadian",
  "Australian",
  "French",
  "German",
  "Italian",
  "Spanish",
  "Dutch",
  "South African",
  "Nigerian",
  "Kenyan",
  "Turkish",
  "Iranian",
  "Other",
] as const;

export const COUNTRIES = [
  "Qatar",
  "Saudi Arabia",
  "United Arab Emirates",
  "Kuwait",
  "Bahrain",
  "Oman",
  "India",
  "Pakistan",
  "Bangladesh",
  "Philippines",
  "Nepal",
  "Sri Lanka",
  "Egypt",
  "Sudan",
  "Jordan",
  "Lebanon",
  "Syria",
  "Palestine",
  "Yemen",
  "United Kingdom",
  "Ireland",
  "United States",
  "Canada",
  "Australia",
  "France",
  "Germany",
  "Italy",
  "Spain",
  "Netherlands",
  "South Africa",
  "Nigeria",
  "Kenya",
  "Turkey",
  "Iran",
  "Other",
] as const;

export const SPOKEN_LANGUAGES = [
  "Arabic",
  "English",
  "French",
  "Spanish",
  "Hindi",
  "Urdu",
  "Malayalam",
  "Tamil",
  "Bengali",
  "Tagalog",
  "Nepali",
  "Sinhala",
  "German",
  "Mandarin",
  "Turkish",
  "Other",
] as const;

export const ALLERGY_SEVERITIES = [
  "None",
  "Mild",
  "Moderate",
  "Severe",
] as const;
export const CONSENT_VALUES = ["Agree", "Disagree"] as const;

export const VACCINATIONS = [
  "BCG",
  "DTaP",
  "Hep A/B",
  "Hexa",
  "Influenza",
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

export type Gender = (typeof GENDERS)[number];
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];
export type Custody = (typeof CUSTODY_OPTIONS)[number];
export type PrimaryContact = (typeof PRIMARY_CONTACTS)[number];
export type InvoiceBilledTo = (typeof INVOICE_BILLED_TO)[number];
export type EmergencyLocation = (typeof EMERGENCY_LOCATIONS)[number];
export type PassportType = (typeof PASSPORT_TYPES)[number];
export type LanguageOption = (typeof LANGUAGE_OPTIONS)[number];
export type EnrollmentCategory = (typeof ENROLLMENT_CATEGORIES)[number];
export type PreKgGrade = (typeof PRE_KG_GRADES)[number];
export type PrimarySecondaryGrade = (typeof PRIMARY_SECONDARY_GRADES)[number];
export type GradeLevel = (typeof GRADE_LEVELS)[number];
export type Religion = (typeof RELIGIONS)[number];
export type Nationality = (typeof NATIONALITIES)[number];
export type Country = (typeof COUNTRIES)[number];
export type SpokenLanguage = (typeof SPOKEN_LANGUAGES)[number];
export type AllergySeverity = (typeof ALLERGY_SEVERITIES)[number];
export type ConsentValue = (typeof CONSENT_VALUES)[number];
export type Vaccination = (typeof VACCINATIONS)[number];

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface EnrollmentSelection {
  category: EnrollmentCategory | "";
  gradeLevel: GradeLevel | "";
}

export interface EducationRecord {
  grade: string;
  dates: string;
  schoolName: string;
  country: string;
  curriculum: string;
}

export interface StudentPersonal {
  firstName: string;
  middleName: string;
  familyName: string;
  dob: string;
  gender: Gender | "";
  religion: Religion | "";
  religionOther: string;
  countryOfBirth: Country | "";
  countryOfBirthOther: string;
  primaryNationality: Nationality | "";
  primaryNationalityOther: string;
  qid: string;
  passportNo: string;
  firstLanguage: SpokenLanguage | "";
  firstLanguageOther: string;
  secondLanguage: SpokenLanguage | "";
  secondLanguageOther: string;
  otherCitizenship: string;
  siblingsInSchool: boolean;
  siblingsDetails: string;
  photo: File | null;
  educationHistory: EducationRecord[];
}

export interface ParentGuardian {
  name: string;
  nationality: Nationality | "";
  nationalityOther: string;
  profession: string;
  passportNo: string;
  qid: string;
  email: string;
  mobile: string;
  employer: string;
}

export interface ResidentialAddress {
  area: string;
  street: string;
  zone: string;
  unit: string;
  building: string;
}

export interface EmergencyContact {
  name: string;
  number: string;
  relationship: string;
  location: EmergencyLocation;
}

export interface ParentsGuardians {
  father: ParentGuardian;
  mother: ParentGuardian;
  maritalStatus: MaritalStatus | "";
  custody: Custody | "";
  custodyOther: string;
  primaryContact: PrimaryContact | "";
  invoiceBilledTo: InvoiceBilledTo | "";
  address: ResidentialAddress;
  emergencyContacts: EmergencyContact[];
}

export interface LanguagePreference {
  language: LanguageOption | "";
  years: string;
}

export interface AcademicProfile {
  passportType: PassportType | "";
  arabicAExemption: File | null;
  languagePreferences: LanguagePreference[];
  toiletTrained: boolean;
  additionalLearningNeeds: boolean;
  additionalLearningNeedsDetails: string;
  previousBehavioralSupport: boolean;
  previousBehavioralSupportDetails: string;
  officialDiagnosis: boolean;
  officialDiagnosisDetails: string;
  officialDiagnosisFile: File | null;
}

export interface MedicalConditions {
  asthma: boolean;
  epilepsy: boolean;
  heartDisease: boolean;
  diabetes: boolean;
  foodIntolerance: boolean;
}

export interface MedicalInfo {
  hamadHealthCardNo: string;
  conditions: MedicalConditions;
  allergies: {
    severity: AllergySeverity | "";
    details: string;
  };
  surgeries: {
    present: boolean;
    details: string;
  };
  physicalRestrictions: {
    present: boolean;
    details: string;
  };
  longTermMedication: {
    present: boolean;
    type: string;
    dosage: string;
    duration: string;
  };
  permissions: {
    emergencyCare: boolean;
    paracetamol: boolean;
    buscopan: boolean;
  };
  vaccinations: Vaccination[];
}

export interface SignatureBlock {
  parentName: string;
  signature: string;
  date: string;
}

export interface Consents {
  media: {
    socialMedia: ConsentValue | "";
    externalOrganizations: ConsentValue | "";
    signature: SignatureBlock;
  };
  financial: {
    noRefundAcknowledged: boolean;
    informationAccurate: boolean;
    signature: SignatureBlock;
  };
  privacy: {
    dataProcessing: boolean;
  };
  medical: {
    signature: SignatureBlock;
  };
}

export interface DocumentUploads {
  fatherPassport: File | null;
  fatherQid: File | null;
  motherPassport: File | null;
  motherQid: File | null;
  childPassport: File | null;
  childQid: File | null;
  birthCertificate: File | null;
  immunizationRecords: File | null;
  goodMoralCharacter: File | null;
  lastTwoYearsReports: File | null;
  confidentialForm: File | null;
}

/**
 * The complete admission payload for every grade from Pre-KG to Grade 12.
 *
 * Use this interface for the form state, API contracts, and any downstream
 * mapper. The `enrollment` section gates the form and selects grade-specific
 * rules (toilet training vs. confidential transfer form).
 */
export interface AdmissionData {
  /** Hidden anti-bot field. Must remain empty for genuine submissions. */
  bot_check?: string;
  enrollment: EnrollmentSelection;
  student: StudentPersonal;
  parents: ParentsGuardians;
  academic: AcademicProfile;
  medical: MedicalInfo;
  consents: Consents;
  documents: DocumentUploads;
}

/** The grades available inside one enrollment category. */
export function gradesForCategory(
  category: EnrollmentCategory | "",
): readonly GradeLevel[] {
  return category === "Primary / Secondary"
    ? PRIMARY_SECONDARY_GRADES
    : category === "Pre-KG / KG"
      ? PRE_KG_GRADES
      : [];
}

export function isPrimarySecondary(category: EnrollmentCategory | ""): boolean {
  return category === "Primary / Secondary";
}

/** Grade 4 is the first grade that requires the confidential transfer form. */
export function isGradeFourOrAbove(grade: GradeLevel | ""): boolean {
  return (
    (PRIMARY_SECONDARY_GRADES as readonly string[]).indexOf(grade) >= 3
  );
}

export function isEnrollmentSelected(
  enrollment: EnrollmentSelection | undefined,
): boolean {
  return Boolean(enrollment?.category && enrollment?.gradeLevel);
}

/* ------------------------------------------------------------------ */
/* Defaults + row factories                                            */
/* ------------------------------------------------------------------ */

export const createEducationRecord = (): EducationRecord => ({
  grade: "",
  dates: "",
  schoolName: "",
  country: "",
  curriculum: "",
});

export const createEmergencyContact = (): EmergencyContact => ({
  name: "",
  number: "",
  relationship: "",
  location: "Inside Qatar",
});

export const createLanguagePreference = (): LanguagePreference => ({
  language: "",
  years: "",
});

export const createSignatureBlock = (): SignatureBlock => ({
  parentName: "",
  signature: "",
  date: "",
});

export const createParentGuardian = (): ParentGuardian => ({
  name: "",
  nationality: "",
  nationalityOther: "",
  profession: "",
  passportNo: "",
  qid: "",
  email: "",
  mobile: "",
  employer: "",
});

export const admissionDefaults: AdmissionData = {
  bot_check: "",
  enrollment: {
    category: "",
    gradeLevel: "",
  },
  student: {
    firstName: "",
    middleName: "",
    familyName: "",
    dob: "",
    gender: "",
    religion: "",
    religionOther: "",
    countryOfBirth: "",
    countryOfBirthOther: "",
    primaryNationality: "",
    primaryNationalityOther: "",
    qid: "",
    passportNo: "",
    firstLanguage: "",
    firstLanguageOther: "",
    secondLanguage: "",
    secondLanguageOther: "",
    otherCitizenship: "",
    siblingsInSchool: false,
    siblingsDetails: "",
    photo: null,
    educationHistory: [],
  },
  parents: {
    father: createParentGuardian(),
    mother: createParentGuardian(),
    maritalStatus: "",
    custody: "",
    custodyOther: "",
    primaryContact: "",
    invoiceBilledTo: "",
    address: {
      area: "",
      street: "",
      zone: "",
      unit: "",
      building: "",
    },
    emergencyContacts: [createEmergencyContact()],
  },
  academic: {
    passportType: "",
    arabicAExemption: null,
    languagePreferences: [
      createLanguagePreference(),
      createLanguagePreference(),
      createLanguagePreference(),
    ],
    toiletTrained: true,
    additionalLearningNeeds: false,
    additionalLearningNeedsDetails: "",
    previousBehavioralSupport: false,
    previousBehavioralSupportDetails: "",
    officialDiagnosis: false,
    officialDiagnosisDetails: "",
    officialDiagnosisFile: null,
  },
  medical: {
    hamadHealthCardNo: "",
    conditions: {
      asthma: false,
      epilepsy: false,
      heartDisease: false,
      diabetes: false,
      foodIntolerance: false,
    },
    allergies: {
      severity: "",
      details: "",
    },
    surgeries: {
      present: false,
      details: "",
    },
    physicalRestrictions: {
      present: false,
      details: "",
    },
    longTermMedication: {
      present: false,
      type: "",
      dosage: "",
      duration: "",
    },
    permissions: {
      emergencyCare: false,
      paracetamol: false,
      buscopan: false,
    },
    vaccinations: [],
  },
  consents: {
    media: {
      socialMedia: "",
      externalOrganizations: "",
      signature: createSignatureBlock(),
    },
    financial: {
      noRefundAcknowledged: false,
      informationAccurate: false,
      signature: createSignatureBlock(),
    },
    privacy: {
      dataProcessing: false,
    },
    medical: {
      signature: createSignatureBlock(),
    },
  },
  documents: {
    fatherPassport: null,
    fatherQid: null,
    motherPassport: null,
    motherQid: null,
    childPassport: null,
    childQid: null,
    birthCertificate: null,
    immunizationRecords: null,
    goodMoralCharacter: null,
    lastTwoYearsReports: null,
    confidentialForm: null,
  },
};

/* ------------------------------------------------------------------ */
/* Field helpers                                                       */
/* ------------------------------------------------------------------ */

const requiredText = (message: string) =>
  z.string({ error: message }).trim().min(1, { error: message });

const optionalText = () => z.string().trim();

const requiredEmail = (message = "Enter a valid email address") =>
  z.email({ error: message });

const requiredPhone = (message = "Enter a valid phone number") =>
  requiredText(message).refine(
    (value) => {
      const compact = value.replace(/[\s()-]/g, "");
      return (
        /^(?:\+?974)?\d{8}$/.test(compact) ||
        /^\+\d{8,15}$/.test(compact)
      );
    },
    {
      error:
        "Enter a valid phone number: 8 digits in Qatar (e.g. +974 3344 5566) or +country code",
    },
  );

const optionalQid = () =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{11}$/.test(value), {
      error: "A Qatar ID must be exactly 11 digits",
    });

const optionalPassport = () =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || /^[A-Za-z0-9-]{5,20}$/.test(value), {
      error: "Enter a valid passport number (5–20 letters or digits)",
    });

const requiredDate = (message: string) =>
  requiredText(message)
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      error: "Enter a valid date",
    })
    .refine((value) => new Date(value).getTime() <= Date.now(), {
      error: "The date cannot be in the future",
    });

const requiredPastDate = (message: string) =>
  requiredDate(message).refine(
    (value) => {
      const date = new Date(value);
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      return date.getTime() < startOfToday.getTime();
    },
    { error: "The date must be in the past" },
  );

const requiredFile = (message: string) =>
  z.custom<File>(
    (value) => typeof File !== "undefined" && value instanceof File,
    { message },
  );

const optionalFile = () =>
  z
    .custom<File | null>(
      (value) =>
        value == null ||
        (typeof File !== "undefined" && value instanceof File),
      { message: "Upload a valid file" },
    )
    .nullable()
    .optional()
    // Normalise `undefined` to `null` so the parsed output matches the
    // `File | null` shape used by `DocumentUploads` and server adapters.
    .transform((value) => value ?? null);

/* ------------------------------------------------------------------ */
/* Step 0 — Enrollment category & grade                                */
/* ------------------------------------------------------------------ */

export const enrollmentSchema = z
  .object({
    category: z.enum(ENROLLMENT_CATEGORIES, {
      error: "Select Pre-KG / KG or Primary / Secondary",
    }),
    gradeLevel: z.enum(GRADE_LEVELS, {
      error: "Select the grade the child is applying for",
    }),
  })
  .superRefine((value, ctx) => {
    const allowed = gradesForCategory(value.category);

    if (!allowed.includes(value.gradeLevel)) {
      ctx.addIssue({
        code: "custom",
        path: ["gradeLevel"],
        message:
          value.category === "Pre-KG / KG"
            ? "Choose Pre-KG, KG1, or KG2"
            : "Choose a grade between Grade 1 and Grade 12",
      });
    }
  });

export const admissionEnrollmentStepSchema = z.object({
  enrollment: enrollmentSchema,
});

/* ------------------------------------------------------------------ */
/* Step 1 — Student personal & education history                       */
/* ------------------------------------------------------------------ */

export const educationRecordSchema = z.object({
  grade: requiredText("Grade is required"),
  dates: requiredText("Dates attended are required"),
  schoolName: requiredText("School name is required"),
  country: requiredText("Country is required"),
  curriculum: requiredText("Curriculum is required"),
});

const studentPersonalSchema = z
  .object({
    firstName: requiredText("First name is required"),
    middleName: optionalText(),
    familyName: requiredText("Family name is required"),
    dob: requiredPastDate("Date of birth is required"),
    gender: z.enum(GENDERS, { error: "Select a gender" }),
    religion: z.enum(RELIGIONS, { error: "Select a religion" }),
    religionOther: optionalText(),
    countryOfBirth: z.enum(COUNTRIES, {
      error: "Select a country of birth",
    }),
    countryOfBirthOther: optionalText(),
    primaryNationality: z.enum(NATIONALITIES, {
      error: "Select a nationality",
    }),
    primaryNationalityOther: optionalText(),
    qid: optionalQid(),
    passportNo: optionalPassport(),
    firstLanguage: z.enum(SPOKEN_LANGUAGES, {
      error: "Select a first language",
    }),
    firstLanguageOther: optionalText(),
    secondLanguage: z.enum(SPOKEN_LANGUAGES, {
      error: "Select a second language",
    }),
    secondLanguageOther: optionalText(),
    otherCitizenship: optionalText(),
    siblingsInSchool: z.boolean(),
    siblingsDetails: optionalText(),
    photo: requiredFile("A recent student picture is required"),
    educationHistory: z.array(educationRecordSchema),
  })
  .superRefine((value, ctx) => {
    const otherFields = [
      {
        select: value.religion,
        other: value.religionOther,
        path: "religionOther",
        label: "religion",
      },
      {
        select: value.countryOfBirth,
        other: value.countryOfBirthOther,
        path: "countryOfBirthOther",
        label: "country of birth",
      },
      {
        select: value.primaryNationality,
        other: value.primaryNationalityOther,
        path: "primaryNationalityOther",
        label: "nationality",
      },
      {
        select: value.firstLanguage,
        other: value.firstLanguageOther,
        path: "firstLanguageOther",
        label: "first language",
      },
      {
        select: value.secondLanguage,
        other: value.secondLanguageOther,
        path: "secondLanguageOther",
        label: "second language",
      },
    ];

    otherFields.forEach((field) => {
      if (field.select === "Other" && field.other.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: [field.path],
          message: `Please specify the ${field.label}`,
        });
      }
    });

    if (value.siblingsInSchool && value.siblingsDetails.trim() === "") {
      ctx.addIssue({
        code: "custom",
        path: ["siblingsDetails"],
        message: "List the sibling names and grades",
      });
    }
  });

export const admissionStudentStepSchema = z.object({
  student: studentPersonalSchema,
});

/* ------------------------------------------------------------------ */
/* Step 2 — Parents, logistics, address, emergency contacts            */
/* ------------------------------------------------------------------ */

const parentGuardianSchema = z.object({
  name: requiredText("Full name is required"),
  nationality: z.enum(NATIONALITIES, { error: "Select a nationality" }),
  nationalityOther: optionalText(),
  profession: requiredText("Profession is required"),
  passportNo: optionalPassport(),
  qid: optionalQid(),
  email: requiredEmail(),
  mobile: requiredPhone(),
  employer: requiredText("Employer is required"),
});

const emergencyContactSchema = z.object({
  name: requiredText("Contact name is required"),
  number: requiredPhone("Contact number is required"),
  relationship: requiredText("Relationship is required"),
  location: z.enum(EMERGENCY_LOCATIONS, {
    error: "Select Inside or Outside Qatar",
  }),
});

export const parentsGuardiansSchema = z
  .object({
    father: parentGuardianSchema,
    mother: parentGuardianSchema,
    maritalStatus: z.enum(MARITAL_STATUSES, {
      error: "Select the marital status",
    }),
    custody: z.enum(CUSTODY_OPTIONS, {
      error: "Select the custody arrangement",
    }),
    custodyOther: optionalText(),
    primaryContact: z.enum(PRIMARY_CONTACTS, {
      error: "Select the primary contact",
    }),
    invoiceBilledTo: z.enum(INVOICE_BILLED_TO, {
      error: "Select who the invoice is billed to",
    }),
    address: z.object({
      area: requiredText("Area is required"),
      street: requiredText("Street is required"),
      zone: requiredText("Zone is required"),
      unit: optionalText(),
      building: optionalText(),
    }),
    emergencyContacts: z
      .array(emergencyContactSchema)
      .min(1, { error: "Add at least one emergency contact" }),
  })
  .superRefine((value, ctx) => {
    if (value.custody === "Other" && value.custodyOther.trim() === "") {
      ctx.addIssue({
        code: "custom",
        path: ["custodyOther"],
        message: "Please specify the custody arrangement",
      });
    }

    (["father", "mother"] as const).forEach((side) => {
      if (
        value[side].nationality === "Other" &&
        value[side].nationalityOther.trim() === ""
      ) {
        ctx.addIssue({
          code: "custom",
          path: [side, "nationalityOther"],
          message: "Please specify the nationality",
        });
      }
    });
  });

export const admissionParentsStepSchema = z.object({
  parents: parentsGuardiansSchema,
});

/* ------------------------------------------------------------------ */
/* Step 3 — Academic profile & additional needs                        */
/* ------------------------------------------------------------------ */

const languagePreferenceSchema = z.object({
  language: z.union([z.literal(""), z.enum(LANGUAGE_OPTIONS)]),
  years: z.string().trim(),
});

const academicProfileSchema = z
  .object({
    passportType: z.enum(PASSPORT_TYPES, {
      error: "Select the passport type",
    }),
    arabicAExemption: optionalFile(),
    languagePreferences: z.array(languagePreferenceSchema).length(3),
    toiletTrained: z.boolean(),
    additionalLearningNeeds: z.boolean(),
    additionalLearningNeedsDetails: optionalText(),
    previousBehavioralSupport: z.boolean(),
    previousBehavioralSupportDetails: optionalText(),
    officialDiagnosis: z.boolean(),
    officialDiagnosisDetails: optionalText(),
    officialDiagnosisFile: optionalFile(),
  })
  .superRefine((value, ctx) => {
    if (value.passportType === "Non-Arabic") {
      const firstChoice = value.languagePreferences[0];
      if (firstChoice?.language === "") {
        ctx.addIssue({
          code: "custom",
          path: ["languagePreferences", 0, "language"],
          message: "Choose a first language preference",
        });
      }

      const seen = new Set<string>();
      value.languagePreferences.forEach((preference, index) => {
        if (!preference.language) return;

        if (seen.has(preference.language)) {
          ctx.addIssue({
            code: "custom",
            path: ["languagePreferences", index, "language"],
            message: "Choose each language only once",
          });
        }
        seen.add(preference.language);

        const years = Number(preference.years);
        if (
          preference.years.trim() === "" ||
          !Number.isFinite(years) ||
          years < 0 ||
          years > 20
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["languagePreferences", index, "years"],
            message: "Enter years of experience between 0 and 20",
          });
        }
      });
    }

    if (
      value.additionalLearningNeeds &&
      value.additionalLearningNeedsDetails.trim() === ""
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["additionalLearningNeedsDetails"],
        message: "Describe the additional learning needs",
      });
    }

    if (
      value.previousBehavioralSupport &&
      value.previousBehavioralSupportDetails.trim() === ""
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["previousBehavioralSupportDetails"],
        message: "Describe the previous behavioural support",
      });
    }

    if (value.officialDiagnosis) {
      if (value.officialDiagnosisDetails.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["officialDiagnosisDetails"],
          message: "Describe the diagnosis",
        });
      }
      if (!(value.officialDiagnosisFile instanceof File)) {
        ctx.addIssue({
          code: "custom",
          path: ["officialDiagnosisFile"],
          message: "Upload the official diagnosis document",
        });
      }
    }
  });

export const admissionAcademicStepSchema = z.object({
  academic: academicProfileSchema,
});

/* ------------------------------------------------------------------ */
/* Step 4 — Medical information & permissions                          */
/* ------------------------------------------------------------------ */

const medicalConditionsSchema = z.object({
  asthma: z.boolean(),
  epilepsy: z.boolean(),
  heartDisease: z.boolean(),
  diabetes: z.boolean(),
  foodIntolerance: z.boolean(),
});

const medicalInfoSchema = z
  .object({
    hamadHealthCardNo: requiredText("Hamad Health Card number is required"),
    conditions: medicalConditionsSchema,
    allergies: z.object({
      severity: z.enum(ALLERGY_SEVERITIES, {
        error: "Select the allergy severity",
      }),
      details: optionalText(),
    }),
    surgeries: z.object({
      present: z.boolean(),
      details: optionalText(),
    }),
    physicalRestrictions: z.object({
      present: z.boolean(),
      details: optionalText(),
    }),
    longTermMedication: z.object({
      present: z.boolean(),
      type: optionalText(),
      dosage: optionalText(),
      duration: optionalText(),
    }),
    permissions: z.object({
      emergencyCare: z.boolean().refine(Boolean, {
        message: "Emergency care consent is required",
      }),
      paracetamol: z.boolean(),
      buscopan: z.boolean(),
    }),
    vaccinations: z.array(z.enum(VACCINATIONS)),
  })
  .superRefine((value, ctx) => {
    if (
      value.allergies.severity !== "None" &&
      value.allergies.details.trim() === ""
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["allergies", "details"],
        message: "Describe the allergy and the reaction",
      });
    }

    if (value.surgeries.present && value.surgeries.details.trim() === "") {
      ctx.addIssue({
        code: "custom",
        path: ["surgeries", "details"],
        message: "Describe the surgery and any after-effects",
      });
    }

    if (
      value.physicalRestrictions.present &&
      value.physicalRestrictions.details.trim() === ""
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["physicalRestrictions", "details"],
        message: "Describe the physical restrictions",
      });
    }

    if (value.longTermMedication.present) {
      const { type, dosage, duration } = value.longTermMedication;
      if (type.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["longTermMedication", "type"],
          message: "Medication type is required",
        });
      }
      if (dosage.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["longTermMedication", "dosage"],
          message: "Dosage is required",
        });
      }
      if (duration.trim() === "") {
        ctx.addIssue({
          code: "custom",
          path: ["longTermMedication", "duration"],
          message: "Duration is required",
        });
      }
    }
  });

export const admissionMedicalStepSchema = z.object({
  medical: medicalInfoSchema,
});

/* ------------------------------------------------------------------ */
/* Step 5 — Consents, e-signatures & document uploads                  */
/* ------------------------------------------------------------------ */

const signatureBlockSchema = z.object({
  parentName: requiredText("Parent / guardian name is required"),
  signature: requiredText("Signature is required"),
  date: requiredDate("Signature date is required"),
});

const consentsSchema = z.object({
  media: z.object({
    socialMedia: z.enum(CONSENT_VALUES, {
      error: "Choose Agree or Disagree",
    }),
    externalOrganizations: z.enum(CONSENT_VALUES, {
      error: "Choose Agree or Disagree",
    }),
    signature: signatureBlockSchema,
  }),
  financial: z.object({
    noRefundAcknowledged: z.boolean().refine(Boolean, {
      message: "Acknowledge the no-refund policy",
    }),
    informationAccurate: z.boolean().refine(Boolean, {
      message: "Confirm that the information is accurate",
    }),
    signature: signatureBlockSchema,
  }),
  privacy: z.object({
    dataProcessing: z.boolean().refine(Boolean, {
      message: "PDPPL data-processing consent is required",
    }),
  }),
  medical: z.object({
    signature: signatureBlockSchema,
  }),
});

const documentUploadsSchema = z.object({
  fatherPassport: requiredFile("Father's passport copy is required"),
  fatherQid: requiredFile("Father's QID copy is required"),
  motherPassport: requiredFile("Mother's passport copy is required"),
  motherQid: requiredFile("Mother's QID copy is required"),
  childPassport: requiredFile("Child's passport copy is required"),
  childQid: requiredFile("Child's QID copy is required"),
  birthCertificate: requiredFile("Birth certificate is required"),
  immunizationRecords: requiredFile("Immunization records are required"),
  goodMoralCharacter: optionalFile(),
  lastTwoYearsReports: optionalFile(),
  confidentialForm: optionalFile(),
});

function requireGradeSpecificDocuments(
  value: {
    enrollment: { gradeLevel: GradeLevel | "" };
    documents: { confidentialForm?: File | null };
  },
  ctx: z.RefinementCtx,
) {
  if (
    isGradeFourOrAbove(value.enrollment.gradeLevel) &&
    !(value.documents.confidentialForm instanceof File)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["documents", "confidentialForm"],
      message:
        "Upload the confidential form for Grade 4 and above",
    });
  }
}

export const admissionConsentsStepSchema = z
  .object({
    enrollment: enrollmentSchema,
    consents: consentsSchema,
    documents: documentUploadsSchema,
  })
  .superRefine(requireGradeSpecificDocuments);

/* ------------------------------------------------------------------ */
/* Full schema + per-step registry                                     */
/* ------------------------------------------------------------------ */

export const admissionSchema = z
  .object({
    bot_check: z.string().max(200).optional(),
    enrollment: enrollmentSchema,
    student: studentPersonalSchema,
    parents: parentsGuardiansSchema,
    academic: academicProfileSchema,
    medical: medicalInfoSchema,
    consents: consentsSchema,
    documents: documentUploadsSchema,
  })
  .superRefine(requireGradeSpecificDocuments);

export const ADMISSION_STEP_SCHEMAS = [
  admissionEnrollmentStepSchema,
  admissionStudentStepSchema,
  admissionParentsStepSchema,
  admissionAcademicStepSchema,
  admissionMedicalStepSchema,
  admissionConsentsStepSchema,
] as const;

export const ADMISSION_STEP_COUNT = ADMISSION_STEP_SCHEMAS.length;

export function getAdmissionStepSchema(step: number) {
  return ADMISSION_STEP_SCHEMAS[step] ?? admissionEnrollmentStepSchema;
}
