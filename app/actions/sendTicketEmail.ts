'use server';

import { Resend } from 'resend';
import { z } from 'zod';

import { saveInquiryToPocketBase } from '@/app/lib/inquiries/pocketbase';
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
 *    enforce a per-IP sliding window at the top of `sendTicketEmail` (after
 *    the honeypot check) using Next.js `headers()`:
 *
 *      import { headers } from 'next/headers';
 *      import { Ratelimit } from '@upstash/ratelimit';
 *      import { Redis } from '@upstash/redis';
 *
 *      const ratelimit =
 *        process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
 *          ? new Ratelimit({
 *              redis: Redis.fromEnv(),
 *              limiter: Ratelimit.slidingWindow(5, '10 m'),
 *              prefix: 'ais:contact',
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
 *              'Too many inquiries were sent from your connection. Please wait a few minutes or email info@academiaedu.org.',
 *          };
 *        }
 *      }
 *
 * 2. Cloudflare Turnstile Token Verification:
 *    When TURNSTILE_SECRET_KEY is configured, accept `turnstile_token` in the
 *    payload and verify it before sending emails or saving to PocketBase:
 *
 *      if (process.env.TURNSTILE_SECRET_KEY) {
 *        const verifyRes = await fetch(
 *          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
 *          {
 *            method: 'POST',
 *            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
 *            body: new URLSearchParams({
 *              secret: process.env.TURNSTILE_SECRET_KEY,
 *              response: input.turnstile_token ?? '',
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

/** Strict bounds for every user-controlled string. */
const LIMITS = {
  parentNameMin: 2,
  parentName: 120,
  email: 254,
  mobileMin: 7,
  mobile: 30,
  department: 100,
  gradeLevel: 100,
  messageMin: 10,
  message: 5000,
  honeypot: 200,
} as const;

const ALLOWED_DEPARTMENTS = [
  'Admissions Desk (KG to Grade 6)',
  'General Campus Inquiry',
] as const;

const ALLOWED_GRADE_LEVELS = [
  '',
  'Early Years (KG1 - Age 3 to 4)',
  'Kindergarten (KG2 - Age 4 to 5)',
  'Lower Primary (Grades 1 – 3)',
  'Upper Primary (Grades 4 – 6)',
] as const;

/** Permissive phone shape: digits, spaces, +, -, and parentheses. */
const MOBILE_PATTERN = /^\+?[0-9][0-9\s()-]*$/;

/** Single-line fields must not allow header/HTML injection via line breaks. */
const hasNoLineBreaks = (value: string) => !/[\r\n]/.test(value);

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

const inquirySchema = z.object({
  // Hidden anti-bot fields. Real users submit empty strings.
  bot_check: z
    .string()
    .max(LIMITS.honeypot, { error: 'Invalid submission.' })
    .optional(),
  website: z
    .string()
    .max(LIMITS.honeypot, { error: 'Invalid submission.' })
    .optional(),
  parent_name: z
    .string()
    .trim()
    .min(LIMITS.parentNameMin, {
      error: 'Please enter your full name (at least 2 characters).',
    })
    .max(LIMITS.parentName, { error: 'Your name is too long.' })
    .refine(hasNoLineBreaks, { error: 'Your name cannot contain line breaks.' }),
  email: z
    .string()
    .trim()
    .max(LIMITS.email, { error: 'The email address is too long.' })
    .pipe(z.email({ error: 'Enter a valid email address.' })),
  mobile: z
    .string()
    .trim()
    .min(LIMITS.mobileMin, { error: 'A valid mobile number is required.' })
    .max(LIMITS.mobile, { error: 'The mobile number is too long.' })
    .regex(MOBILE_PATTERN, { error: 'Enter a valid mobile number.' }),
  department: z.enum(ALLOWED_DEPARTMENTS, {
    error: 'Please choose a valid inquiring department.',
  }),
  grade_level: z
    .string()
    .trim()
    .max(LIMITS.gradeLevel, { error: 'The grade level is too long.' })
    .refine(hasNoLineBreaks, {
      error: 'The grade level cannot contain line breaks.',
    })
    .refine(
      (value) =>
        (ALLOWED_GRADE_LEVELS as readonly string[]).includes(value),
      { error: 'Please choose a valid expected grade level.' },
    )
    .optional(),
  message: z
    .string()
    .trim()
    .min(LIMITS.messageMin, {
      error: 'Please provide at least 10 characters in your inquiry message.',
    })
    .max(LIMITS.message, {
      error: 'The message is too long (5,000 characters max).',
    }),
  /*
   * Mandatory data-processing consent. The browser checkbox is `required`,
   * but this re-checks it on the server so a direct action call cannot create
   * an inquiry without consent.
   */
  data_consent: z.literal(true, {
    error:
      'You must consent to the processing of your personal data before submitting this inquiry.',
  }),
});

export type TicketEmailInput = z.infer<typeof inquirySchema>;

export type SendTicketEmailResult =
  | { success: true }
  | { error: string; fieldErrors?: Record<string, string[] | undefined> };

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

function nl2br(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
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
          <td class="stack-cell stack-label" width="150" valign="top" style="width:150px;padding:14px 16px;background-color:#f8faf9;${border}font-size:11px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:#6b7280;font-weight:700;">${escapeHtml(row.label)}</td>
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

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

function buildParentHtml(ticket: TicketEmailInput): string {
  const gradeLevel = ticket.grade_level?.trim();

  const body = `
    <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#1f2937;">Dear <strong>${escapeHtml(ticket.parent_name)}</strong>,</p>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">
      Thank you for contacting <strong>Academia International School</strong>. We confirm that your inquiry has been received and forwarded to our ${escapeHtml(ticket.department)} team.
    </p>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.75;color:#374151;">
      We will review your message and reply to
      <a href="mailto:${escapeHtml(ticket.email)}" style="color:${BRAND_COLOR};text-decoration:underline;">${escapeHtml(ticket.email)}</a>,
      usually within one business day.
    </p>

    <p style="margin:0 0 10px;font-size:11px;line-height:1.5;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND_COLOR};font-weight:700;">Your Original Message</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4faf6;border-left:4px solid ${BRAND_COLOR};border-radius:0 10px 10px 0;">
      <tr>
        <td style="padding:20px 22px;">
          <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#6b7280;"><strong style="color:#374151;">Department:</strong> ${escapeHtml(ticket.department)}</p>
          ${gradeLevel ? `<p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#6b7280;"><strong style="color:#374151;">Grade level:</strong> ${escapeHtml(gradeLevel)}</p>` : ''}
          <p style="margin:0;font-size:15px;line-height:1.75;color:#374151;">${nl2br(ticket.message)}</p>
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 0;font-size:14px;line-height:1.7;color:#6b7280;">
      If you need to add any information, simply reply to this email.
    </p>

    <p style="margin:26px 0 0;font-size:15px;line-height:1.7;color:#374151;">
      Warm regards,<br />
      <strong>Academia International School</strong><br />
      <span style="color:#6b7280;">Admissions &amp; Administration</span>
    </p>
  `;

  return renderEmailLayout({
    preview: `We have received your inquiry for ${ticket.department}.`,
    eyebrow: 'Inquiry Received',
    title: 'Thank You for Contacting AIS',
    subtitle: ticket.department,
    footerNote: 'This is an automated confirmation. Please do not send passwords or sensitive documents by email.',
    body,
  });
}

function buildParentText(ticket: TicketEmailInput): string {
  const gradeLevel = ticket.grade_level?.trim();

  return [
    'ACADEMIA INTERNATIONAL SCHOOL',
    'Inquiry Received',
    '',
    `Dear ${ticket.parent_name},`,
    '',
    `Thank you for contacting Academia International School. We confirm that your inquiry has been received and forwarded to our ${ticket.department} team.`,    '',
    'We will review your message and reply to your email address, usually within one business day.',
    '',
    'YOUR ORIGINAL MESSAGE',
    `Department: ${ticket.department}`,
    ...(gradeLevel ? [`Grade level: ${gradeLevel}`] : []),
    '',
    ticket.message,
    '',
    'If you need to add any information, simply reply to this email.',
    '',
    'Warm regards,',
    'Academia International School',
    'Admissions & Administration',
    '',
    `Al Mamoura, Doha, Qatar | ${ADMIN_INBOX}`,
  ].join('\n');
}

function buildAdminHtml(ticket: TicketEmailInput): string {
  const gradeLevel = ticket.grade_level?.trim() || 'Not specified';
  const replyHref = `mailto:${ticket.email}?subject=${encodeURIComponent(`Re: Your inquiry — ${ticket.department}`)}`;

  const body = `
    <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#1f2937;">Dear Team,</p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.75;color:#374151;">
      A new inquiry has been submitted through the school website. The parent&rsquo;s details are below.
    </p>

    ${renderDetailRows([
      { label: 'Parent Name', value: ticket.parent_name },
      {
        label: 'Email',
        value: `<a href="mailto:${escapeHtml(ticket.email)}" style="color:${BRAND_COLOR};text-decoration:underline;">${escapeHtml(ticket.email)}</a>`,
        isHtml: true,
      },
      { label: 'Mobile', value: ticket.mobile },
      { label: 'Department', value: ticket.department },
      { label: 'Grade Level', value: gradeLevel },
      { label: 'Message', value: nl2br(ticket.message), isHtml: true },
    ])}

    <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#9ca3af;">
      Received ${escapeHtml(new Date().toLocaleString('en-QA', { dateStyle: 'medium', timeStyle: 'short' }))}.
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0;">
      <tr>
        <td style="border-radius:8px;background-color:${BRAND_COLOR};">
          <a href="${escapeHtml(replyHref)}" style="display:inline-block;padding:13px 24px;font-size:14px;line-height:1.2;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">Reply to ${escapeHtml(ticket.parent_name)}</a>
        </td>
      </tr>
    </table>

    <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#6b7280;">
      Replying to this email will also go directly to the parent because the Reply-To header has been set to their address.
    </p>
  `;

  return renderEmailLayout({
    preview: `New inquiry from ${ticket.parent_name} (${ticket.department}).`,
    eyebrow: 'Internal Notification',
    title: 'New Website Inquiry',
    subtitle: ticket.department,
    footerNote: 'Internal notification generated by the Academia International School website.',
    body,
  });
}

function buildAdminText(ticket: TicketEmailInput): string {
  const gradeLevel = ticket.grade_level?.trim() || 'Not specified';

  return [
    'ACADEMIA INTERNATIONAL SCHOOL',
    'New Website Inquiry',
    '',
    `Parent Name: ${ticket.parent_name}`,
    `Email: ${ticket.email}`,
    `Mobile: ${ticket.mobile}`,
    `Department: ${ticket.department}`,
    `Grade Level: ${gradeLevel}`,
    '',
    'Message:',
    ticket.message,
    '',
    'Reply directly to this email to respond to the parent.',
    '',
    `Al Mamoura, Doha, Qatar | ${ADMIN_INBOX}`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Action                                                              */
/* ------------------------------------------------------------------ */

export async function sendTicketEmail(
  input: TicketEmailInput,
): Promise<SendTicketEmailResult> {
  /*
   * Honeypot first: a bot that filled the hidden field must not reach Zod,
   * Resend, or PocketBase. We return a normal-looking success response so the
   * bot gets no signal that it was blocked.
   */
  if (isHoneypotTripped(input)) {
    console.warn(
      `[SECURITY BLOCK] Bot detected on Contact form. Payload: ${toSafeLogString(input)}`,
    );
    return { success: true };
  }

  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      error:
        parsed.error.issues[0]?.message ??
        'Please check the inquiry details and try again.',
      fieldErrors: flattened.fieldErrors,
    };
  }

  const ticket = parsed.data;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error('[ticket-email] RESEND_API_KEY is not configured.');
    return {
      error: 'The email service is not configured. Please contact info@academiaedu.org directly.',
    };
  }

  const resend = new Resend(apiKey);

  try {
    const [parentResult, adminResult] = await Promise.all([
      resend.emails.send({
        from: FROM_ADDRESS,
        to: [ticket.email],
        replyTo: ADMIN_INBOX,
        subject: `Inquiry Received — ${ticket.department}`,
        html: buildParentHtml(ticket),
        text: buildParentText(ticket),
      }),
      resend.emails.send({
        from: FROM_ADDRESS,
        to: [ADMIN_INBOX],
        replyTo: ticket.email,
        subject: `New Inquiry — ${ticket.department}`,
        html: buildAdminHtml(ticket),
        text: buildAdminText(ticket),
      }),
    ]);

    if (parentResult.error || adminResult.error) {
      console.error('[ticket-email] Resend delivery error:', {
        parent: parentResult.error,
        admin: adminResult.error,
      });
      return {
        error:
          'Your request was received, but the email notification could not be delivered. Please contact info@academiaedu.org if you do not receive a confirmation.',
      };
    }

    /*
     * The email has been accepted by Resend. Persist the sanitized ticket for
     * the admin dashboard. A PocketBase outage must not tell the parent their
     * message failed after the email already went out.
     */
    const savedInquiry = await saveInquiryToPocketBase({
      parent_name: ticket.parent_name,
      email: ticket.email,
      mobile: ticket.mobile,
      department: ticket.department,
      grade_level: ticket.grade_level ?? '',
      message: ticket.message,
      data_consent: ticket.data_consent,
      status: 'Open',
    });

    if (!savedInquiry.ok) {
      console.error(
        '[ticket-email] Could not persist inquiry in PocketBase:',
        savedInquiry.message,
      );
    }

    return { success: true };
  } catch (error) {
    console.error('[ticket-email] Unexpected error while sending inquiry emails:', error);
    return {
      error: 'We could not send your message right now. Please try again in a moment.',
    };
  }
}
