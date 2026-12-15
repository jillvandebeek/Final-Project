/**
 * Local development without a Netlify account (owner: Nina, netlify-expert).
 *
 * Under `npm run dev`, Vite forwards every /api/* request to server/router.ts, the same code the
 * Netlify Function (netlify/functions/api.ts) runs in production. The module is loaded through
 * Vite's SSR loader, so edits in server/ and shared/ apply on the next request.
 * Only active for `vite` (serve), never in the production build.
 */
import type { IncomingMessage } from "node:http";
import { loadEnv, type Plugin } from "vite";

type RouterModule = typeof import("../server/router");

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  return headers;
}

export function apiDevPlugin(): Plugin {
  return {
    name: "greencart-api-dev",
    apply: "serve",
    configureServer(server) {
      // Make OFF_* values from .env visible to server/config.ts (shell variables win).
      const env = loadEnv(server.config.mode, server.config.root, "OFF_");
      for (const [key, value] of Object.entries(env)) process.env[key] ??= value;
      // Under `netlify dev` the CLI serves /api/* with the real function. Stay out of the way so a
      // routing mistake in netlify.toml shows up there instead of being hidden by this plugin.
      if (process.env.NETLIFY_DEV === "true") return;
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        try {
          const mod = (await server.ssrLoadModule("/server/router.ts")) as RouterModule;
          const request = new Request(new URL(req.url, "http://localhost"), {
            method: req.method ?? "GET",
            headers: toHeaders(req),
          });
          const response = await mod.handleApiRequest(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}
