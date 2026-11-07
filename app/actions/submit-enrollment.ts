'use server';

import {
  enrollmentFormSchema,
  type EnrollmentFormValues,
} from '@/app/lib/admissions/enrollment-schema';
import {
  POCKETBASE_COLLECTION_NAME,
  saveEnrollmentToPocketBase,
} from '@/app/lib/admissions/pocketbase';
import { sendAdmissionConfirmationEmail } from '@/app/lib/admissions/resend';

export type SubmitEnrollmentResult =
  | { ok: true; reference: string }
  | { ok: false; errors: Record<string, string[]> };

const UPLOAD_KEYS = [
  'studentPhoto',
  'passportOrQid',
  'parentsQidPassport',
  'birthCertificate',
  'immunization',
  'reports',
  'undertaking',
  'diagnosticReports',
] as const;

function getUploadedFile(
  formData: FormData,
  key: string,
): File | null {
  const value = formData.get(key);
  if (value instanceof File && value.size > 0) {
    return value;
  }
  return null;
}

async function toBase64(file: File): Promise<{ content: string; contentType: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());
  return {
    content: buffer.toString('base64'),
    contentType: file.type || 'application/octet-stream',
  };
}

function flattenZodIssues(
  error: unknown,
): Record<string, string[]> {
  const issues = (error as { issues?: Array<{ path: (string | number)[]; message?: string }> })
    ?.issues ?? [];
  const flattened: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.join('.');
    flattened[key] = [...(flattened[key] ?? []), issue.message ?? 'Invalid value'];
  }
  return flattened;
}

export async function submitEnrollment(
  formData: FormData,
): Promise<SubmitEnrollmentResult> {
  const dataPart = formData.get('data');
  if (!(dataPart instanceof Blob)) {
    return {
      ok: false,
      errors: { _root: ['Admission payload is missing. Please restart the form submission.'] },
    };
  }

  let enrollment: unknown;
  try {
    enrollment = JSON.parse(await dataPart.text());
  } catch {
    return {
      ok: false,
      errors: { _root: ['Admission payload could not be read. Please restart the form submission.'] },
    };
  }

  const parsed = enrollmentFormSchema.safeParse(enrollment);
  if (!parsed.success) {
    return { ok: false, errors: flattenZodIssues(parsed.error) };
  }

  const enrollmentData: EnrollmentFormValues = parsed.data;

  const undertakingFile = getUploadedFile(formData, 'undertaking');
  const uploadedFiles: Record<string, File> = {};
  for (const key of UPLOAD_KEYS) {
    const file = getUploadedFile(formData, key);
    if (file) {
      uploadedFiles[key] = file;
    }
  }

  const pocketBase = await saveEnrollmentToPocketBase(enrollmentData);

  if (!pocketBase.ok) {
    return { ok: false, errors: { _server: [pocketBase.message] } };
  }

  const undertaking = undertakingFile
    ? {
        filename: undertakingFile.name,
        ...(await toBase64(undertakingFile)),
      }
    : null;

  const undertakingUrl =
    undertakingFile || process.env.UNDERTAKING_URL
      ? `${process.env.POCKBASE_URL ?? 'http://localhost:8090'}/api/files/${POCKETBASE_COLLECTION_NAME}/${pocketBase.recordId}/${encodeURIComponent(
          undertakingFile?.name ?? 'undertaking',
        )}`
      : (process.env.UNDERTAKING_URL ?? '');

  const email = await sendAdmissionConfirmationEmail({
    to: String(enrollmentData.student.email ?? ''),
    studentName: String(enrollmentData.student.firstName ?? ''),
    familyName: String(enrollmentData.student.familyName ?? ''),
    reference: `AIS-${pocketBase.recordId}`,
    undertaking,
    undertakingUrl,
  });

  if (!email.ok) {
    // The enrollment is saved; surface the email failure without failing the request.
    console.warn('[admissions] Resend confirmation email failed:', email.message);
  }

  return { ok: true, reference: `AIS-${pocketBase.recordId}` };
}
