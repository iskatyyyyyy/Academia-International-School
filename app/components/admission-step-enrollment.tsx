"use client";

import { useFormContext } from "react-hook-form";
import {
  FormSection,
  RadioGroupField,
  SelectField,
} from "./admission-field";
import {
  gradesForCategory,
  isGradeFourOrAbove,
  isPrimarySecondary,
  type AdmissionData,
  type EnrollmentCategory,
} from "@/app/lib/admissions/admission-form";

const CATEGORY_OPTIONS = [
  {
    value: "Pre-KG / KG",
    label: "Pre-KG / KG",
    description: "Early years: Pre-KG, KG1, or KG2.",
  },
  {
    value: "Primary / Secondary",
    label: "Primary / Secondary",
    description: "Grade 1 through Grade 12.",
  },
];

export function AdmissionStepEnrollment() {
  const { watch, setValue } = useFormContext<AdmissionData>();

  const category = (watch("enrollment.category") ?? "") as
    | EnrollmentCategory
    | "";
  const gradeLevel = watch("enrollment.gradeLevel") ?? "";
  const grades = gradesForCategory(category);
  const primarySecondary = isPrimarySecondary(category);

  function handleCategoryChange(value: string) {
    if (value === category) return;

    setValue("enrollment.gradeLevel", "", {
      shouldDirty: true,
      shouldValidate: false,
    });
  }

  return (
    <div className="space-y-5">
      <FormSection
        title="Enrollment category"
        description="Start here. The category and grade decide which requirements apply to the rest of the application."
      >
        <div className="space-y-4">
          <RadioGroupField
            name="enrollment.category"
            label="Which section is the child applying to?"
            required
            options={CATEGORY_OPTIONS}
            columns={2}
            onValueChange={handleCategoryChange}
          />

          {category ? (
            <SelectField
              name="enrollment.gradeLevel"
              label="Grade level"
              required
              options={grades}
              hint={
                primarySecondary
                  ? "Select the grade the child will join. Applications for Grade 4 and above also require the confidential transfer form."
                  : "Select the early-years class the child will join."
              }
            />
          ) : (
            <p className="rounded-xl border border-dashed border-forest/25 bg-white/40 px-4 py-3 text-xs leading-relaxed text-forest/65">
              Choose a category above to unlock the grade list. The remaining
              five steps stay locked until both the category and grade are set.
            </p>
          )}
        </div>
      </FormSection>

      {category ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-forest/15 bg-forest/5 p-4">
            <p className="text-sm font-semibold text-forest">
              {primarySecondary
                ? "Primary / Secondary requirements"
                : "Early-years requirements"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-forest/70">
              {primarySecondary
                ? "Toilet-training information is not collected for this category. Academic history and language choices are still required in step 4."
                : "Pre-KG and KG applicants share the same early-years pathway, including a toilet-training readiness question in step 4."}
            </p>
          </div>

          <div className="rounded-2xl border border-forest/15 bg-forest/5 p-4">
            <p className="text-sm font-semibold text-forest">
              {isGradeFourOrAbove(gradeLevel)
                ? "Confidential form required"
                : "Documents at the end"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-forest/70">
              {isGradeFourOrAbove(gradeLevel)
                ? "Because the child is applying for Grade 4 or above, the confidential form from the current school must be uploaded in step 6."
                : "Passport, QID, birth certificate, and immunization copies are collected in step 6."}
            </p>
          </div>
        </div>
      ) : null}

      {isGradeFourOrAbove(gradeLevel) ? (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <span className="font-semibold">Grade 4+:</span> the confidential
          transfer form is mandatory. You can still complete the other steps
          first and upload it at the document checklist.
        </p>
      ) : null}
    </div>
  );
}
