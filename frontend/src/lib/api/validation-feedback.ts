
/**
 * Translate recognised backend validation errors into safe,
 * user-friendly messages without exposing raw server details.
 */

function record(
  value: unknown,
): Record<string, unknown> | null {
  return typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function safeValidationReason(
  payload: unknown,
): string | null {
  const body = record(payload);
  const detail = body?.detail ?? payload;

  const entries = Array.isArray(detail)
    ? detail.slice(0, 20)
    : [detail];

  for (const entry of entries) {
    const item = record(entry);

    const messages = [
      typeof entry === "string" ? entry : null,
      item?.msg,
      item?.message,
      item?.reason,
      item?.code,
      item?.type,
    ];

    for (const message of messages) {
      if (typeof message !== "string") continue;

      const text = message
        .slice(0, 1000)
        .toLowerCase()
        .replace(/[_-]/g, " ")
        .trim();

      // Blank or uniform-intensity images.
      if (
        /insufficient (?:image )?(?:intensity|pixel) variation|low (?:intensity|pixel) variation|(?:constant|uniform|blank|flat) (?:image|pixel)|zero variance|no (?:intensity|pixel) variation/.test(
          text,
        )
      ) {
        return (
          "The uploaded image appears blank or contains " +
          "insufficient intensity variation. " +
          "Upload a valid medical image and try again."
        );
      }

      // Exact PNG preprocessing error returned by FastAPI.
      if (
        /unable to decode or normali[sz]e png/.test(text)
      ) {
        return (
          "The uploaded PNG could not be processed. " +
          "The image may be blank, contain insufficient " +
          "intensity variation, or be corrupted. " +
          "Please select a valid medical image."
        );
      }

      // Other PNG normalisation failures.
      if (
        /png/.test(text) &&
        /normali[sz]/.test(text)
      ) {
        return (
          "The uploaded PNG could not be normalised. " +
          "Please select a valid medical image with " +
          "sufficient intensity variation."
        );
      }

      // Corrupted or unreadable PNG files.
      if (
        /png/.test(text) &&
        /corrupt|decod|invalid|unreadable|cannot identify|failed to (?:read|open)/.test(
          text,
        )
      ) {
        return (
          "The uploaded PNG is corrupted or cannot " +
          "be decoded. Please select another image."
        );
      }

      // General image decoding failures.
      if (
        /cannot identify image file|unidentifiedimageerror|image decoding failed|failed to decode (?:the )?image/.test(
          text,
        )
      ) {
        return (
          "The uploaded image cannot be decoded. " +
          "Please select a valid image file."
        );
      }

      // Unsupported file formats.
      if (
        /unsupported (?:file|image|input) format|unsupported (?:file )?extension/.test(
          text,
        )
      ) {
        return (
          "The uploaded file format is not supported. " +
          "Check the selected modality and file type."
        );
      }

      // Insufficient volumetric slices.
      if (
        /insufficient (?:dicom )?slices|too few slices/.test(
          text,
        )
      ) {
        return (
          "The examination contains insufficient slices. " +
          "Please select a complete supported series."
        );
      }
    }
  }

  // Unknown errors use the existing safe generic fallback.
  return null;
}
