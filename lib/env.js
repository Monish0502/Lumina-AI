import fs from "node:fs";
import path from "node:path";

/**
 * Lightweight zero-dependency .env file loader.
 * Reads KEY=VALUE lines without overwriting already-set process.env variables.
 */
export function loadDotEnv(envPath = path.join(process.cwd(), ".env")) {
  const loaded = {};
  try {
    if (!fs.existsSync(envPath)) return loaded;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      loaded[key] = val;
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore unreadable .env
  }
  return loaded;
}
