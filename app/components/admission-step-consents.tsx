"use client";

import { useFormContext } from "react-hook-form";
import {
  CheckboxField,
  FileField,
  FormSection,
  RadioGroupField,
  SignatureBlockField,
} from "./admission-field";
import {
  CONSENT_VALUES,
  isGradeFourOrAbove,
  type AdmissionData,
} from "@/app/lib/admissions/admission-form";

export function AdmissionStepConsents() {
  const { watch } = useFormContext<AdmissionData>();
  const gradeLevel = watch("enrollment.gradeLevel") ?? "";
  const requiresConfidentialForm = isGradeFourOrAbove(gradeLevel);

  return (
    <div className="space-y-5">
      <FormSection
        title="Media release"
        description="Choose separately whether the school may use your child's photographs and video."
      >
        <div className="space-y-4">
          <RadioGroupField
            name="consents.media.socialMedia"
            label="Social media"
            required
            options={CONSENT_VALUES}
            columns={2}
            hint="AIS social media channels, including Instagram, Facebook, and LinkedIn."
          />
          <RadioGroupField
            name="consents.media.externalOrganizations"
            label="External organisations"
            required
            options={CONSENT_VALUES}
            columns={2}
            hint="Accreditation bodies, local press, and partner organisations."
          />
          <SignatureBlockField
            base="consents.media.signature"
            title="Media release signature"
            description="Sign to confirm the choices above."
          />
        </div>
      </FormSection>

      <FormSection
        title="Financial & policy acknowledgment"
        description="Please read both statements carefully before signing."
      >
        <div className="space-y-3">
          <CheckboxField
            name="consents.financial.noRefundAcknowledged"
            label="No-refund policy"
            required
            description="I understand that application, assessment, and enrolment fees are non-refundable once paid."
          />
          <CheckboxField
            name="consents.financial.informationAccurate"
            label="Accuracy of information"
            required
            description="I confirm that every detail in this application is true and complete, and I will notify the school of any change."
          />
          <SignatureBlockField
            base="consents.financial.signature"
            title="Financial & policy signature"
            description="Sign to acknowledge the no-refund policy and the accuracy of this application."
          />
        </div>
      </FormSection>

      <FormSection
        title="Qatar data privacy compliance"
        description="Required under Qatar's Personal Data Privacy Protection Law (PDPPL - Law No. 13 of 2016)."
      >
        <CheckboxField
          name="consents.privacy.dataProcessing"
          label="Data processing consent"
          required
          description="I consent to the collection and processing of this personal and medical data by Academia International School in accordance with Qatar’s Personal Data Privacy Protection Law (PDPPL - Law No. 13 of 2016) for educational and administrative purposes."
        />
      </FormSection>

      <FormSection
        title="Medical declaration"
        description="The school relies on this information to keep your child safe."
      >
        <div className="space-y-4">
          <p className="rounded-xl border border-forest/15 bg-forest/5 p-4 text-xs leading-relaxed text-forest/75">
            I confirm that the medical information in this application is
            accurate and complete. I will inform the school nurse immediately if
            my child&apos;s health, medication, or emergency contact details
            change. I understand that the school will follow the permissions
            given in step 5.
          </p>
          <SignatureBlockField
            base="consents.medical.signature"
            title="Medical declaration signature"
            description="Sign to confirm the medical declaration above."
          />
        </div>
      </FormSection>

      <FormSection
        title="Document checklist"
        description="Upload clear colour scans or photographs. Each file may be up to 10 MB."
      >
        <div className="space-y-5">
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-forest/60">
              Child documents
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FileField
                name="documents.childPassport"
                label="Child's passport copy"
                required
              />
              <FileField
                name="documents.childQid"
                label="Child's QID copy"
                required
              />
              <FileField
                name="documents.birthCertificate"
                label="Birth certificate"
                required
              />
              <FileField
                name="documents.immunizationRecords"
                label="Immunization records"
                required
                hint="The full vaccination card or the Ministry immunization printout."
              />
            </div>
          </div>

          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-forest/60">
              Parent / guardian documents
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FileField
                name="documents.fatherPassport"
                label="Father's passport copy"
                required
              />
              <FileField
                name="documents.fatherQid"
                label="Father's QID copy"
                required
              />
              <FileField
                name="documents.motherPassport"
                label="Mother's passport copy"
                required
              />
              <FileField
                name="documents.motherQid"
                label="Mother's QID copy"
                required
              />
            </div>
          </div>

          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-forest/60">
              Supporting documents
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FileField
                name="documents.goodMoralCharacter"
                label="Good moral character certificate"
                hint="Optional here. Required before enrolment when transferring from another school."
              />
              <FileField
                name="documents.lastTwoYearsReports"
                label="Last two years' school reports"
                hint="Optional here. Required before enrolment when previous school records exist."
              />
              {requiresConfidentialForm ? (
                <FileField
                  name="documents.confidentialForm"
                  label="Confidential form"
                  required
                  hint="Required for Grade 4 and above. Ask the current school to send the sealed confidential report directly, or upload the signed copy."
                />
              ) : null}
            </div>
          </div>
        </div>
      </FormSection>
    </div>
  );
}
