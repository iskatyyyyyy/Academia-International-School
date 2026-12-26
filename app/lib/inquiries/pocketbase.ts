/**
 * PocketBase persistence for website support tickets.
 *
 * The `ais_inquiries` collection is public-create only (createRule = ""),
 * while list/view/update/delete are superuser-only. These helpers therefore
 * only need the public create endpoint — no API key is exposed to the server
 * action.
 */

import {
  POCKETHOST_BUSY_MESSAGE,
  fetchPocketHost,
} from "@/app/lib/pocketbase/utils";

const POCKETBASE_URL = (
  process.env.POCKETBASE_URL ??
  process.env.NEXT_PUBLIC_POCKETBASE_URL ??
  process.env.POCKBASE_URL ??
  "http://localhost:8090"
).replace(/\/$/, "");

export const INQUIRIES_COLLECTION_NAME = "ais_inquiries";

export const INQUIRY_STATUSES = ["Open", "Pending", "Resolved"] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export type InquiryInput = {
  parent_name: string;
  email: string;
  mobile: string;
  department: string;
  grade_level?: string;
  message: string;
  data_consent: boolean;
  status?: InquiryStatus;
};

export type SaveInquiryResult =
  | { ok: true; recordId: string }
  | { ok: false; message: string; retryable?: boolean };

/**
 * Inserts a sanitized inquiry into `ais_inquiries`.
 *
 * Field names match the collection schema exactly. The status defaults to
 * "Open" here because PocketBase select fields use a zero-default ("") rather
 * than a schema-level default.
 */
export async function saveInquiryToPocketBase(
  inquiry: InquiryInput,
): Promise<SaveInquiryResult> {
  const payload = {
    parent_name: inquiry.parent_name,
    email: inquiry.email,
    mobile: inquiry.mobile,
    department: inquiry.department,
    grade_level: inquiry.grade_level ?? "",
    message: inquiry.message,
    data_consent: inquiry.data_consent,
    status: inquiry.status ?? "Open",
  };

  try {
    const result = await fetchPocketHost(
      `${POCKETBASE_URL}/api/collections/${INQUIRIES_COLLECTION_NAME}/records`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
      {
        label: "inquiries-pocketbase",
        timeoutMs: 12000,
        // Gateway 502/503/504 happens while PocketHost wakes an idle instance;
        // do not retry on timeout for POST so a slow write is never duplicated.
        retryOnColdStart: true,
        retryOnTimeout: false,
        retryDelayMs: 1500,
      },
    );

    if (!result.ok) {
      if (
        result.reason === "rate_limited" ||
        result.reason === "cold_start" ||
        result.reason === "timeout" ||
        result.reason === "network"
      ) {
        return {
          ok: false,
          retryable: true,
          message: POCKETHOST_BUSY_MESSAGE,
        };
      }

      const detail = result.response ? await result.response.text() : "";
      return {
        ok: false,
        message: `PocketBase rejected the inquiry (HTTP ${result.status ?? "unknown"}): ${detail}`,
      };
    }

    const record = (await result.response.json()) as { id?: string };
    if (!record.id) {
      return {
        ok: false,
        message: "PocketBase returned an inquiry record without an id.",
      };
    }

    return { ok: true, recordId: record.id };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown PocketBase error";
    console.error("[inquiries-pocketbase] Unexpected error:", message);
    return {
      ok: false,
      retryable: true,
      message: POCKETHOST_BUSY_MESSAGE,
    };
  }
}
