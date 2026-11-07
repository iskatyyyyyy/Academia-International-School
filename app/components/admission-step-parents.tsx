"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import {
  FormSection,
  RadioGroupField,
  SelectField,
  TextField,
  type AdmissionFieldName,
} from "./admission-field";
import {
  CUSTODY_OPTIONS,
  EMERGENCY_LOCATIONS,
  INVOICE_BILLED_TO,
  MARITAL_STATUSES,
  NATIONALITIES,
  PRIMARY_CONTACTS,
  createEmergencyContact,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";

type ParentSide = "father" | "mother";

function ParentCard({ side, title }: { side: ParentSide; title: string }) {
  const { watch } = useFormContext<AdmissionData>();
  const nationality = watch(`parents.${side}.nationality`);

  return (
    <FormSection
      title={title}
      description="Provide the details shown on this parent's official documents."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          name={`parents.${side}.name` as AdmissionFieldName}
          label="Full name"
          required
          autoComplete="name"
        />
        <SelectField
          name={`parents.${side}.nationality` as AdmissionFieldName}
          label="Nationality"
          required
          options={NATIONALITIES}
        />
        {nationality === "Other" ? (
          <TextField
            name={`parents.${side}.nationalityOther` as AdmissionFieldName}
            label="Please specify the nationality"
            required
          />
        ) : null}
        <TextField
          name={`parents.${side}.profession`}
          label="Profession"
          required
        />
        <TextField
          name={`parents.${side}.employer`}
          label="Employer"
          required
        />
        <TextField
          name={`parents.${side}.mobile`}
          label="Mobile number"
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+974 3344 5566"
          hint="8 digits in Qatar, or +country code for an international number."
        />
        <TextField
          name={`parents.${side}.email`}
          label="Email address"
          required
          type="email"
          inputMode="email"
          autoComplete="email"
        />
        <TextField
          name={`parents.${side}.passportNo`}
          label="Passport number"
          placeholder="e.g. P1234567"
        />
        <TextField
          name={`parents.${side}.qid`}
          label="Qatar ID (QID)"
          inputMode="numeric"
          maxLength={11}
          placeholder="11 digits"
          hint="Exactly 11 digits when provided."
        />
      </div>
    </FormSection>
  );
}

export function AdmissionStepParents() {
  const { control, watch } = useFormContext<AdmissionData>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "parents.emergencyContacts",
  });
  const custody = watch("parents.custody");

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ParentCard side="father" title="Father / guardian" />
        <ParentCard side="mother" title="Mother / guardian" />
      </div>

      <FormSection
        title="Family logistics"
        description="These details determine who we contact and who receives invoices."
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectField
            name="parents.maritalStatus"
            label="Marital status"
            required
            options={MARITAL_STATUSES}
          />
          <SelectField
            name="parents.custody"
            label="Custody"
            required
            options={CUSTODY_OPTIONS}
            hint="Select the legal custody arrangement that applies."
          />
          {custody === "Other" ? (
            <TextField
              name="parents.custodyOther"
              label="Please specify the custody arrangement"
              required
            />
          ) : null}
          <SelectField
            name="parents.primaryContact"
            label="Primary contact"
            required
            options={PRIMARY_CONTACTS}
          />
          <SelectField
            name="parents.invoiceBilledTo"
            label="Invoice billed to"
            required
            options={INVOICE_BILLED_TO}
          />
        </div>
      </FormSection>

      <FormSection
        title="Residential address"
        description="Use the address where the family currently lives in Qatar."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="parents.address.area" label="Area" required />
          <TextField name="parents.address.street" label="Street" required />
          <TextField name="parents.address.zone" label="Zone" required />
          <TextField name="parents.address.unit" label="Unit" />
          <TextField name="parents.address.building" label="Building" />
        </div>
      </FormSection>

      <FormSection
        title="Emergency contacts"
        description="At least one adult who is not the primary parent contact should be reachable during the school day."
      >
        <div className="space-y-3">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="rounded-xl border border-white/70 bg-white/40 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-forest/60">
                  Emergency contact {index + 1}
                </p>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                  className="rounded-full px-3 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remove
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  name={`parents.emergencyContacts.${index}.name` as AdmissionFieldName}
                  label="Contact name"
                  required
                  autoComplete="name"
                />
                <TextField
                  name={`parents.emergencyContacts.${index}.number` as AdmissionFieldName}
                  label="Contact number"
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+974 3344 5566"
                />
                <TextField
                  name={`parents.emergencyContacts.${index}.relationship` as AdmissionFieldName}
                  label="Relationship to student"
                  required
                  placeholder="e.g. Grandmother"
                />
                <RadioGroupField
                  name={`parents.emergencyContacts.${index}.location` as AdmissionFieldName}
                  label="Location"
                  required
                  options={EMERGENCY_LOCATIONS}
                  columns={2}
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => append(createEmergencyContact())}
            className="rounded-full border border-forest/20 bg-white/50 px-4 py-2 text-xs font-semibold text-forest transition hover:bg-white/75"
          >
            + Add emergency contact
          </button>
        </div>
      </FormSection>
    </div>
  );
}
