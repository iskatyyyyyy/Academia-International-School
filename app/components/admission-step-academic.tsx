"use client";

import { useFormContext } from "react-hook-form";
import {
  BooleanRadio,
  FileField,
  FormSection,
  RadioGroupField,
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
  type AdmissionFieldName,
} from "./admission-field";
import {
  LANGUAGE_OPTIONS,
  isPrimarySecondary,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";

const PASSPORT_OPTIONS = [
  {
    value: "Arabic",
    label: "Arabic passport",
    description: "Arabic A is compulsory for the child.",
  },
  {
    value: "Non-Arabic",
    label: "Non-Arabic passport",
    description: "Choose first, second, and third language preferences.",
  },
];

export function AdmissionStepAcademic() {
  const { watch, setValue } = useFormContext<AdmissionData>();

  const category = watch("enrollment.category") ?? "";
  const passportType = watch("academic.passportType");
  const preferences = watch("academic.languagePreferences") ?? [];
  const toiletTrained = Boolean(watch("academic.toiletTrained"));
  const hasLearningNeeds = Boolean(watch("academic.additionalLearningNeeds"));
  const hasBehaviouralHistory = Boolean(
    watch("academic.previousBehavioralSupport"),
  );
  const hasDiagnosis = Boolean(watch("academic.officialDiagnosis"));

  const selectedLanguages = preferences.map(
    (preference) => preference?.language ?? "",
  );

  return (
    <div className="space-y-5">
      <FormSection
        title="Language programme"
        description="Qatar MoEHE requires Arabic A for Arabic passport holders. Families with a non-Arabic passport choose from the additional-language programme."
      >
        <div className="space-y-4">
          <RadioGroupField
            name="academic.passportType"
            label="Which passport does the child hold?"
            required
            options={PASSPORT_OPTIONS}
            columns={2}
          />

          {passportType === "Arabic" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-forest/20 bg-forest/5 p-4">
                <p className="text-sm font-semibold text-forest">
                  Arabic A is mandatory
                </p>
                <p className="mt-1 text-xs leading-relaxed text-forest/70">
                  Because the child holds an Arabic passport, Arabic A is
                  automatically included in the programme. No language choices
                  are needed.
                </p>
              </div>
              <FileField
                name="academic.arabicAExemption"
                label="Arabic A exemption (optional)"
                hint="Upload only if an exemption has already been approved by the school."
              />
            </div>
          ) : null}

          {passportType === "Non-Arabic" ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-forest/60">
                Language preferences
              </p>
              {[0, 1, 2].map((index) => {
                const selected = selectedLanguages[index] ?? "";
                const options = LANGUAGE_OPTIONS.filter(
                  (language) =>
                    language === selected ||
                    !selectedLanguages.some(
                      (value, otherIndex) =>
                        otherIndex !== index && value === language,
                    ),
                );

                return (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-4 rounded-xl border border-white/70 bg-white/40 p-4 sm:grid-cols-2"
                  >
                    <SelectField
                      name={
                        `academic.languagePreferences.${index}.language` as AdmissionFieldName
                      }
                      label={
                        index === 0
                          ? "1st choice"
                          : index === 1
                            ? "2nd choice"
                            : "3rd choice"
                      }
                      required={index === 0}
                      options={options}
                      placeholder={
                        index === 0 ? "Select a language" : "No preference"
                      }
                    />
                    <TextField
                      name={
                        `academic.languagePreferences.${index}.years` as AdmissionFieldName
                      }
                      label="Years of experience"
                      required={index === 0 || selected !== ""}
                      type="number"
                      min={0}
                      max={20}
                      inputMode="numeric"
                      placeholder="0"
                      hint="Enter 0 if the child is a beginner."
                    />
                  </div>
                );
              })}
            </div>
          ) : null}

          {passportType === "" ? (
            <p className="rounded-xl border border-dashed border-forest/20 bg-white/30 px-4 py-3 text-xs text-forest/65">
              Select a passport type to see the language requirements.
            </p>
          ) : null}
        </div>
      </FormSection>

      {isPrimarySecondary(category) ? null : (
        <FormSection
          title="Readiness"
          description="This helps the Early Years team plan staffing and the first weeks of school."
        >
          <div className="space-y-3">
            <BooleanRadio
              name="academic.toiletTrained"
              label="Is the child toilet-trained?"
              required
              hint="Children who are not yet toilet-trained require a two-week readiness period at home before their start date."
            />
            {!toiletTrained ? (
              <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900">
                <p className="font-semibold">Two-week readiness period</p>
                <p className="mt-1">
                  Because the child is not yet toilet-trained, the Admissions
                  team will schedule a two-week home readiness period before the
                  first school day. The start date will be confirmed during the
                  family meeting.
                </p>
              </div>
            ) : null}
          </div>
        </FormSection>
      )}

      <FormSection
        title="Additional learning needs"
        description="Disclose any support that would help the school prepare the right classroom environment."
      >
        <div className="space-y-4">
          <SwitchField
            name="academic.additionalLearningNeeds"
            label="Additional learning needs"
            description="For example speech support, occupational therapy, or an individual education plan."
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("academic.additionalLearningNeedsDetails", "", {
                  shouldValidate: false,
                });
              }
            }}
          />
          {hasLearningNeeds ? (
            <TextAreaField
              name="academic.additionalLearningNeedsDetails"
              label="Details of the additional learning needs"
              required
              rows={3}
              placeholder="Describe the need, the support received so far, and any strategies that work well."
            />
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Previous behavioural support"
        description="A supportive history helps the school avoid repeating strategies that did not work."
      >
        <div className="space-y-4">
          <SwitchField
            name="academic.previousBehavioralSupport"
            label="Previous behavioural support"
            description="Has the child received behavioural therapy, counselling, or a support plan?"
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("academic.previousBehavioralSupportDetails", "", {
                  shouldValidate: false,
                });
              }
            }}
          />
          {hasBehaviouralHistory ? (
            <TextAreaField
              name="academic.previousBehavioralSupportDetails"
              label="Details of the previous support"
              required
              rows={3}
              placeholder="Describe the support, when it took place, and the outcome."
            />
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Official diagnosis"
        description="If the child has an official diagnosis, attach the report so the inclusion team can review it before the assessment."
      >
        <div className="space-y-4">
          <SwitchField
            name="academic.officialDiagnosis"
            label="The child has an official diagnosis"
            description="A diagnosis from a licensed clinician that affects learning, behaviour, or medical care."
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("academic.officialDiagnosisDetails", "", {
                  shouldValidate: false,
                });
                setValue("academic.officialDiagnosisFile", null, {
                  shouldValidate: false,
                });
              }
            }}
          />
          {hasDiagnosis ? (
            <>
              <TextAreaField
                name="academic.officialDiagnosisDetails"
                label="Diagnosis details"
                required
                rows={3}
                placeholder="Name of the diagnosis, diagnosing clinician, and date of the report."
              />
              <FileField
                name="academic.officialDiagnosisFile"
                label="Official diagnosis report"
                required
                hint="Upload the full report as a PDF or a clear photograph."
              />
            </>
          ) : null}
        </div>
      </FormSection>
    </div>
  );
}
