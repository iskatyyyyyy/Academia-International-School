/**
 * Shared file validation and client-side image optimization for Admissions.
 *
 * Keeps client pre-checks (`FileField`), PocketBase direct-upload checks
 * (`uploadAdmission`), and server action document-metadata validation
 * (`sendEnrollmentEmail`) aligned on one set of MIME, extension, and size rules.
 */

export const MAX_ADMISSION_FILE_SIZE_MB = 10;
export const MAX_ADMISSION_FILE_SIZE_BYTES =
  MAX_ADMISSION_FILE_SIZE_MB * 1024 * 1024;

export const IMAGE_DOWNSCALE_THRESHOLD_BYTES = 2 * 1024 * 1024;
export const IMAGE_DOWNSCALE_MAX_DIMENSION = 2048;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  "application/pdf",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  ...ALLOWED_IMAGE_EXTENSIONS,
  ".pdf",
] as const;

export const DOCUMENT_ACCEPT_ATTR = ".pdf,.jpg,.jpeg,.png,.webp";
export const PHOTO_ACCEPT_ATTR = ".jpg,.jpeg,.png,.webp";

export type UploadedDocumentMetadata = {
  field: string;
  name: string;
  size: number;
  type: string;
};

export type FileValidationResult =
  | { ok: true }
  | { ok: false; message: string };

function getLowerExtension(name: string): string {
  const trimmed = name.trim().toLowerCase();
  const dotIndex = trimmed.lastIndexOf(".");
  return dotIndex >= 0 ? trimmed.slice(dotIndex) : "";
}

function isSvgFile(name: string, mimeType: string): boolean {
  const ext = getLowerExtension(name);
  const type = mimeType.trim().toLowerCase();
  return (
    ext === ".svg" ||
    ext === ".svgz" ||
    type === "image/svg+xml" ||
    type.includes("svg")
  );
}

/**
 * Validates file metadata (name, MIME type, byte size). Safe to call on both
 * client and server (does not rely on the browser `File` global).
 */
export function validateAdmissionFileMetadata(
  meta: { name: string; size: number; type: string },
  options: { imageOnly?: boolean; maxSizeBytes?: number } = {},
): FileValidationResult {
  const {
    imageOnly = false,
    maxSizeBytes = MAX_ADMISSION_FILE_SIZE_BYTES,
  } = options;

  const allowedMimes: readonly string[] = imageOnly
    ? ALLOWED_IMAGE_MIME_TYPES
    : ALLOWED_DOCUMENT_MIME_TYPES;
  const allowedExts: readonly string[] = imageOnly
    ? ALLOWED_IMAGE_EXTENSIONS
    : ALLOWED_DOCUMENT_EXTENSIONS;

  const allowedLabel = imageOnly
    ? "JPG, PNG, or WebP"
    : "PDF, JPG, PNG, or WebP";

  if (isSvgFile(meta.name, meta.type)) {
    return {
      ok: false,
      message: `SVG files are not permitted. Please upload a ${allowedLabel} file.`,
    };
  }

  const normalizedType = meta.type.trim().toLowerCase();
  const ext = getLowerExtension(meta.name);

  if (normalizedType) {
    if (!allowedMimes.includes(normalizedType)) {
      return {
        ok: false,
        message: `Unsupported file type. Please choose a ${allowedLabel} file.`,
      };
    }
    if (ext && !allowedExts.includes(ext)) {
      return {
        ok: false,
        message: `Unsupported file extension. Please choose a ${allowedLabel} file.`,
      };
    }
  } else if (!ext || !allowedExts.includes(ext)) {
    return {
      ok: false,
      message: `Unsupported file type. Please choose a ${allowedLabel} file.`,
    };
  }

  if (!Number.isFinite(meta.size) || meta.size <= 0) {
    return {
      ok: false,
      message: "The selected file is empty. Please choose a valid document.",
    };
  }

  if (meta.size > maxSizeBytes) {
    const maxMB = Math.round((maxSizeBytes / (1024 * 1024)) * 10) / 10;
    return {
      ok: false,
      message: `The file must be smaller than ${maxMB} MB.`,
    };
  }

  return { ok: true };
}

export function validateAdmissionFile(
  file: File,
  options?: { imageOnly?: boolean; maxSizeBytes?: number },
): FileValidationResult {
  return validateAdmissionFileMetadata(
    {
      name: file.name,
      size: file.size,
      type: file.type,
    },
    options,
  );
}

/**
 * Downscales oversized JPEG/PNG camera shots (> 2 MB) on the client using the
 * native browser Canvas API before uploading to PocketBase. Falls back to the
 * original file if decoding fails or compression does not reduce size.
 */
export async function maybeDownscaleCameraImage(file: File): Promise<{
  file: File;
  downscaled: boolean;
  originalSize: number;
}> {
  const originalSize = file.size;
  const type = file.type.trim().toLowerCase();

  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    originalSize <= IMAGE_DOWNSCALE_THRESHOLD_BYTES ||
    (type !== "image/jpeg" && type !== "image/png")
  ) {
    return { file, downscaled: false, originalSize };
  }

  let objectUrl: string | null = null;

  try {
    let width = 0;
    let height = 0;
    let drawSource: CanvasImageSource;
    let closeBitmap: (() => void) | null = null;

    if (typeof createImageBitmap === "function") {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      closeBitmap = () => bitmap.close();
    } else {
      objectUrl = URL.createObjectURL(file);
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Could not decode image"));
        img.src = objectUrl!;
      });
      width = image.naturalWidth;
      height = image.naturalHeight;
      drawSource = image;
    }

    if (width <= 0 || height <= 0) {
      closeBitmap?.();
      return { file, downscaled: false, originalSize };
    }

    const scale = Math.min(
      1,
      IMAGE_DOWNSCALE_MAX_DIMENSION / Math.max(width, height),
    );
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      closeBitmap?.();
      return { file, downscaled: false, originalSize };
    }

    // Fill with white before JPEG encoding so transparent PNGs do not turn black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);
    closeBitmap?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );

    if (!blob || blob.size <= 0 || blob.size >= originalSize) {
      return { file, downscaled: false, originalSize };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "document";
    const optimizedFile = new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });

    return {
      file: optimizedFile,
      downscaled: true,
      originalSize,
    };
  } catch {
    return { file, downscaled: false, originalSize };
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
