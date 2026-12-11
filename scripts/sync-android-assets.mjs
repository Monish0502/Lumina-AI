import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildStandaloneHtml } from "../lib/standalone.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const assetsDir = path.join(rootDir, "android", "app", "src", "main", "assets");
fs.mkdirSync(assetsDir, { recursive: true });

const html = buildStandaloneHtml(rootDir);
const targetFile = path.join(assetsDir, "index.html");
fs.writeFileSync(targetFile, html, "utf8");

// Also keep root index.html synced for GitHub Pages hosting
const rootIndexFile = path.join(rootDir, "index.html");
fs.writeFileSync(rootIndexFile, html, "utf8");

console.log(`Synced standalone Lumina AI bundle to ${targetFile} and ${rootIndexFile} (${Buffer.byteLength(html, "utf8")} bytes)`);
