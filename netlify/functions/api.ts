/**
 * The only Netlify Function: every /api/* request lands here (ADR 002).
 * Keep this file thin; logic lives in server/. Owner: Felix (code), Nina (config).
 */
import type { Config } from "@netlify/functions";
import { handleApiRequest } from "../../server/router";

export default async (req: Request): Promise<Response> => handleApiRequest(req);

export const config: Config = {
  path: "/api/*",
  method: ["GET"],
};
