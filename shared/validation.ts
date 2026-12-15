/**
 * Input validation shared by the frontend (instant feedback) and the server (the real gate).
 * Owner: Ada. Rules from docs/02 "Barcode handling" and docs/07 section 3.1 and 3.2.
 */
import { SEARCH_QUERY_MAX, SEARCH_QUERY_MIN } from "./contracts";

/** 8 to 14 digits (doc 07 section 3.1). Open Food Facts normalises padding itself; we never pad. */
export const BARCODE_PATTERN = /^\d{8,14}$/;

/** Strip spaces only (doc 02 says apps should not normalise barcodes further). */
export function cleanBarcode(input: string): string {
  return input.replace(/\s+/g, "");
}

export function isValidBarcode(code: string): boolean {
  return BARCODE_PATTERN.test(code);
}

/**
 * Trim, collapse inner whitespace and check length.
 * Returns the normalised query, or null when it is too short or too long.
 * The server lowercases it for the cache key only.
 */
export function normaliseQuery(input: string): string | null {
  const q = input.trim().replace(/\s+/g, " ");
  if (q.length < SEARCH_QUERY_MIN || q.length > SEARCH_QUERY_MAX) return null;
  return q;
}
