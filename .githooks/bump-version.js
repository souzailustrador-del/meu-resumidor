const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const WATCHED_FILES = new Set([
  "index.html",
  "styles.css",
  "app.js",
  "manifest.json",
  "icon.svg",
  "sw.js"
]);

function run(cmd) {
  return execSync(cmd, { encoding: "utf8" }).trim();
}

const stagedFiles = run("git diff --cached --name-only")
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);

const touchesApp = stagedFiles.some((file) => WATCHED_FILES.has(file));
if (!touchesApp) {
  process.exit(0);
}

// Se APP_VERSION em sw.js já foi alterado manualmente neste commit, não incrementar duas vezes
if (stagedFiles.includes("sw.js")) {
  const swDiff = run("git diff --cached -- sw.js");
  if (/^\+const APP_VERSION\s*=/m.test(swDiff)) {
    process.exit(0);
  }
}

const rootDir = run("git rev-parse --show-toplevel");
const swPath = path.join(rootDir, "sw.js");
const htmlPath = path.join(rootDir, "index.html");

const swContent = fs.readFileSync(swPath, "utf8");
const match = /const APP_VERSION = "v(\d+)\.(\d+)";/.exec(swContent);
if (!match) {
  process.exit(0);
}

const nextVersion = `v${match[1]}.${Number(match[2]) + 1}`;
const updatedSw = swContent.replace(
  /const APP_VERSION = "v\d+\.\d+";/,
  `const APP_VERSION = "${nextVersion}";`
);

const htmlContent = fs.readFileSync(htmlPath, "utf8");
const updatedHtml = htmlContent.replace(
  /(<span id="app-version">)v\d+\.\d+(<\/span>)/,
  `$1${nextVersion}$2`
);

fs.writeFileSync(swPath, updatedSw, "utf8");
fs.writeFileSync(htmlPath, updatedHtml, "utf8");
execSync('git add "sw.js" "index.html"');
console.log(`Versão do PWA atualizada automaticamente para ${nextVersion}`);
