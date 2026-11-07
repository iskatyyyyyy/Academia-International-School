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

import PocketBase from "pocketbase";

import type { AdmissionData } from "@/app/lib/admissions/admission-form";
import {
  buildAdmissionFormData,
  collectionForAdmission,
  createAdmissionReference,
  type AdmissionCollection,
} from "@/app/lib/admissions/admission-records";

export type AdmissionUploadResult =
  | {
      ok: true;
      recordId: string;
      reference: string;
      collection: AdmissionCollection;
    }
  | { ok: false; message: string };

function resolveBaseUrl(): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL?.trim();
  return baseUrl ? baseUrl.replace(/\/+$/, "") : null;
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

  const collection = collectionForAdmission(data);
  const form = buildAdmissionFormData(data, reference, collection);

  try {
    const pb = new PocketBase(baseUrl);
    const record = await pb.collection(collection).create(form);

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

    return { ok: true, recordId: record.id, reference, collection };
  } catch (error) {
    // PocketBase client errors may include the raw response body; keep that in
    // the console and show the family a stable, actionable message.
    console.error("[admission-upload] PocketBase create failed:", error);

    return {
      ok: false,
      message:
        "We could not upload your application documents right now. Please check your connection and try again, or contact info@academiaedu.org for assistance.",
    };
  }
}
