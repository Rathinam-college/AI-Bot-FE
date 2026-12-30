import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const distHtml = path.join(distDir, "app.html");
const distAssets = path.join(distDir, "assets");
const rootHtml = path.join(root, "index.html");
const rootAssets = path.join(root, "assets");

if (!fs.existsSync(distHtml)) {
  throw new Error(`Missing build output: ${distHtml}`);
}

fs.copyFileSync(distHtml, rootHtml);
fs.rmSync(rootAssets, { recursive: true, force: true });
fs.cpSync(distAssets, rootAssets, { recursive: true });

console.log("Synced compiled static bundle: dist/app.html -> index.html & dist/assets -> assets/");
