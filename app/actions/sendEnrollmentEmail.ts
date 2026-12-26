'use server';

import { Resend } from 'resend';
import { z } from 'zod';

import {
  ADMISSION_COLLECTIONS,
  createAdmissionReference,
  type AdmissionCollection,
} from '@/app/lib/admissions/admission-records';
import { GRADE_LEVELS, PRIMARY_CONTACTS } from '@/app/lib/admissions/admission-form';
import {
  MAX_ADMISSION_FILE_SIZE_BYTES,
  validateAdmissionFileMetadata,
} from '@/app/lib/admissions/file-validation';
import {
  isHoneypotTripped,
  toSafeLogString,
} from '@/app/lib/security/honeypot';

/* ------------------------------------------------------------------ */
/* Optional abuse-protection integration points (no env vars required) */
/* ------------------------------------------------------------------ */
/*
 * 1. Per-IP Rate Limiting (`@upstash/ratelimit` + `@upstash/redis`):
 *    When UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured,
 *    enforce a per-IP sliding window at the top of `sendEnrollmentEmail`
 *    (after the honeypot check) using Next.js `headers()`:
 *
 *      import { headers } from 'next/headers';
 *      import { Ratelimit } from '@upstash/ratelimit';
 *      import { Redis } from '@upstash/redis';
 *
 *      const ratelimit =
 *        process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
 *          ? new Ratelimit({
 *              redis: Redis.fromEnv(),
 *              limiter: Ratelimit.slidingWindow(5, '15 m'),
 *              prefix: 'ais:admissions',
 *            })
 *          : null;
 *
 *      if (ratelimit) {
 *        const reqHeaders = await headers();
 *        const ip =
 *          reqHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ??
 *          reqHeaders.get('x-real-ip') ??
 *          'anonymous';
 *        const { success } = await ratelimit.limit(ip);
 *        if (!success) {
 *          return {
 *            error:
 *              'Too many enrollment confirmation requests were received. Please wait a few minutes or contact info@academiaedu.org.',
 *          };
 *        }
 *      }
 *
 * 2. Cloudflare Turnstile Token Verification:
 *    When TURNSTILE_SECRET_KEY is configured, accept `turnstile_token` in the
 *    payload and verify it against Cloudflare before dispatching emails:
 *
 *      if (process.env.TURNSTILE_SECRET_KEY) {
 *        const verifyRes = await fetch(
 *          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
 *          {
 *            method: 'POST',
 *            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
 *            body: new URLSearchParams({
 *              secret: process.env.TURNSTILE_SECRET_KEY,
 *              response: data.turnstile_token ?? '',
 *            }),
 *          },
 *        );
 *        const outcome = (await verifyRes.json()) as { success?: boolean };
 *        if (!outcome.success) {
 *          return { error: 'Security verification failed. Please reload and try again.' };
 *        }
 *      }
 */

/* ------------------------------------------------------------------ */
/* Global constants                                                    */
/* ------------------------------------------------------------------ */

const FROM_ADDRESS = 'Academia International School <no-reply@alnoor-academia.org>';
const ADMIN_INBOX = 'info@academiaedu.org';
const LOGO_URL = 'https://www.alnoor-academia.org/academia-international-school.png';
const BRAND_COLOR = '#044c2c';

/** Strict upper bounds for every user-controlled string in this action. */
const LIMITS = {
  gradeLevel: 50,
  personName: 120,
  studentName: 80,
  email: 254,
  phone: 30,
  primaryContact: 20,
  honeypot: 200,
  reference: 60,
  recordId: 64,
  documentField: 60,
  documentName: 255,
  documentType: 100,
  maxDocuments: 20,
} as const;

/** Single-line fields must not allow header/HTML injection via line breaks. */
const hasNoLineBreaks = (value: string) => !/[\r\n]/.test(value);

/** Permissive international or Qatar phone format when a number is provided. */
const optionalPhoneSchema = z
  .string()
  .trim()
  .max(LIMITS.phone, { error: 'The phone number is too long.' })
  .refine(
    (value) => {
      if (value === '') return true;
      const compact = value.replace(/[\s()-]/g, '');
      return /^(?:\+?974)?\d{8}$/.test(compact) || /^\+\d{8,15}$/.test(compact);
    },
    { error: 'Enter a valid phone number.' },
  )
  .optional();

const optionalEmailSchema = z
  .string()
  .trim()
  .max(LIMITS.email, { error: 'The email address is too long.' })
  .refine(
    (value) => value === '' || z.email().safeParse(value).success,
    { error: 'Enter a valid email address.' },
  )
  .optional();

const uploadedDocumentMetaSchema = z
  .object({
    field: z
      .string()
      .trim()
      .min(1, { error: 'Document field name is required.' })
      .max(LIMITS.documentField, { error: 'Document field name is too long.' })
      .refine(hasNoLineBreaks, { error: 'Invalid document field name.' }),
    name: z
      .string()
      .trim()
      .min(1, { error: 'Document filename is required.' })
      .max(LIMITS.documentName, { error: 'Document filename is too long.' })
      .refine(hasNoLineBreaks, { error: 'Invalid document filename.' }),
    size: z
      .number()
      .int()
      .min(1, { error: 'Uploaded document cannot be empty.' })
      .max(MAX_ADMISSION_FILE_SIZE_BYTES, {
        error: 'Uploaded document exceeds the 10 MB limit.',
      }),
    type: z
      .string()
      .trim()
      .max(LIMITS.documentType, { error: 'Document MIME type is too long.' }),
  })
  .superRefine((doc, ctx) => {
    const check = validateAdmissionFileMetadata(doc, {
      imageOnly: doc.field === 'student.photo',
    });
    if (!check.ok) {
      ctx.addIssue({
        code: 'custom',
        path: ['name'],
        message: check.message,
      });
    }
  });

const UNDERTAKING_FILENAME = 'AIS_Enrollment_Undertaking.pdf';
const UNDERTAKING_URL = `https://www.alnoor-academia.org/documents/${UNDERTAKING_FILENAME}`;

const POCKETBASE_BASE_URL = (
  process.env.POCKETBASE_URL ??
  process.env.NEXT_PUBLIC_POCKETBASE_URL ??
  process.env.POCKBASE_URL ??
  'http://localhost:8090'
).replace(/\/$/, '');

const POCKETBASE_DASHBOARD_URL = `${POCKETBASE_BASE_URL}/_/`;

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/**
 * The browser uploads the full application (including every document) directly
 * to PocketBase. This action receives only the lightweight record metadata
 * needed to render and route the confirmation emails, keeping the request far
 * below the Server Action body limit.
 */
const enrollmentEmailSchema = z.object({
  // Hidden anti-bot fields. Real users submit empty strings.
  bot_check: z
    .string()
    .max(LIMITS.honeypot, { error: 'Invalid submission.' })
    .optional(),
  website: z
    .string()
    .max(LIMITS.honeypot, { error: 'Invalid submission.' })
    .optional(),
  reference: z
    .string()
    .trim()
    .min(1, { error: 'The application reference is required.' })
    .max(LIMITS.reference, { error: 'The application reference is too long.' })
    .refine(hasNoLineBreaks, { error: 'Invalid application reference.' }),
  recordId: z
    .string()
    .trim()
    .min(1, { error: 'The PocketBase record id is required.' })
    .max(LIMITS.recordId, { error: 'The PocketBase record id is too long.' })
    .regex(/^[A-Za-z0-9_-]+$/, { error: 'Invalid PocketBase record id.' }),
  collection: z.enum(
    [ADMISSION_COLLECTIONS.prekg, ADMISSION_COLLECTIONS.primary],
    { error: 'Unknown enrollment collection.' },
  ),
  enrollment: z.object({
    gradeLevel: z.enum(GRADE_LEVELS, {
      error: 'Select a valid applied grade level.',
    }),
  }),
  student: z.object({
    firstName: z
      .string()
      .trim()
      .min(1, { error: 'The student first name is required.' })
      .max(LIMITS.studentName, { error: 'The student first name is too long.' })
      .refine(hasNoLineBreaks, { error: 'The student first name cannot contain line breaks.' }),
    middleName: z
      .string()
      .trim()
      .max(LIMITS.studentName, { error: 'The student middle name is too long.' })
      .refine(hasNoLineBreaks, { error: 'The student middle name cannot contain line breaks.' })
      .optional(),
    familyName: z
      .string()
      .trim()
      .min(1, { error: 'The student family name is required.' })
      .max(LIMITS.studentName, { error: 'The student family name is too long.' })
      .refine(hasNoLineBreaks, { error: 'The student family name cannot contain line breaks.' }),
    email: optionalEmailSchema,
  }),
  parents: z.object({
    primaryContact: z
      .union([z.literal(''), z.enum(PRIMARY_CONTACTS)])
      .optional(),
    father: z.object({
      name: z
        .string()
        .trim()
        .max(LIMITS.personName, { error: "The father's name is too long." })
        .refine(hasNoLineBreaks, { error: "The father's name cannot contain line breaks." })
        .optional(),
      email: optionalEmailSchema,
      mobile: optionalPhoneSchema,
    }),
    mother: z.object({
      name: z
        .string()
        .trim()
        .max(LIMITS.personName, { error: "The mother's name is too long." })
        .refine(hasNoLineBreaks, { error: "The mother's name cannot contain line breaks." })
        .optional(),
      email: optionalEmailSchema,
      mobile: optionalPhoneSchema,
    }),
  }),
  documents: z
    .array(uploadedDocumentMetaSchema)
    .max(LIMITS.maxDocuments, { error: 'Too many document metadata entries.' })
    .optional(),
});

export type EnrollmentEmailPayload = z.infer<typeof enrollmentEmailSchema>;

type EnrollmentEmailData = EnrollmentEmailPayload;

export type SendEnrollmentEmailResult =
  | {
      success: true;
      reference: string;
      recordId?: string;
      collection?: AdmissionCollection;
      /** Set when the application was stored but a confirmation email failed. */
      warning?: string;
    }
  | { error: string; fieldErrors?: Record<string, string[] | undefined> };

const emailSchema = z.email();

function validEmail(value: string | undefined): string | null {
  if (!value) return null;
  const result = emailSchema.safeParse(value);
  return result.success ? result.data : null;
}

function resolvePrimaryParentEmail(enrollment: EnrollmentEmailData): string | null {
  const { primaryContact, father, mother } = enrollment.parents;
  const primary =
    primaryContact === 'Mother'
      ? mother.email
      : primaryContact === 'Father'
        ? father.email
        : undefined;

  return (
    validEmail(primary) ??
    validEmail(father.email) ??
    validEmail(mother.email) ??
    validEmail(enrollment.student.email)
  );
}

function resolveAdminReplyTo(
  enrollment: EnrollmentEmailData,
  fallbackEmail: string,
): string {
  return (
    validEmail(enrollment.parents.father.email) ??
    validEmail(enrollment.parents.mother.email) ??
    fallbackEmail
  );
}

function resolvePrimaryContactName(enrollment: EnrollmentEmailData): string {
  const { primaryContact, father, mother } = enrollment.parents;
  const primary =
    primaryContact === 'Mother' ? mother : primaryContact === 'Father' ? father : null;

  return (
    primary?.name?.trim() ||
    father.name?.trim() ||
    mother.name?.trim() ||
    'Parent / Guardian'
  );
}

/* ------------------------------------------------------------------ */
/* HTML helpers                                                        */
/* ------------------------------------------------------------------ */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type DetailRow = {
  label: string;
  value: string;
  /** Set when `value` already contains trusted, escaped HTML (links, line breaks). */
  isHtml?: boolean;
};

function renderDetailRows(rows: DetailRow[]): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;overflow:hidden;">
    ${rows
      .map((row, index) => {
        const border = index === rows.length - 1 ? '' : 'border-bottom:1px solid #e5e7eb;';
        return `<tr>
          <td class="stack-cell stack-label" width="160" valign="top" style="width:160px;padding:14px 16px;background-color:#f8faf9;${border}font-size:11px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:#6b7280;font-weight:700;">${escapeHtml(row.label)}</td>
          <td class="stack-cell stack-value" valign="top" style="padding:14px 16px;${border}font-size:14px;line-height:1.65;color:#111827;word-break:break-word;">${row.isHtml ? row.value : escapeHtml(row.value)}</td>
        </tr>`;
      })
      .join('')}
  </table>`;
}

type EmailLayoutInput = {
  preview: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  footerNote: string;
  body: string;
};

/**
 * Responsive, table-based layout with inline styles so it renders
 * consistently in Outlook, Gmail, Apple Mail, and mobile clients.
 */
function renderEmailLayout({
  preview,
  eyebrow,
  title,
  subtitle,
  footerNote,
  body,
}: EmailLayoutInput): string {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(title)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-padding { padding-left: 20px !important; padding-right: 20px !important; }
      .email-title { font-size: 22px !important; line-height: 1.35 !important; }
      .email-body { padding-top: 28px !important; }
      .stack-cell { display: block !important; width: 100% !important; }
      .stack-label { padding-bottom: 4px !important; border-bottom: 0 !important; }
      .stack-value { padding-top: 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#eef3ef;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#eef3ef;">${escapeHtml(preview)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0;padding:0;background-color:#eef3ef;">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(15,23,42,0.08);">
          <tr>
            <td class="email-padding" style="padding:32px 40px;background-color:${BRAND_COLOR};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                <tr>
                  <td valign="middle" width="60" style="width:60px;">
                    <img src="${LOGO_URL}" width="60" height="auto" alt="AIS Logo" style="display:block;width:60px;max-width:60px;height:auto;" />
                  </td>
                  <td valign="middle" style="padding-left:16px;">
                    <p style="margin:0 0 8px;font-size:11px;line-height:1.4;letter-spacing:2px;text-transform:uppercase;color:#b9e4ce;font-weight:700;">${escapeHtml(eyebrow)}</p>
                    <h1 class="email-title" style="margin:0;font-size:26px;line-height:1.3;color:#ffffff;font-weight:700;font-family:Georgia,'Times New Roman',serif;">${escapeHtml(title)}</h1>
                    ${subtitle ? `<p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:#d7efe2;">${escapeHtml(subtitle)}</p>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-padding email-body" style="padding:34px 40px 36px;background-color:#ffffff;">
              ${body}
            </td>
          </tr>
          <tr>
            <td class="email-padding" style="padding:24px 40px 30px;background-color:#f8faf9;border-top:1px solid #e2e8e4;">
              <p style="margin:0 0 4px;font-size:13px;line-height:1.6;color:#374151;font-weight:700;">Academia International School</p>
              <p style="margin:0 0 12px;font-size:12px;line-height:1.6;color:#6b7280;">Al Mamoura, Doha, Qatar &middot; <a href="mailto:${ADMIN_INBOX}" style="color:${BRAND_COLOR};text-decoration:none;">${ADMIN_INBOX}</a></p>
              <p style="margin:0;font-size:11px;line-height:1.6;color:#9ca3af;">${escapeHtml(footerNote)}</p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0;font-size:11px;line-height:1.5;color:#8a9a90;text-align:center;">&copy; ${new Date().getFullYear()} Academia International School. All rights reserved.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderNextStep(
  step: string,
  title: string,
  description: string,
): string {
  return `<tr>
    <td width="34" valign="top" style="width:34px;padding:0 12px 18px 0;">
      <div style="width:28px;height:28px;border-radius:14px;background-color:${BRAND_COLOR};color:#ffffff;font-size:13px;line-height:28px;text-align:center;font-weight:700;">${escapeHtml(step)}</div>
    </td>
    <td valign="top" style="padding:2px 0 18px;font-size:14px;line-height:1.7;color:#374151;">
      <strong style="color:#111827;">${escapeHtml(title)}</strong><br />
      ${escapeHtml(description)}
    </td>
  </tr>`;
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

function buildParentHtml(
  enrollment: EnrollmentEmailData,
  studentName: string,
  parentEmail: string,
  reference: string,
): string {
  const { gradeLevel } = enrollment.enrollment;
  const { firstName } = enrollment.student;

  const body = `
    <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#1f2937;">Dear Parent / Guardian,</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">
      Thank you for submitting an enrollment application for <strong>${escapeHtml(studentName)}</strong> for <strong>${escapeHtml(gradeLevel)}</strong> at <strong>Academia International School</strong>.
    </p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">
      We are delighted by your interest in joining our school community. Your application has been received and is now with our Admissions team for review.
    </p>
    <p style="margin:0 0 26px;padding:14px 16px;border-radius:10px;background-color:#f4faf6;font-size:14px;line-height:1.6;color:#374151;">
      Your application reference is <strong style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:${BRAND_COLOR};">${escapeHtml(reference)}</strong>. Please quote it in any correspondence.
    </p>

    <p style="margin:0 0 14px;font-size:11px;line-height:1.5;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND_COLOR};font-weight:700;">What Happens Next</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4faf6;border-left:4px solid ${BRAND_COLOR};border-radius:0 10px 10px 0;">
      <tr>
        <td style="padding:22px 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
            ${renderNextStep(
              '1',
              'Document verification',
              'Our admissions team will verify the documents submitted with your application. If anything is missing or unclear, we will contact you at the email address on file.',
            )}
            ${renderNextStep(
              '2',
              'Assessment scheduling',
              `We will contact you to arrange an age-appropriate assessment or interview for ${firstName}. Our team will confirm the date, time, and format in advance.`,
            )}
            ${renderNextStep(
              '3',
              'Admissions decision',
              'Once the review and assessment are complete, we will share the admissions outcome and guide you through the next enrollment steps.',
            )}
          </table>
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 0;font-size:14px;line-height:1.7;color:#374151;">
      For your records, the <strong>Enrollment Undertaking</strong> is attached to this email as
      <strong>${UNDERTAKING_FILENAME}</strong>. Please keep it with your application documents.
    </p>

    <p style="margin:20px 0 0;font-size:14px;line-height:1.7;color:#6b7280;">
      If you have any questions, reply to this email or contact
      <a href="mailto:${ADMIN_INBOX}" style="color:${BRAND_COLOR};text-decoration:underline;">${ADMIN_INBOX}</a>.
      Please quote your child&rsquo;s name and applied grade in any correspondence.
    </p>

    <p style="margin:26px 0 0;font-size:15px;line-height:1.7;color:#374151;">
      Warm regards,<br />
      <strong>Academia International School</strong><br />
      <span style="color:#6b7280;">Admissions Office</span>
    </p>
    <p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:#9ca3af;">Confirmation sent to ${escapeHtml(parentEmail)}.</p>
  `;

  return renderEmailLayout({
    preview: `We received the enrollment application for ${studentName} (${gradeLevel}).`,
    eyebrow: 'Admissions Office',
    title: 'Enrollment Application Received',
    subtitle: `${gradeLevel} application for ${studentName}`,
    footerNote: 'This is an automated confirmation. Please do not send passwords or sensitive documents by email.',
    body,
  });
}

function buildParentText(
  enrollment: EnrollmentEmailData,
  studentName: string,
  parentEmail: string,
  reference: string,
): string {
  const { gradeLevel } = enrollment.enrollment;
  const { firstName } = enrollment.student;

  return [
    'ACADEMIA INTERNATIONAL SCHOOL',
    'Enrollment Application Received',
    '',
    'Dear Parent / Guardian,',
    '',
    `Thank you for submitting an enrollment application for ${studentName} for ${gradeLevel} at Academia International School.`,
    'Your application has been received and is now with our Admissions team for review.',
    '',
    `Application reference: ${reference}`,
    'Please quote this reference in any correspondence.',
    '',
    'WHAT HAPPENS NEXT',
    '1. Document verification - Our admissions team will verify the documents submitted with your application. If anything is missing or unclear, we will contact you.',
    `2. Assessment scheduling - We will contact you to arrange an age-appropriate assessment or interview for ${firstName}.`,
    '3. Admissions decision - Once the review and assessment are complete, we will share the admissions outcome and next enrollment steps.',
    '',
    `For your records, the Enrollment Undertaking is attached to this email as ${UNDERTAKING_FILENAME}.`,
    '',
    `If you have any questions, reply to this email or contact ${ADMIN_INBOX}.`,
    '',
    'Warm regards,',
    'Academia International School',
    'Admissions Office',
    '',
    `Confirmation sent to ${parentEmail}.`,
    `Al Mamoura, Doha, Qatar | ${ADMIN_INBOX}`,
  ].join('\n');
}

function buildAdminHtml(
  enrollment: EnrollmentEmailData,
  studentName: string,
  parentEmail: string,
  adminReplyTo: string,
  primaryContactName: string,
  reference: string,
  collection: string,
): string {
  const { gradeLevel } = enrollment.enrollment;

  const body = `
    <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#1f2937;">Dear Admissions Team,</p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.75;color:#374151;">
      A new enrollment application has been submitted through the school website.
    </p>

    ${renderDetailRows([
      { label: 'Reference', value: reference },
      { label: 'Student Name', value: studentName },
      { label: 'Applied Grade Level', value: gradeLevel },
      { label: 'PocketBase Collection', value: collection },
      { label: 'Primary Contact', value: primaryContactName },
      {
        label: 'Email',
        value: `<a href="mailto:${escapeHtml(parentEmail)}" style="color:${BRAND_COLOR};text-decoration:underline;">${escapeHtml(parentEmail)}</a>`,
        isHtml: true,
      },
    ])}

    <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#9ca3af;">
      Received ${escapeHtml(new Date().toLocaleString('en-QA', { dateStyle: 'medium', timeStyle: 'short' }))}.
      Admin replies will be routed to ${escapeHtml(adminReplyTo)}.
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0;">
      <tr>
        <td style="border-radius:8px;background-color:${BRAND_COLOR};">
          <a href="${escapeHtml(POCKETBASE_DASHBOARD_URL)}" style="display:inline-block;padding:14px 26px;font-size:14px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">Open PocketBase Dashboard</a>
        </td>
      </tr>
    </table>

    <p style="margin:22px 0 0;font-size:13px;line-height:1.7;color:#6b7280;">
      The complete medical, consent, and document payload &mdash; including every uploaded file &mdash; is stored in PocketBase.
      Log in to the dashboard to review the full application before contacting the family.
    </p>

    <p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#9ca3af;word-break:break-all;">
      ${escapeHtml(POCKETBASE_DASHBOARD_URL)}
    </p>
  `;

  return renderEmailLayout({
    preview: `New enrollment application: ${studentName} (${gradeLevel}).`,
    eyebrow: 'Internal Notification',
    title: 'New Enrollment Application',
    subtitle: `${gradeLevel} application for ${studentName}`,
    footerNote: 'Internal notification generated by the Academia International School website.',
    body,
  });
}

function buildAdminText(
  enrollment: EnrollmentEmailData,
  studentName: string,
  parentEmail: string,
  adminReplyTo: string,
  primaryContactName: string,
  reference: string,
  collection: string,
): string {
  const { gradeLevel } = enrollment.enrollment;

  return [
    'ACADEMIA INTERNATIONAL SCHOOL',
    'New Enrollment Application',
    '',
    `Reference: ${reference}`,
    `Student Name: ${studentName}`,
    `Applied Grade Level: ${gradeLevel}`,
    `PocketBase Collection: ${collection}`,
    `Primary Contact: ${primaryContactName}`,
    `Email: ${parentEmail}`,
    '',
    'The complete medical, consent, and document payload is stored in PocketBase.',
    'Review the full application in the dashboard before contacting the family:',
    POCKETBASE_DASHBOARD_URL,
    '',
    `Admin replies will be routed to ${adminReplyTo}.`,
    '',
    `Al Mamoura, Doha, Qatar | ${ADMIN_INBOX}`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Attachment                                                          */
/* ------------------------------------------------------------------ */

type UndertakingAttachment = {
  filename: string;
  content: Buffer;
  contentType: string;
};

async function fetchUndertakingAttachment(): Promise<UndertakingAttachment | null> {
  try {
    const pdfResponse = await fetch(UNDERTAKING_URL);

    if (!pdfResponse.ok) {
      throw new Error(
        `Request for ${UNDERTAKING_URL} failed with status ${pdfResponse.status}.`,
      );
    }

    const arrayBuffer = await pdfResponse.arrayBuffer();
    const content = Buffer.from(arrayBuffer);

    return {
      filename: UNDERTAKING_FILENAME,
      content,
      contentType: 'application/pdf',
    };
  } catch (error) {
    // Fetch the PDF from the public CDN rather than the filesystem: serverless
    // bundles do not reliably include files in `public/`, and the application
    // has already been stored, so never block the confirmation email.
    console.warn(
      `[enrollment-email] Could not fetch ${UNDERTAKING_URL}. Sending the confirmation without the Undertaking attachment.`,
      error,
    );
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Action                                                              */
/* ------------------------------------------------------------------ */

export async function sendEnrollmentEmail(
  data: EnrollmentEmailPayload,
): Promise<SendEnrollmentEmailResult> {
  /*
   * Honeypot first: a bot that filled the hidden field must not reach Zod,
   * Resend, or any downstream persistence. Return a normal-looking success so
   * the bot receives no signal that it was blocked.
   */
  if (isHoneypotTripped(data)) {
    console.warn(
      `[SECURITY BLOCK] Bot detected on Admissions form. Payload: ${toSafeLogString(data)}`,
    );
    return { success: true, reference: createAdmissionReference() };
  }

  const parsed = enrollmentEmailSchema.safeParse(data);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      error:
        parsed.error.issues[0]?.message ??
        'The enrollment details are incomplete. Please review the application and try again.',
      fieldErrors: flattened.fieldErrors,
    };
  }

  const enrollment = parsed.data;
  const { reference, recordId, collection } = enrollment;
  const parentEmail = resolvePrimaryParentEmail(enrollment);

  if (!parentEmail) {
    return {
      error:
        'A valid parent or guardian email address is required to send the enrollment confirmation.',
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[enrollment-email] RESEND_API_KEY is not configured.');
    return {
      error: 'The email service is not configured. Please contact info@academiaedu.org directly.',
    };
  }

  const studentName = [
    enrollment.student.firstName,
    enrollment.student.middleName,
    enrollment.student.familyName,
  ]
    .filter(Boolean)
    .join(' ');

  const adminReplyTo = resolveAdminReplyTo(enrollment, parentEmail);
  const primaryContactName = resolvePrimaryContactName(enrollment);
  const undertaking = await fetchUndertakingAttachment();
  const resend = new Resend(apiKey);

  try {
    const [parentResult, adminResult] = await Promise.all([
      resend.emails.send({
        from: FROM_ADDRESS,
        to: [parentEmail],
        replyTo: ADMIN_INBOX,
        subject: `Enrollment Application Received - ${enrollment.student.firstName} ${enrollment.student.familyName}`,
        html: buildParentHtml(enrollment, studentName, parentEmail, reference),
        text: buildParentText(enrollment, studentName, parentEmail, reference),
        ...(undertaking ? { attachments: [undertaking] } : {}),
      }),
      resend.emails.send({
        from: FROM_ADDRESS,
        to: [ADMIN_INBOX],
        replyTo: adminReplyTo,
        subject: `New Enrollment Application: ${enrollment.student.firstName} ${enrollment.student.familyName}`,
        html: buildAdminHtml(
          enrollment,
          studentName,
          parentEmail,
          adminReplyTo,
          primaryContactName,
          reference,
          collection,
        ),
        text: buildAdminText(
          enrollment,
          studentName,
          parentEmail,
          adminReplyTo,
          primaryContactName,
          reference,
          collection,
        ),
      }),
    ]);

    if (parentResult.error || adminResult.error) {
      console.error('[enrollment-email] Resend delivery error:', {
        reference,
        recordId,
        collection,
        parent: parentResult.error,
        admin: adminResult.error,
      });

      /*
       * The application is already stored, so treat the submission as
       * successful. Reporting an error would invite a duplicate application;
       * the client shows the delivery warning instead.
       */
      return {
        success: true,
        reference,
        recordId,
        warning:
          'Your application was saved, but the confirmation email could not be delivered. Keep your reference and contact info@academiaedu.org if you need confirmation.',
      };
    }

    return { success: true, reference, recordId };
  } catch (error) {
    console.error(
      '[enrollment-email] Unexpected error while sending enrollment emails:',
      { reference, recordId, error },
    );

    return {
      success: true,
      reference,
      recordId,
      warning:
        'Your application was saved, but the confirmation email could not be delivered. Keep your reference and contact info@academiaedu.org if you need confirmation.',
    };
  }
}
