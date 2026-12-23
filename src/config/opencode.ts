import { PORT } from './server';

// Alpine package install for the runtime (node/npm) OpenCode needs.
export const INSTALL_DEPS_COMMAND = 'apk add --no-cache --verbose nodejs npm';

// Probe for the npm version inside the Alpine container. Decides which install
// command is usable (see NPM_ALLOW_SCRIPTS_MIN_VERSION).
export const NPM_VERSION_COMMAND = 'npm -v';

// Probe for the node runtime version — reported alongside npm in the error UI.
export const NODE_VERSION_COMMAND = 'node -v';

// Upper bound on the runtime-version probe (node + npm) so a hung terminal can
// never leave the error view stuck on its placeholder.
export const RUNTIME_VERSION_PROBE_TIMEOUT = 3000;

// Placeholder shown in the error view while the version probe is in flight.
export const VERSION_PENDING = '\u2026';

// Value reported once a version probe fails or times out.
export const VERSION_UNKNOWN = '?';

// Lowest npm version that understands `--allow-scripts`. Older npm rejects the
// unknown flag outright, so the install must fall back to the plain command.
export const NPM_ALLOW_SCRIPTS_MIN_VERSION = '11.16.0';

// Hardening flags shared by every global install:
// - `--include=optional` prevents a global `omit=optional` config from
//   skipping the platform-specific package holding the real binary.
// - `--foreground-scripts` surfaces postinstall output/errors instead of
//   silently hiding a failed binary copy.
// - `--ignore-scripts=false` overrides a global `ignore-scripts=true` so the
//   postinstall script that replaces the stub binary actually runs.
export const INSTALL_HARDENING_FLAGS =
  '--include=optional --foreground-scripts --ignore-scripts=false';

// Global install of the OpenCode CLI itself (npm older than the minimum above).
// Tracks the V2 package: fresh installs and updates land on V2 directly, and
// the update button migrates V1 (opencode-ai) installs in a single press.
export const INSTALL_OPENCODE_COMMAND =
  `npm install -g --loglevel verbose ${INSTALL_HARDENING_FLAGS} @opencode/cli`;

// Same install for npm >= NPM_ALLOW_SCRIPTS_MIN_VERSION: dependency lifecycle
// scripts are opt-in there, so the package must be allow-listed explicitly for
// its own install scripts to run. `--loglevel verbose` feeds the install
// progress UI.
export const INSTALL_OPENCODE_COMMAND_ALLOW_SCRIPTS =
  `npm install -g --loglevel verbose ${INSTALL_HARDENING_FLAGS} --allow-scripts=@opencode/cli @opencode/cli`;

// Direct postinstall repair for when npm exits 0 but the installed `opencode`
// binary is still the pre-postinstall stub or missing. Running the script
// directly bypasses npm's script policy and replaces the binary from the
// already-installed platform package (or fetches it if needed). The command is
// wrapped in `sh -c '...'` because Acode's Executor passes the string through
// the host Android shell first; otherwise `$(npm root -g)` would expand on the
// host (where npm does not exist) instead of inside Alpine.
export const POSTINSTALL_REPAIR_COMMAND =
  'sh -c \'root="$(npm root -g)" || exit 1; node "$root/@opencode/cli/postinstall.mjs"\'';

// Uninstall every known OpenCode npm package (V1 opencode-ai and V2
// @opencode/cli) so reinstalls and V1→V2 migrations never leave the old
// package behind. Exits 0 when neither is present.
export const UNINSTALL_COMMAND = 'npm uninstall -g opencode-ai @opencode/cli';

// Polling cadence while waiting for the server to become Ready.
export const READY_POLL_INTERVAL = 1000;

// Hard cap on total time spent waiting for Ready before giving up.
// This environment's cold boot (file picker, watcher, project refresh, location
// services) takes ~19s before the server is actually serveable, so 15s was
// cutting it off too early. 30s gives the first boot comfortable headroom while
// still failing fast on a genuinely dead process.
export const READY_TIMEOUT = 30000;

// Number of recent server stdout/stderr lines to keep in the ring buffer for
// diagnostics (shown on startup failure / timeout).
export const SERVER_LOG_LINES = 40;

// Server output lines starting with one of these prefixes are container
// environment noise (proot sandbox warnings), not OpenCode output. They are
// dropped from the ring buffer so error diagnostics stay readable.
// `proot info:` lines are kept — they can carry useful process state.
export const SERVER_LOG_NOISE_PREFIXES = ['proot warning:'];

// Graceful and forced shutdown of any running server instance. Scoped to the
// plugin's own port so a manually started `opencode serve` (e.g. on the
// default 4096) is never killed as collateral.
export const KILL_COMMAND = `pkill -f "opencode serve --port ${PORT}"`;
export const HARD_KILL_COMMAND = `pkill -9 -f "opencode serve --port ${PORT}"`;

// Returns success (exit 0) regardless of whether a server is running, so the
// caller can detect liveness without a nonzero exit aborting the flow.
export const PROCESS_CHECK_COMMAND = `pgrep -f "opencode serve --port ${PORT}" || true`;

// Bounds for polling the stop sequence: how long and how often to check that
// the process has actually exited.
export const STOP_POLL_TIMEOUT = 3000;
export const STOP_POLL_INTERVAL = 500;
