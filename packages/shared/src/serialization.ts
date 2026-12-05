import { PixelShiftDocumentSchema, type PixelShiftDocument } from './schema.js';

export type DeserializeResult =
  | { ok: true; document: PixelShiftDocument }
  | { ok: false; error: string };

export function serializeDocument(doc: PixelShiftDocument): string {
  const parsed = PixelShiftDocumentSchema.safeParse(doc);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const path = firstIssue?.path.join('.') || 'document';
    throw new Error(
      `Cannot serialize invalid document (${path}): ${firstIssue?.message ?? 'validation failed'}`
    );
  }
  return JSON.stringify(parsed.data, null, 2);
}

export function deserializeDocument(rawJson: string): DeserializeResult {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: 'Document JSON cannot be empty.' };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON syntax: ${err.message}` : 'Invalid JSON syntax.'
    };
  }

  const result = PixelShiftDocumentSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path.join('.') || 'root';
    return {
      ok: false,
      error: `Schema validation failed at "${path}": ${firstIssue?.message ?? 'invalid structure'}`
    };
  }

  return { ok: true, document: result.data };
}
