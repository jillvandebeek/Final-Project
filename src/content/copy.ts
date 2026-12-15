/**
 * All user facing text comes from the copy file (owner of wording: Wren, ux-writer).
 * Import `copy` and read keys; never hard code strings in components.
 */
import en from "./copy.en.json";

export const copy = en;
export type Copy = typeof en;
