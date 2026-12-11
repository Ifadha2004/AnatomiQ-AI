
import type { Modality } from "@/lib/schemas/system";

// Upload restrictions aligned with backend/app/config.py.
export const MAX_TOTAL_BYTES = 512 * 1024 * 1024;
export const MAX_FILE_BYTES = 256 * 1024 * 1024;
export const MAX_FILES = 2048;

export function fileKind(file: File) {
  const name = file.name.toLowerCase();

  if (name.endsWith(".png")) return "png";
  if (name.endsWith(".mha")) return "mha";

  if (
    name.endsWith(".dcm") ||
    name.endsWith(".dicom") ||
    !name.includes(".")
  ) {
    return "dicom";
  }

  return "unknown";
}

export function fileKey(file: File) {
  return JSON.stringify([
    file.name,
    file.size,
    file.lastModified,
  ]);
}

export function formatBytes(bytes: number) {
  return bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 ** 2
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export function validateFiles(
  modality: Modality,
  files: File[],
) {
  const errors: string[] = [];
  const kinds = files.map(fileKind);

  const allowed =
    modality === "xray"
      ? ["png", "dicom"]
      : modality === "ct"
        ? ["dicom"]
        : ["dicom", "mha"];

  if (!files.length) {
    errors.push("Select at least one medical image.");
  }

  if (files.some((file) => file.size === 0)) {
    errors.push("Empty files cannot be submitted.");
  }

  if (kinds.some((kind) => !allowed.includes(kind))) {
    errors.push(
      "One or more files have an unsupported extension for this modality.",
    );
  }

  if (modality === "xray" && files.length > 1) {
    errors.push("Select a single X-ray image.");
  }

  if (kinds.includes("mha") && files.length !== 1) {
    errors.push(
      "Select one MHA volume without other files.",
    );
  }

  if (new Set(kinds).size > 1) {
    errors.push(
      "Do not mix file formats in one examination.",
    );
  }

  if (files.length > MAX_FILES) {
    errors.push(
      `Select no more than ${MAX_FILES.toLocaleString()} files.`,
    );
  }

  // Enforce the backend's individual file-size restriction.
  if (files.some((file) => file.size > MAX_FILE_BYTES)) {
    errors.push(
      "One or more files exceed the 256 MiB individual file limit.",
    );
  }

  const totalBytes = files.reduce(
    (sum, file) => sum + file.size,
    0,
  );

  if (totalBytes > MAX_TOTAL_BYTES) {
    errors.push(
      "The selected files exceed the 512 MiB total upload limit.",
    );
  }

  return errors;
}
