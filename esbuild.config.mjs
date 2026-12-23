import * as esbuild from "esbuild";
import { execFileSync } from "child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const isServe = process.argv.includes("--serve");
const isDebug = !isServe && process.argv.includes("--debug");
const DEBUG_CONFIG_FILE = "debug.local.json";
const OUT_DIR = isDebug ? "dist-debug" : "dist";
const ZIP_FILE = isDebug ? "dist-debug.zip" : "dist.zip";

function loadDebugCommands() {
  const configPath = join(__dirname, DEBUG_CONFIG_FILE);
  if (!existsSync(configPath)) {
    throw new Error(
      `Debug build requires ${DEBUG_CONFIG_FILE} at the repo root: {"commands": ["..."]}`,
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(configPath, "utf8"));
  } catch (err) {
    throw new Error(`Invalid ${DEBUG_CONFIG_FILE}: ${err.message}`);
  }
  const commands = parsed?.commands;
  if (
    !Array.isArray(commands) ||
    commands.length === 0 ||
    commands.some((c) => typeof c !== "string" || c.trim() === "")
  ) {
    throw new Error(
      `${DEBUG_CONFIG_FILE} must contain a non-empty "commands" array of non-empty strings`,
    );
  }
  return commands;
}

function buildDefines() {
  if (!isDebug) {
    // Production builds are hard-disabled at compile time, regardless of any
    // local debug file.
    return {
      __DEBUG_ENABLED__: "false",
      __DEBUG_COMMANDS__: "[]",
    };
  }
  return {
    __DEBUG_ENABLED__: "true",
    __DEBUG_COMMANDS__: JSON.stringify(loadDebugCommands()),
  };
}

const defines = buildDefines();

// Copy CSS files from src/ui/styles/ to <outDir>/styles/
function copyStyles() {
  const src = join(__dirname, "src", "ui", "styles");
  const dest = join(__dirname, OUT_DIR, "styles");
  if (existsSync(src)) {
    if (!existsSync(dest)) {
      mkdirSync(dest, { recursive: true });
    }
    cpSync(src, dest, { recursive: true });
    console.log(`Styles copied to ${OUT_DIR}/styles/`);
  }
}

// Copy the wordmark image (only, not screenshots) to <outDir>/asset/
function copyAssets() {
  const src = join(__dirname, "asset", "opencode-wordmark-dark.png");
  const destDir = join(__dirname, OUT_DIR, "asset");
  if (existsSync(src)) {
    if (!existsSync(destDir)) {
      mkdirSync(destDir, { recursive: true });
    }
    cpSync(src, join(destDir, "opencode-wordmark-dark.png"));
    console.log(`Wordmark copied to ${OUT_DIR}/asset/`);
  }
}

// Pack <outDir> into <zipFile>
function packZip() {
  execFileSync(
    process.execPath,
    [join(__dirname, ".vscode", "pack-zip.js"), OUT_DIR, ZIP_FILE],
    { cwd: __dirname, stdio: "inherit" },
  );
}

// Custom plugin to copy styles/assets and pack ZIP after build
const buildPlugin = {
  name: "build-plugin",
  setup(build) {
    build.onEnd((result) => {
      if (result.errors.length > 0) return;
      copyStyles();
      copyAssets();
      packZip();
    });
  },
};

// Base build configuration
const buildConfig = {
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  logLevel: "info",
  color: true,
  outdir: OUT_DIR,
  define: defines,
  plugins: [buildPlugin],
};

// Main function to handle both serve and build modes
(async function () {
  if (isServe) {
    console.log("Starting development server...");
    const ctx = await esbuild.context(buildConfig);
    await ctx.watch();
    await ctx.serve({ servedir: ".", port: 3000 });
    return;
  }

  if (isDebug) {
    console.log(
      `Building DEBUG-ONLY artifact from ${DEBUG_CONFIG_FILE} -> ${ZIP_FILE}`,
    );
    console.log("WARNING: do not publish this debug artifact.");
  } else {
    console.log("Building for production (debug mode hard-disabled)...");
    // Remove any leftover debug artifacts so a stale debug build cannot be
    // mistaken for a publishable production artifact.
    rmSync(join(__dirname, "dist-debug"), { recursive: true, force: true });
    rmSync(join(__dirname, "dist-debug.zip"), { force: true });
  }

  await esbuild.build(buildConfig);
  console.log(
    isDebug
      ? `Debug-only build complete: ${ZIP_FILE} (do not publish).`
      : "Production build complete (debug mode disabled).",
  );
})();
