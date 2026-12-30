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

const html = fs
  .readFileSync(distHtml, "utf8")
  .replaceAll('src="./assets/', 'src="./static/assets/')
  .replaceAll('href="./assets/', 'href="./static/assets/');
fs.writeFileSync(rootHtml, html, "utf8");
fs.rmSync(rootAssets, { recursive: true, force: true });
fs.cpSync(distAssets, rootAssets, { recursive: true });

console.log("Synced compiled static bundle: dist/app.html -> index.html (./static/assets/) & dist/assets -> assets/");
