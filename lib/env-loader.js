const fs = require("fs");
const path = require("path");

/**
 * Parses raw .env content into key-value pairs.
 * Correctly strips whitespace, comments (#), and surrounding quotes.
 */
function parseEnvContent(content) {
  const result = {};
  if (!content || typeof content !== "string") return result;

  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIdx = line.indexOf("=");
    if (eqIdx > 0) {
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();

      // Strip surrounding single or double quotes
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }

      result[key] = val;
    }
  }
  return result;
}

/**
 * Discovers and loads environment variables from .env.
 * Supports:
 * - Production packaged Electron (inside app.asar)
 * - Development (project root)
 * - Standalone server process
 * - Forked child processes
 */
function loadEnv() {
  // On Vercel, environment variables are injected by the platform; skip local .env probing
  const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  let loadedFrom = null;

  if (!isVercel) {
    const candidatePaths = [];

    // 1. Relative paths from __dirname (works in dev, server.js, and inside app.asar)
    if (typeof __dirname !== "undefined") {
      candidatePaths.push(path.join(/*turbopackIgnore: true*/ __dirname, "..", ".env"));
      candidatePaths.push(path.join(/*turbopackIgnore: true*/ __dirname, ".env"));
    }

    // 2. Packaged Electron resourcesPath -> app.asar/.env & resourcesPath/.env
    if (process.resourcesPath) {
      candidatePaths.push(path.join(/*turbopackIgnore: true*/ process.resourcesPath, "app.asar", ".env"));
      candidatePaths.push(path.join(/*turbopackIgnore: true*/ process.resourcesPath, ".env"));
    }

    // 3. APP_ROOT environment variable if set (passed by main.js to server.js)
    if (process.env.APP_ROOT) {
      candidatePaths.push(path.join(/*turbopackIgnore: true*/ process.env.APP_ROOT, ".env"));
    }

    // 4. Current working directory
    candidatePaths.push(path.join(/*turbopackIgnore: true*/ process.cwd(), ".env"));

    for (const envPath of candidatePaths) {
      try {
        if (fs.existsSync(/*turbopackIgnore: true*/ envPath)) {
          const content = fs.readFileSync(/*turbopackIgnore: true*/ envPath, "utf8");
          const parsed = parseEnvContent(content);
          for (const [key, val] of Object.entries(parsed)) {
            if (!process.env[key] || process.env[key].trim() === "") {
              process.env[key] = val;
            }
          }

          loadedFrom = envPath;
          break;
        }
      } catch (_) {}
    }
  }

  // Sanitize PostgreSQL connection strings for Neon / local drivers if needed
  if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = process.env.DATABASE_URL
      .replace(/&channel_binding=require/g, "")
      .replace(/\?channel_binding=require&/g, "?")
      .replace(/\?channel_binding=require$/g, "")
      .trim();
  }

  return { loadedFrom, env: process.env };
}

module.exports = {
  loadEnv,
  parseEnvContent,
};
