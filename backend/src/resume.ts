const MAX_PDF_BYTES = 3 * 1024 * 1024
const PREFIX = 'data:application/pdf;base64,'
// Base64 PDF plus the JSON envelope, answers and contact fields.
export const APPLICATION_BODY_BYTES = 4 * Math.ceil(MAX_PDF_BYTES / 3) + 64 * 1024

/** Validate the file content on upload and when serving previously stored applications. */
export function resumePdf(data: unknown): Uint8Array<ArrayBuffer> | null {
  if (typeof data !== 'string' || !data.startsWith(PREFIX)) return null
  const encoded = data.slice(PREFIX.length)
  if (encoded.length > 4 * Math.ceil(MAX_PDF_BYTES / 3)) return null
  try {
    const binary = atob(encoded)
    if (!binary.startsWith('%PDF-') || binary.length > MAX_PDF_BYTES) return null
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}
