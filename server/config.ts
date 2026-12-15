/**
 * Server configuration (owner: Felix; env var names agreed with Nina).
 * Read lazily so tests can change process.env. No secrets are needed to read Open Food Facts.
 */
export const APP_VERSION = "0.1.0";

/** Orchestrator decision (15 December 2026): project URL as contact, never a personal email. Override with OFF_USER_AGENT. */
export const DEFAULT_USER_AGENT = "GreenCart/0.1 (https://github.com/jillvandebeek/Final-Project)";

export interface ServerConfig {
  /** Sent as User-Agent on EVERY Open Food Facts call (doc 01). Format: AppName/Version (contact). */
  userAgent: string;
  offBaseUrl: string;
  /** cc and countries_tags context (doc 07 section 1). */
  country: "be";
  /** lc for translated text. */
  language: "en";
  /** "fixtures" serves docs/samples instead of calling Open Food Facts (offline demo, doc 09 role 8). */
  offMode: "live" | "fixtures";
}

export function getConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  return {
    userAgent: env.OFF_USER_AGENT?.trim() || DEFAULT_USER_AGENT,
    offBaseUrl: "https://world.openfoodfacts.org",
    country: "be",
    language: "en",
    offMode: env.OFF_MODE === "fixtures" ? "fixtures" : "live",
  };
}
