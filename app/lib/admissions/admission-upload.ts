"use client";

/**
 * Direct-to-storage enrollment upload.
 *
 * The browser posts the full multipart application — scalar fields and every
 * attached document — straight to PocketBase. Nothing heavy is sent through a
 * Next.js Server Action, so Vercel's 4.5 MB action body limit no longer applies
 * to admissions. After this resolves, the form only sends the lightweight
 * record metadata to `sendEnrollmentEmail` for the Resend confirmation.
 */

import PocketBase, { ClientResponseError } from "pocketbase";

import type { AdmissionData } from "@/app/lib/admissions/admission-form";
import {
  buildAdmissionFormData,
  collectionForAdmission,
  createAdmissionReference,
  type AdmissionCollection,
} from "@/app/lib/admissions/admission-records";
import {
  validateAdmissionFile,
  type UploadedDocumentMetadata,
} from "@/app/lib/admissions/file-validation";
import {
  POCKETHOST_BUSY_MESSAGE,
  isPocketHostColdStartStatus,
  isTimeoutOrAbortError,
} from "@/app/lib/pocketbase/utils";

export type AdmissionUploadResult =
  | {
      ok: true;
      recordId: string;
      reference: string;
      collection: AdmissionCollection;
      documents: UploadedDocumentMetadata[];
    }
  | { ok: false; message: string };

const UPLOAD_TIMEOUT_MS = 30_000;
const COLD_START_RETRY_DELAY_MS = 2_000;

function resolveBaseUrl(): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim();
  return baseUrl ? baseUrl.replace(/\/+$/, "") : null;
}

type NamedUploadEntry = {
  field: string;
  label: string;
  file: File | null;
  imageOnly?: boolean;
};

function collectAdmissionUploads(data: AdmissionData): NamedUploadEntry[] {
  return [
    {
      field: "student.photo",
      label: "Student recent picture",
      file: data.student.photo,
      imageOnly: true,
    },
    {
      field: "academic.arabicAExemption",
      label: "Arabic A exemption",
      file: data.academic.arabicAExemption,
    },
    {
      field: "academic.officialDiagnosisFile",
      label: "Official diagnosis report",
      file: data.academic.officialDiagnosisFile,
    },
    {
      field: "documents.fatherPassport",
      label: "Father's passport copy",
      file: data.documents.fatherPassport,
    },
    {
      field: "documents.fatherQid",
      label: "Father's QID copy",
      file: data.documents.fatherQid,
    },
    {
      field: "documents.motherPassport",
      label: "Mother's passport copy",
      file: data.documents.motherPassport,
    },
    {
      field: "documents.motherQid",
      label: "Mother's QID copy",
      file: data.documents.motherQid,
    },
    {
      field: "documents.childPassport",
      label: "Child's passport copy",
      file: data.documents.childPassport,
    },
    {
      field: "documents.childQid",
      label: "Child's QID copy",
      file: data.documents.childQid,
    },
    {
      field: "documents.birthCertificate",
      label: "Birth certificate",
      file: data.documents.birthCertificate,
    },
    {
      field: "documents.immunizationRecords",
      label: "Immunization records",
      file: data.documents.immunizationRecords,
    },
    {
      field: "documents.goodMoralCharacter",
      label: "Good moral character certificate",
      file: data.documents.goodMoralCharacter,
    },
    {
      field: "documents.lastTwoYearsReports",
      label: "Last two years' school reports",
      file: data.documents.lastTwoYearsReports,
    },
    {
      field: "documents.confidentialForm",
      label: "Confidential form",
      file: data.documents.confidentialForm,
    },
  ];
}

function validateAllAdmissionFiles(
  data: AdmissionData,
):
  | { ok: true; documents: UploadedDocumentMetadata[] }
  | { ok: false; message: string } {
  const documents: UploadedDocumentMetadata[] = [];

  for (const entry of collectAdmissionUploads(data)) {
    if (!entry.file) continue;

    const result = validateAdmissionFile(entry.file, {
      imageOnly: entry.imageOnly,
    });

    if (!result.ok) {
      return {
        ok: false,
        message: `${entry.label}: ${result.message}`,
      };
    }

    documents.push({
      field: entry.field,
      name: entry.file.name,
      size: entry.file.size,
      type: entry.file.type,
    });
  }

  return { ok: true, documents };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function uploadAdmission(
  data: AdmissionData,
  reference: string = createAdmissionReference(),
): Promise<AdmissionUploadResult> {
  const baseUrl = resolveBaseUrl();

  if (!baseUrl) {
    console.error(
      "[admission-upload] NEXT_PUBLIC_POCKETBASE_URL is not configured.",
    );
    return {
      ok: false,
      message:
        "The application service is not configured. Please contact info@academiaedu.org directly.",
    };
  }

  const fileCheck = validateAllAdmissionFiles(data);
  if (!fileCheck.ok) {
    return { ok: false, message: fileCheck.message };
  }

  const collection = collectionForAdmission(data);
  const pb = new PocketBase(baseUrl);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const form = buildAdmissionFormData(data, reference, collection);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

    try {
      const record = await pb.collection(collection).create(form, {
        requestKey: null,
        signal: controller.signal,
      });

      if (!record?.id) {
        console.error(
          "[admission-upload] PocketBase returned a record without an id.",
        );
        return {
          ok: false,
          message:
            "We could not confirm your application was saved. Please try again in a moment.",
        };
      }

      return {
        ok: true,
        recordId: record.id,
        reference,
        collection,
        documents: fileCheck.documents,
      };
    } catch (error) {
      if (error instanceof ClientResponseError) {
        if (error.status === 429) {
          console.warn("[admission-upload] PocketHost rate limit hit (HTTP 429).");
          return { ok: false, message: POCKETHOST_BUSY_MESSAGE };
        }

        if (isPocketHostColdStartStatus(error.status)) {
          console.warn(
            `[admission-upload] PocketHost cold start / gateway error (HTTP ${error.status}, attempt ${attempt}/2).`,
          );
          if (attempt < 2) {
            await sleep(COLD_START_RETRY_DELAY_MS);
            continue;
          }
          return { ok: false, message: POCKETHOST_BUSY_MESSAGE };
        }
      }

      if (isTimeoutOrAbortError(error)) {
        console.warn("[admission-upload] PocketHost upload timed out.");
        return { ok: false, message: POCKETHOST_BUSY_MESSAGE };
      }

      // PocketBase client errors may include the raw response body; keep that in
      // the console and show the family a stable, actionable message.
      console.error("[admission-upload] PocketBase create failed:", error);

      return {
        ok: false,
        message:
          "We could not upload your application documents right now. Please check your connection and try again, or contact info@academiaedu.org for assistance.",
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, message: POCKETHOST_BUSY_MESSAGE };
}
