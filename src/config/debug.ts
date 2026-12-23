// Developer-only terminal diagnostics.
//
// These values are injected at build time by esbuild.config.mjs.
// Production (`npm run build`) always compiles DEBUG_ENABLED=false and
// DEBUG_COMMANDS=[] — there is no tracked flag to flip and no user setting.
//
// To inspect the terminal, create the gitignored `debug.local.json` at the
// repo root with `{ "commands": ["...", "..."] }` and run `npm run build:debug`.
// That writes a separate DEBUG-ONLY artifact (`dist-debug.zip`), leaving the
// production `dist/` and `dist.zip` untouched.
declare const __DEBUG_ENABLED__: boolean;
declare const __DEBUG_COMMANDS__: readonly string[];

export const DEBUG_ENABLED =
  typeof __DEBUG_ENABLED__ !== 'undefined' ? __DEBUG_ENABLED__ : false;

export const DEBUG_COMMANDS: readonly string[] =
  typeof __DEBUG_COMMANDS__ !== 'undefined' && Array.isArray(__DEBUG_COMMANDS__)
    ? __DEBUG_COMMANDS__
    : [];

export const DEBUG_COMMAND_TIMEOUT = 15000;

export const DEBUG_TITLE = 'Terminal diagnostics';
export const DEBUG_HINT =
  'Developer diagnostics from DEBUG_COMMANDS. Copy this output and send it back.';
export const DEBUG_COPY_LABEL = 'Copy';
export const DEBUG_NO_OUTPUT = '(no output)';
export const DEBUG_TIMED_OUT = '(timed out)';
export const DEBUG_NO_COMMANDS = '(no debug commands configured)';
