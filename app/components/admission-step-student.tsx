"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import {
  FileField,
  FormSection,
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
  type AdmissionFieldName,
} from "./admission-field";
import {
  COUNTRIES,
  GENDERS,
  NATIONALITIES,
  RELIGIONS,
  SPOKEN_LANGUAGES,
  createEducationRecord,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";

export function AdmissionStepStudent() {
  const { control, watch } = useFormContext<AdmissionData>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "student.educationHistory",
  });

  const siblingsInSchool = Boolean(watch("student.siblingsInSchool"));
  const religion = watch("student.religion");
  const countryOfBirth = watch("student.countryOfBirth");
  const primaryNationality = watch("student.primaryNationality");
  const firstLanguage = watch("student.firstLanguage");
  const secondLanguage = watch("student.secondLanguage");

  return (
    <div className="space-y-5">
      <FormSection
        title="Student details"
        description="Enter the child's name exactly as it appears on their passport or Qatar ID."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            name="student.firstName"
            label="First name"
            required
            autoComplete="given-name"
          />
          <TextField
            name="student.middleName"
            label="Middle name"
            autoComplete="additional-name"
          />
          <TextField
            name="student.familyName"
            label="Family name"
            required
            autoComplete="family-name"
          />
          <TextField
            name="student.dob"
            label="Date of birth"
            required
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            hint="Must be a past date. The school applies Qatar MoEHE age cut-offs as of 30 September."
          />
          <SelectField
            name="student.gender"
            label="Gender"
            required
            options={GENDERS}
          />
          <SelectField
            name="student.religion"
            label="Religion"
            required
            options={RELIGIONS}
          />
          {religion === "Other" ? (
            <TextField
              name="student.religionOther"
              label="Please specify the religion"
              required
            />
          ) : null}
          {religion === "Islam" ? (
            <p className="rounded-xl border border-forest/15 bg-forest/5 px-4 py-3 text-xs leading-relaxed text-forest/75 sm:col-span-2">
              <span className="font-semibold text-forest">
                Islamic Studies is mandatory.
              </span>{" "}
              Muslim students follow the Islamic Studies programme in addition
              to the academic curriculum.
            </p>
          ) : null}
          <SelectField
            name="student.countryOfBirth"
            label="Country of birth"
            required
            options={COUNTRIES}
          />
          {countryOfBirth === "Other" ? (
            <TextField
              name="student.countryOfBirthOther"
              label="Please specify the country of birth"
              required
            />
          ) : null}
          <SelectField
            name="student.primaryNationality"
            label="Primary nationality"
            required
            options={NATIONALITIES}
          />
          {primaryNationality === "Other" ? (
            <TextField
              name="student.primaryNationalityOther"
              label="Please specify the nationality"
              required
            />
          ) : null}
          <SelectField
            name="student.firstLanguage"
            label="First language"
            required
            options={SPOKEN_LANGUAGES}
          />
          {firstLanguage === "Other" ? (
            <TextField
              name="student.firstLanguageOther"
              label="Please specify the first language"
              required
            />
          ) : null}
          <SelectField
            name="student.secondLanguage"
            label="Second language"
            required
            options={SPOKEN_LANGUAGES}
          />
          {secondLanguage === "Other" ? (
            <TextField
              name="student.secondLanguageOther"
              label="Please specify the second language"
              required
            />
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Nationality & identity"
        description="Qatar ID and passport details are used for Ministry registration."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            name="student.otherCitizenship"
            label="Other citizenship"
            hint="Leave blank if the child holds only one nationality."
          />
          <TextField
            name="student.qid"
            label="Qatar ID (QID)"
            inputMode="numeric"
            maxLength={11}
            placeholder="11 digits"
            hint="Exactly 11 digits. Leave blank only if a QID has not been issued yet."
          />
          <TextField
            name="student.passportNo"
            label="Passport number"
            placeholder="e.g. P1234567"
            hint="Optional at this stage; a passport copy is required in step 6."
          />
        </div>
      </FormSection>

      <FormSection
        title="Siblings & photo"
        description="Tell us about siblings already enrolled or applying, and add a recent portrait."
      >
        <div className="space-y-4">
          <SwitchField
            name="student.siblingsInSchool"
            label="Siblings currently in school"
            description="Turn this on if a brother or sister attends AIS or is applying at the same time."
          />
          {siblingsInSchool ? (
            <TextAreaField
              name="student.siblingsDetails"
              label="Sibling names & grades"
              required
              rows={3}
              placeholder="e.g. Layla Al-Kuwari — KG2; Omar Al-Kuwari — Grade 3"
            />
          ) : null}

          <FileField
            name="student.photo"
            label="Student recent picture"
            required
            imageOnly
            accept=".jpg,.jpeg,.png,.webp"
            hint="A clear, passport-style portrait taken within the last six months."
          />
        </div>
      </FormSection>

      <FormSection
        title="Current / previous education"
        description="List the nurseries or schools attended, most recent first. Leave empty for a first-time school applicant."
      >
        <div className="space-y-3">
          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-forest/20 bg-white/30 px-4 py-6 text-center">
              <p className="text-sm font-medium text-forest">
                No previous education added
              </p>
              <p className="mt-1 text-xs text-forest/60">
                This is expected for children applying to Pre-KG or KG1.
              </p>
            </div>
          ) : null}

          {fields.map((field, index) => (
            <div
              key={field.id}
              className="rounded-xl border border-white/70 bg-white/40 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-forest/60">
                  Education record {index + 1}
                </p>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="rounded-full px-3 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Remove
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                <TextField
                  name={`student.educationHistory.${index}.grade` as AdmissionFieldName}
                  label="Grade"
                  required
                  placeholder="e.g. KG1"
                />
                <TextField
                  name={`student.educationHistory.${index}.dates` as AdmissionFieldName}
                  label="Dates"
                  required
                  placeholder="e.g. 2024 – 2025"
                />
                <TextField
                  name={`student.educationHistory.${index}.schoolName` as AdmissionFieldName}
                  label="School name"
                  required
                />
                <TextField
                  name={`student.educationHistory.${index}.country` as AdmissionFieldName}
                  label="Country"
                  required
                />
                <TextField
                  name={`student.educationHistory.${index}.curriculum` as AdmissionFieldName}
                  label="Curriculum"
                  required
                  placeholder="e.g. British"
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => append(createEducationRecord())}
            className="rounded-full border border-forest/20 bg-white/50 px-4 py-2 text-xs font-semibold text-forest transition hover:bg-white/75"
          >
            + Add education record
          </button>
        </div>
      </FormSection>
    </div>
  );
}
