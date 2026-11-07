"use client";

import { useFormContext } from "react-hook-form";
import {
  CheckboxField,
  FormSection,
  RadioGroupField,
  SwitchField,
  TextAreaField,
  TextField,
  cx,
} from "./admission-field";
import {
  ALLERGY_SEVERITIES,
  VACCINATIONS,
  type AdmissionData,
  type Vaccination,
} from "@/app/lib/admissions/admission-form";

const CONDITIONS = [
  { key: "asthma", label: "Asthma" },
  { key: "epilepsy", label: "Epilepsy" },
  { key: "heartDisease", label: "Heart disease" },
  { key: "diabetes", label: "Diabetes" },
  { key: "foodIntolerance", label: "Food intolerance" },
] as const;

export function AdmissionStepMedical() {
  const { watch, setValue } = useFormContext<AdmissionData>();

  const allergySeverity = watch("medical.allergies.severity");
  const hasSurgeries = Boolean(watch("medical.surgeries.present"));
  const hasRestrictions = Boolean(watch("medical.physicalRestrictions.present"));
  const takesMedication = Boolean(watch("medical.longTermMedication.present"));
  const vaccinations = (watch("medical.vaccinations") ?? []) as Vaccination[];

  function toggleVaccination(vaccine: Vaccination, checked: boolean) {
    const next = checked
      ? Array.from(new Set([...vaccinations, vaccine]))
      : vaccinations.filter((item) => item !== vaccine);
    setValue("medical.vaccinations", next, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  return (
    <div className="space-y-5">
      <FormSection
        title="Health card"
        description="The Hamad Health Card is used by the school nurse and for Ministry reporting."
      >
        <TextField
          name="medical.hamadHealthCardNo"
          label="Hamad Health Card number"
          required
          inputMode="numeric"
          placeholder="e.g. 123456789"
          hint="If the card has not been issued yet, enter “Pending” and update the school once it arrives."
        />
      </FormSection>

      <FormSection
        title="Medical conditions"
        description="Tick every condition that applies. The school nurse will follow up for a care plan where needed."
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CONDITIONS.map((condition) => (
            <CheckboxField
              key={condition.key}
              name={
                `medical.conditions.${condition.key}` as
                  | "medical.conditions.asthma"
                  | "medical.conditions.epilepsy"
                  | "medical.conditions.heartDisease"
                  | "medical.conditions.diabetes"
                  | "medical.conditions.foodIntolerance"
              }
              label={condition.label}
            />
          ))}
        </div>
      </FormSection>

      <FormSection
        title="Allergies"
        description="Select the highest severity the child has experienced. Choose None if there are no known allergies."
      >
        <div className="space-y-4">
          <RadioGroupField
            name="medical.allergies.severity"
            label="Allergy severity"
            required
            options={ALLERGY_SEVERITIES}
            columns={4}
          />
          {allergySeverity && allergySeverity !== "None" ? (
            <TextAreaField
              name="medical.allergies.details"
              label="Allergy details"
              required
              rows={3}
              placeholder="List the allergens, the reaction, and the emergency action plan."
            />
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Surgery & physical restrictions"
        description="Include planned or past procedures and any activity the child must avoid."
      >
        <div className="space-y-4">
          <SwitchField
            name="medical.surgeries.present"
            label="The child has had surgery"
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("medical.surgeries.details", "", {
                  shouldValidate: false,
                });
              }
            }}
          />
          {hasSurgeries ? (
            <TextAreaField
              name="medical.surgeries.details"
              label="Surgery details"
              required
              rows={2}
              placeholder="Procedure, date, and any after-effects the school should know about."
            />
          ) : null}

          <SwitchField
            name="medical.physicalRestrictions.present"
            label="The child has physical restrictions"
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("medical.physicalRestrictions.details", "", {
                  shouldValidate: false,
                });
              }
            }}
          />
          {hasRestrictions ? (
            <TextAreaField
              name="medical.physicalRestrictions.details"
              label="Physical restriction details"
              required
              rows={2}
              placeholder="For example: no contact sports, limited stair climbing, or a temporary cast."
            />
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Long-term medication"
        description="Medication that the school nurse may need to store or administer during the school day."
      >
        <div className="space-y-4">
          <SwitchField
            name="medical.longTermMedication.present"
            label="The child takes long-term medication"
            onCheckedChange={(checked) => {
              if (!checked) {
                setValue("medical.longTermMedication.type", "", {
                  shouldValidate: false,
                });
                setValue("medical.longTermMedication.dosage", "", {
                  shouldValidate: false,
                });
                setValue("medical.longTermMedication.duration", "", {
                  shouldValidate: false,
                });
              }
            }}
          />
          {takesMedication ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <TextField
                name="medical.longTermMedication.type"
                label="Type"
                required
                placeholder="e.g. Inhaler"
              />
              <TextField
                name="medical.longTermMedication.dosage"
                label="Dosage"
                required
                placeholder="e.g. 2 puffs"
              />
              <TextField
                name="medical.longTermMedication.duration"
                label="Duration"
                required
                placeholder="e.g. As needed"
              />
            </div>
          ) : null}
        </div>
      </FormSection>

      <FormSection
        title="Medical permissions"
        description="Emergency care consent is required for enrolment. The other permissions are optional."
      >
        <div className="space-y-3">
          <CheckboxField
            name="medical.permissions.emergencyCare"
            label="Emergency medical care consent"
            required
            description="I authorise the school to seek emergency medical care for my child if I cannot be reached."
          />
          <SwitchField
            name="medical.permissions.paracetamol"
            label="Administer Paracetamol"
            description="Allow the school nurse to give age-appropriate Paracetamol when needed."
          />
          <SwitchField
            name="medical.permissions.buscopan"
            label="Administer Buscopan"
            description="Allow the school nurse to give Buscopan for stomach cramps when needed."
          />
        </div>
      </FormSection>

      <FormSection
        title="Vaccinations"
        description="Tick every vaccination the child has received. Immunization records are uploaded in step 6."
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setValue("medical.vaccinations", [...VACCINATIONS], {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              className="rounded-full border border-forest/20 bg-white/50 px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-white/75"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() =>
                setValue("medical.vaccinations", [], {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              className="rounded-full border border-forest/20 bg-white/50 px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:bg-white/75"
            >
              Clear all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {VACCINATIONS.map((vaccine) => {
              const checked = vaccinations.includes(vaccine);
              const id = `vaccination-${vaccine.replace(/[^a-zA-Z0-9]/g, "-")}`;
              return (
                <label
                  key={vaccine}
                  htmlFor={id}
                  className={cx(
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium text-forest transition",
                    checked
                      ? "border-forest/35 bg-forest/10"
                      : "border-white/70 bg-white/45 hover:bg-white/60",
                  )}
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      toggleVaccination(vaccine, event.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-forest"
                  />
                  {vaccine}
                </label>
              );
            })}
          </div>
        </div>
      </FormSection>
    </div>
  );
}
