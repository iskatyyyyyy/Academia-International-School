/**
 * PocketBase persistence for website support tickets.
 *
 * The `ais_inquiries` collection is public-create only (createRule = ""),
 * while list/view/update/delete are superuser-only. These helpers therefore
 * only need the public create endpoint — no API key is exposed to the server
 * action.
 */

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
  | { ok: false; message: string };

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
    const response = await fetch(
      `${POCKETBASE_URL}/api/collections/${INQUIRIES_COLLECTION_NAME}/records`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      return {
        ok: false,
        message: `PocketBase rejected the inquiry (HTTP ${response.status}): ${detail}`,
      };
    }

    const record = (await response.json()) as { id?: string };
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
    return {
      ok: false,
      message: `Failed to reach PocketBase: ${message}`,
    };
  }
}
