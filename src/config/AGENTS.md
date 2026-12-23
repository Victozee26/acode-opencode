# src/config

## Purpose

Single source of truth for every named constant in the plugin: network/server values, OpenCode CLI lifecycle commands and timeouts, health-probe and diagnostic values, UI rendering constants, developer-only debug flag/commands/labels, and the legacy global debug switch. No logic, no side effects — pure constants only.

## Ownership

Owned by the root AGENTS.md. Ten files:
- `server.ts` — network/server core: `PORT`, `HOSTNAME`, `BASE_URL` (leaf, imports nothing), plus serve-auth values `SERVER_USERNAME`, `SERVER_PASSWORD_ENV`, `AUTH_TOKEN_PARAM`.
- `auth.ts` — V2 auth values: `PASSWORD_BYTE_LENGTH`, `V2_MAJOR_VERSION`, `SECRET_KEY_SERVER_PASSWORD`, `SECRET_KEY_ENTERED_PASSWORD` (leaf, imports nothing).
- `opencode.ts` — OpenCode lifecycle: install/start/stop/readiness commands and timeouts (`NPM_VERSION_COMMAND`, `NODE_VERSION_COMMAND`, `RUNTIME_VERSION_PROBE_TIMEOUT`, `VERSION_PENDING`, `VERSION_UNKNOWN`, `NPM_ALLOW_SCRIPTS_MIN_VERSION`, `INSTALL_HARDENING_FLAGS` (`--include=optional --foreground-scripts --ignore-scripts=false`), `INSTALL_DEPS_COMMAND`, `INSTALL_OPENCODE_COMMAND`, `INSTALL_OPENCODE_COMMAND_ALLOW_SCRIPTS` (V2 `@opencode/cli` package, both using the hardening flags), `POSTINSTALL_REPAIR_COMMAND` (Alpine-shell-wrapped direct `postinstall.mjs` execution when npm exits 0 but `opencode --version` still fails), `UNINSTALL_COMMAND` (both V1 + V2 packages), `READY_POLL_INTERVAL`, `READY_TIMEOUT`, `SERVER_LOG_LINES`, `SERVER_LOG_NOISE_PREFIXES`, `KILL_COMMAND`, `HARD_KILL_COMMAND`, `PROCESS_CHECK_COMMAND`, `STOP_POLL_TIMEOUT`, `STOP_POLL_INTERVAL`).
- `health.ts` — health probe + diagnostics: `HEALTH_CHECK_URL` (derives from `BASE_URL` in `server.ts`), `HEALTH_CHECK_TIMEOUT`, `ERROR_FALLBACK_MESSAGE`, `HEALTH_PROBE_INTERVAL`, `HEALTH_CRASH_CONFIRM_ATTEMPTS`, `HEALTH_CRASH_RETRY_INTERVAL`, `HEALTH_CONNECTION_LOST_MESSAGE`.
- `ui.ts` — rendering constants: `SPINNER_DEG_PER_SEC`, `SPINNER_FPS`, `FLOATING_BUTTON_IDLE_OPACITY_TIMEOUT`, `FAB_SCRIM_BACKGROUND`, `FAB_SCRIM_BLUR`, `FAB_SCRIM_Z_INDEX`, `FAB_Z_INDEX`, `HEADER_CONTAINER_ID`, `CONTENT_CONTAINER_ID`, `HEADER_LANDSCAPE_HIDDEN_CLASS`, `LANDSCAPE_MEDIA_QUERY`.
- `app.ts` — legacy global debug master switch: `DEBUG` (kept for backward compat; runtime control is via `logLevel` setting, `none` disables).
- `settings.ts` — iframe scale, log-level, and hide-header-in-landscape setting constants: `SETTINGS_KEY_IFRAME_SCALE`, `DEFAULT_IFRAME_SCALE`, `IFRAME_SCALE_MIN`, `IFRAME_SCALE_MAX`, `IFRAME_SCALE_STEP`, `SETTINGS_KEY_LOG_LEVEL`, `DEFAULT_LOG_LEVEL`, `SETTINGS_KEY_HIDE_HEADER_IN_LANDSCAPE`, `DEFAULT_HIDE_HEADER_IN_LANDSCAPE`.
- `update.ts` — update commands: `VERSION_CHECK_COMMAND` (`opencode --version`), `LATEST_VERSION_COMMAND` (`npm view @opencode/cli version`, V2 track — V1 installs are offered migration), `INSTALL_UPDATE_COMMAND` (`npm install -g` with `INSTALL_HARDENING_FLAGS` from `opencode.ts`), `INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS` (same plus `--allow-scripts=@opencode/cli` on npm >= `NPM_ALLOW_SCRIPTS_MIN_VERSION`).
- `debug.ts` — developer-only terminal diagnostics (never exposed as a user setting or menu action): `DEBUG_ENABLED` and `DEBUG_COMMANDS` are computed from esbuild compile-time defines `__DEBUG_ENABLED__`/`__DEBUG_COMMANDS__` (safe defaults `false`/`[]` when undefined in tests/dev), plus `DEBUG_COMMAND_TIMEOUT`, `DEBUG_TITLE`, `DEBUG_HINT`, `DEBUG_COPY_LABEL`, `DEBUG_NO_OUTPUT`, `DEBUG_TIMED_OUT`, `DEBUG_NO_COMMANDS`. Commands run through Acode's Executor, so wrap shell syntax in `sh -c '...'` for Alpine evaluation.
- `index.ts` — barrel re-exporting every sub-module (`export *`). Convenience for tests; source consumers import the specific sub-module directly.

## Local Contracts

- Every constant is exported as a named `const` — no magic numbers/strings anywhere else in the codebase.
- `config/` is a leaf package of pure constants. Sub-modules import nothing outside `config/`. Cross-config imports (e.g. `health.ts` ← `server.ts` for `BASE_URL`) are allowed; no imports from `../opencode`, `../ui`, `../terminal`, etc.
- `PORT` is fixed at `4123` (not the upstream default `4096`, to avoid clashing with manually started servers) and `HOSTNAME` is loopback `127.0.0.1` (hard constraint — never `0.0.0.0` without auth). `BASE_URL` and `HEALTH_CHECK_URL` derive from them, so change the source constants rather than the derived URLs.
- Consumers import from the specific sub-module (`../config/server`, `../config/opencode`, `../config/health`, `../config/ui`, `../config/app`, `../config/debug`), not the barrel, except tests may use `../config` (resolves to `index.ts`).
- Command constants handed to `Executor.execute` pass through Acode's Android host shell before Alpine. Compound commands or anything containing `$(...)`/`$VAR`/pipes/loops must be wrapped in `sh -c '...'` (single quotes) so they evaluate inside Alpine; simple argv commands must avoid shell metacharacters.
- Debug values are build-time injected by `esbuild.config.mjs`: production `npm run build` always defines `__DEBUG_ENABLED__=false` and `__DEBUG_COMMANDS__=[]` regardless of local files; `npm run build:debug` reads only the gitignored `debug.local.json` (`{"commands":["..."]}`) and writes a separate `dist-debug.zip`, never touching production `dist/`/`dist.zip`. Never add a tracked flag, setting, or menu entry for debug mode.

## Work Guidance

- Add a new constant to the sub-module matching its domain; create a new sub-module only if a genuinely new domain appears. Keep the barrel `index.ts` re-exporting it.
- Never inline raw literals in `src/`. If you add a literal, it belongs here first.
- Do not introduce logic, builders, or runtime computation beyond `const` expressions in this folder.

## Verification

No dedicated test file — constants are exercised indirectly by every other suite (`npm test`, Vitest + jsdom). `npm run build` (tsc `--noEmit`) enforces that all constants exist and are typed.

## Child DOX Index

None. This directory is a leaf in the DOX hierarchy.
