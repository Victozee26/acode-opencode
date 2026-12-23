# AGENTS.md

## Build commands

```
npm run build        # prod: typecheck → esbuild (debug hard-disabled) → dist/ + dist.zip
npm run build:debug  # DEBUG-ONLY: requires gitignored debug.local.json → dist-debug/ + dist-debug.zip
npm run dev          # esbuild watch + serve on port 3000
npm run test         # Vitest + jsdom suite
```

Build order matters: typecheck must pass before esbuild runs. Production output is `dist/main.js` → automatically zipped to `dist.zip` (the publishable plugin artifact). `npm run build` always injects `__DEBUG_ENABLED__=false` / `__DEBUG_COMMANDS__=[]` at compile time regardless of `debug.local.json`, and removes leftover `dist-debug/` / `dist-debug.zip` artifacts. `npm run build:debug` reads only the gitignored `debug.local.json`, writes only `dist-debug/` + `dist-debug.zip`, and never touches `dist/` / `dist.zip`.

## Architecture

Acode plugin (Android WebView) that launches OpenCode as a background HTTP server inside Acode's built-in Alpine Linux terminal, then embeds its web UI in an iframe.

**Entrypoint:** `src/main.ts` → `AcodePlugin` class.

**Directory layout** - feature-based

**State machine** (`src/types.ts` — `AppState` enum): `Idle → CheckingInstall → Installing → CheckingServer → StartingServer → Ready`; developer-only diagnostics (only in debug builds where esbuild injects `DEBUG_ENABLED=true`) branch through `Debugging → Debug` and never run install/server. Error can be entered from any state. UI is purely reactive via `onStateChange` listener (unsubscribed on `destroy()`).

## Hard constraints (non-negotiable)

- **Fixed port 4123, loopback only.** `opencode serve --port 4123 --hostname 127.0.0.1`. Never bind to `0.0.0.0` without adding auth. Deliberately not the upstream default 4096, so the plugin never clashes with a manually started server.
- **Executor.execute is blocking AND session-reaping.** The terminal module resolves only after the command exits, and it treats the command as finished the moment its stdout pipe hits EOF — then tears down the shell session, reaping any backgrounded child. For persistent processes, use `Executor.BackgroundExecutor` (which persists across session teardown, returns a UUID via `start()`, and is stopped via `stop(uuid)`). `disown` is a bash-ism not available in BusyBox `ash` (Acode's Alpine shell).
- **Executor command strings are parsed by the Android host shell first.** Acode builds `sh -c "source $PREFIX/init-sandbox.sh " + command`; unquoted shell features (`$(...)`, `$VAR`, `;`, loops) expand on the host before Alpine (where `npm` does not exist). Wrap compound/substitution commands in `sh -c '...'` with single quotes so they are evaluated inside Alpine, and keep simple argv commands free of shell metacharacters. See `src/terminal/AGENTS.md`.

## Code conventions

- **SOC** SEPERATION OF CONCERN (u MUST follow that rule)
- **No magic numbers/strings.** All constants live in `src/config/`. Import them — never inline literals. Consumers import from the specific sub-module (e.g. `./config/server`), not the barrel, except tests.
- **ESLint rules** (enforced when eslint is installed): `max-depth: 3`, `max-lines-per-function: 40` (warn), `no-magic-numbers` (warn, except 0,1,-1), `prefer-const`, `no-var`.
- **Prettier** (when installed): single quotes, trailing commas, 100 char width, 2-space tabs.
- **Untyped Acode modules** use `acode.require('...') as any` — this is the established pattern (acode-plugin-types doesn't cover all runtime modules).
- **State handling** uses the `AppState` enum and `transition()` instead of nested conditionals. Never add a state check without adding it to the enum.
- **Imports:** `config/` is a leaf package of pure constants — sub-modules import nothing outside `config/` (cross-config imports like `health.ts` ← `server.ts` are allowed; no imports from `../opencode`, `../ui`, etc.).

## Gotchas

- `eslint` and `prettier` packages are **not installed** (configs exist but are inert). Install them before running lint/format.
- Tests use Vitest with jsdom (`npm test`). Test files live under `test/`, mirroring the `src/` tree (e.g. `test/opencode/server.test.ts`), and import from `../src/...` / `../../src/...`. `vitest.config.ts` `include` is `test/**/*.test.ts`; tsconfig excludes `test/**/*`.
- `plugin.json` is configured for publishing: `id` `com.victozee.opencode`, `name` `OpenCode AI`, `version` `0.3.2`, `main` `dist/main.js`, author set from git identity. Bump `version` + `changelogs.md` for each release.
- **Developer terminal diagnostics (not a user feature, cannot be enabled in prod).** To inspect how commands behave in Acode's terminal, create the gitignored `debug.local.json` at the repo root with `{ "commands": ["sh -c '...'", "..."] }` (wrap compound shell syntax in `sh -c '...'`), run `npm run build:debug`, install/open the separate `dist-debug.zip`, and copy the output from the copyable view. When enabled, opening the plugin runs only those commands (skips update check, install/server flow, and password state). There is no tracked source flag, plugin setting, or header-menu entry; production `npm run build` hard-disables debug at compile time and clears debug artifacts.
- `html-tag-js` is listed as a dependency but currently unused — all DOM is vanilla `document.createElement`.
- Health-check uses `cordova.plugin.http` (Cordova Advanced HTTP) only — it runs on the native network stack so WebView CORS does NOT apply and a loopback probe to `127.0.0.1:4123` actually resolves (a plain `fetch` to loopback hangs forever in this WebView). There is NO `fetch` fallback: `isServerUp()` returns `false` immediately when `cordova.plugin.http` is absent, so tests stub `window.cordova.plugin.http` rather than relying on a browser `fetch`. Do not reintroduce a `fetch` probe. See `src/opencode/AGENTS.md`.

# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## User Preferences

- UI components are split by concern: one file per component under `src/ui/components/`, re-exported via `components/index.ts`. Never collapse them back into a single `components.ts`. (Requested 2026-07-15.)
- CSS is in external `.css` files under `src/ui/styles/` (one per component/domain), loaded via `<link>` in `initUiStyles()`. Components use `className` for static layout; dynamic values (position, transforms, config-dependent) stay as inline `element.style.*`. Never use `cssText` for static styles, and never add `<style>` elements in JS. (Established 2026-07-20.)
- Config constants are split by domain under `src/config/` (one file per concern: `server`, `opencode`, `health`, `ui`, `app`, `settings`, `update`, `debug`) plus a barrel `index.ts`. Consumers import from the specific sub-module, never the barrel (tests may use the barrel). Never collapse them back into a single `config.ts`. (Requested 2026-07-15.)

When the user requests a durable behavior change, record it here or in the relevant child AGENTS.md

## Child DOX Index

- `src/opencode/AGENTS.md` — OpenCode lifecycle: install checks (`opencode --version`), installation (hardened npm flags + post-install binary verification/postinstall repair), clean-reinstall updates, server start/stop/restart, health polling, update checking, runtime version diagnostics (node/npm for the error view), developer-only command diagnostics, version-aware V2 serve auth (per-launch password + pairing-code iframe sign-in, V1 fallback).
- `src/ui/AGENTS.md` — DOM rendering layer: render orchestrator per state (including loading/error/debug views), vanilla DOM component factories, external CSS styles loaded via `<link>`.
- `src/terminal/AGENTS.md` — Terminal abstraction wrapping global `Executor`.
- `src/config/AGENTS.md` — Named constants: domain split (server, opencode, auth, health, ui, app, settings, update, developer debug), barrel, leaf-import rule.
- `src/main.ts`, `src/types.ts`, `src/state.ts`, `src/logger.ts`, `src/error.ts`, `src/settings.ts` — Cross-cutting infrastructure owned directly by root AGENTS.md. `main.ts` (`AcodePlugin`) init reads `getLogLevel()` → `setLogLevel` (runtime log gate, `none` disables all logs, default `none`); wires live UI handlers: `setOnScaleChange` → `updateIframeScale`, `setOnHideHeaderChange` → `applyHeaderVisibility` (global chrome, landscape gated via `body` class; see `src/ui/AGENTS.md`), stores the `onStateChange` unsubscribe fn and tears down listeners/orientation via `destroy()` (idempotent, no duplicate registration on re-init). `settings.ts` owns the native plugin settings schema (`getSettingsSchema`) and live `acode.require('settings')` getters plus `setOn*Change` callbacks for `iframeScale`, `logLevel` (→ `setLogLevel`, includes `none`), and `hideHeaderInLandscape`. Auto-start and enableConsoleLogs settings removed; plugin auto-starts on page show when not already running and logging is controlled solely via `logLevel`. Developer diagnostics: `src/config/debug.ts` exports `DEBUG_ENABLED`/`DEBUG_COMMANDS` values injected by esbuild defines (prod always `false`/`[]`; debug build reads gitignored `debug.local.json` and writes `dist-debug.zip`); no tracked flag, plugin setting, or header-menu entry exposes it. When `isDebugEnabled()` (from `src/opencode/debug.ts`, returns the compile-time `DEBUG_ENABLED`) is true, page show runs `handleDebug()`/`debugFlow()` instead of `startFlow()` and `init()` skips the background update check; `debugFlow()` runs only `runDebugCommands()` and transitions `Debugging → Debug` with `StateContext.debugOutput` (never installs/starts/stops OpenCode or touches password state). `handleDebug()` ignores calls unless state is `Idle`/`Error` (flow busy or diagnostics already shown). On every transition into `AppState.Error` it fires `getRuntimeVersions()` → `setErrorVersions()` (see `src/opencode/AGENTS.md` and `src/ui/AGENTS.md`) so the error view's diagnostics carry node/npm versions. Before every transition into `Ready` it resolves the iframe URL and passes it to `render()` as `actions.iframeUrl`: self-started servers get a `?auth_token=` URL built from the held password (auto sign-in, no typing); already-running servers reuse a held/entered/persisted password or prompt once via the native dialog, degrading to plain `BASE_URL` manual login on cancel; `handleStop()` resets the URL to `BASE_URL` and clears both in-memory and persisted passwords. `handleUpdateClick()` refreshes the banner via `getInstalledVersion()` after a successful install so it shows the new version, not the stale pre-update one, and shows `Update failed` when install or post-install binary verification throws. `state.ts` keeps optional `StateContext.debugOutput` only in `AppState.Debug` (cleared on any other transition/reset/setError); `types.ts` adds `Debugging`/`Debug` to `AppState`. `error.ts` owns error text shaping: `extractErrorInfo()` (summary + log tail) and `formatDiagnostics()` (log tail + version block).
- `test/` — Vitest + jsdom suite mirroring `src/` (e.g. `test/opencode/server.test.ts`, `test/ui/headerLandscape.test.ts`, `test/main-headerLandscape.test.ts`), imports from `../src/...` / `../../src/...`; stubs `window.cordova.plugin.http` for health probes (no `fetch` fallback), `window.matchMedia`/`innerWidth`/`innerHeight` for landscape, and `acode.require('settings')` for header visibility. No `test/AGENTS.md`.
- `docs/acode-plugin-api-reference.md` — Acode plugin API reference relevant to this project.
