/**
 * Resend transactional email for the Pre-KG → KG2 admission form.
 *
 * Sends the admissions confirmation to the guardian's email on file and
 * attaches the signed Undertaking document (base64) plus a hosted link.
 */

const RESEND_API_URL = "https://api.resend.com/emails";

export type UndertakingAttachment = {
  filename: string;
  content: string; // base64
  contentType: string;
};

export type SendAdmissionEmailInput = {
  to: string;
  studentName: string;
  familyName: string;
  reference: string;
  undertaking: UndertakingAttachment | null;
  undertakingUrl: string;
};

export type SendAdmissionEmailResult = { ok: true } | { ok: false; message: string };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendAdmissionConfirmationEmail(
  input: SendAdmissionEmailInput,
): Promise<SendAdmissionEmailResult> {
  const { to, studentName, familyName, reference, undertaking, undertakingUrl } = input;

  const intro = `
    <p>Dear Admissions Team,</p>
    <p>A new Pre-KG → KG2 admission application has been submitted.</p>
    <p><strong>Student:</strong> ${escapeHtml(studentName)} ${escapeHtml(familyName)}</p>
    <p><strong>Application reference:</strong> ${escapeHtml(reference)}</p>
    <p>The guardian confirmation email was dispatched via Resend.</p>
  `;

  const html = `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
    ${intro}
    <p>The Undertaking document is attached to this email and is also available at: <a href="${escapeHtml(undertakingUrl)}">${escapeHtml(undertakingUrl)}</a></p>
    <p>Regards,<br/>Academia International School Admissions</p>
  </body>
</html>`;

  const text = [
    "Academia International School — Admissions Confirmation",
    "",
    "A new Pre-KG → KG2 admission application has been submitted.",
    `Student: ${studentName} ${familyName}`,
    `Application reference: ${reference}`,
    "",
    "The Undertaking document is attached to this email and is also available at:",
    undertakingUrl,
    "",
    "Regards,",
    "Academia International School Admissions",
  ].join("\n");

  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY ?? ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "Acadia International School <admissions@academiaedu.org>",
        to: [to],
        subject: `Admission Application Received — AIS ${reference}`,
        html,
        text,
        ...(undertaking
          ? {
              attachments: [
                {
                  filename: undertaking.filename,
                  content: undertaking.content, // base64
                  contentType: undertaking.contentType,
                },
              ],
            }
          : {}),
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      return { ok: false, message: `Resend rejected the email (HTTP ${response.status}): ${detail}` };
    }

    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Resend error";
    return { ok: false, message: `Failed to send Resend email: ${message}` };
  }
}
