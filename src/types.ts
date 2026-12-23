// The plugin's state-machine states. The happy path is a linear flow:
// Idle -> CheckingInstall -> Installing -> CheckingServer -> StartingServer
// -> Ready. Developer-only debug diagnostics branch through Debugging -> Debug
// (enabled by DEBUG_ENABLED in config/debug.ts) and never enter the
// install/server flow. Error can be entered from any state (see setError
// in state.ts), and Ready is the terminal "serving" state. String values are
// used (rather than numeric) so they read clearly in logs and map cleanly to
// STATUS_MESSAGES.
export enum AppState {
  Idle = 'idle',
  CheckingInstall = 'checking-install',
  Uninstalling = 'uninstalling',
  Installing = 'installing',
  CheckingServer = 'checking-server',
  StartingServer = 'starting-server',
  Debugging = 'debugging',
  Debug = 'debug',
  Ready = 'ready',
  Error = 'error',
}

// Structured error payload surfaced to the UI. `message` is the user-facing
// summary; `logTail` carries the last buffered server output for diagnostics.
export interface ErrorInfo {
  message: string;
  logTail: string;
}

// The single immutable snapshot of plugin state broadcast on every transition.
// Contrast with ErrorInfo: ErrorInfo is ONLY the error detail, whereas
// StateContext is the whole app snapshot (including which state we're in and
// any error). A transition carries StateContext; an error carries ErrorInfo
// that then lives under StateContext.error.
export interface StateContext {
  currentState: AppState;
  error: ErrorInfo | null;
  // Copyable output shown in the Debug state. Cleared when leaving Debug.
  debugOutput?: string;
}

// Subscriber signature for state changes (see onStateChange in state.ts).
// Receives the new state plus the full context snapshot.
export type StateListener = (state: AppState, context: StateContext) => void;

// Result of a non-blocking update check against npm, or null when the check
// could not be performed (not installed, network down, parse failure).
export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
}

// Runtime toolchain versions shown as error diagnostics. Values are the raw
// `node -v` / `npm -v` output (e.g. 'v26.8.2', '11.19.1'), VERSION_PENDING
// while the probe is in flight, or VERSION_UNKNOWN when it failed.
export interface RuntimeVersions {
  node: string;
  npm: string;
}

// Tracks the progress of a user-initiated opencode-ai update install.
// 'installing' shows a pulsing animation + cancel button; 'updated' shows a
// green success banner; 'error' shows a clickable failure state; null (or
// absent) means idle or the pre-update banner.
export type UpdateStatus = 'installing' | 'error' | 'updated';

// Header-only actions for update banner and status dot updates.
// Used by updateHeader() to avoid triggering full state transitions
// for header-only visual changes.
export interface HeaderActions {
  updateInfo?: UpdateInfo | null;
  updateStatus?: UpdateStatus | null;
  onUpdateClick?: () => void;
  onCancelUpdate?: () => void;
  onReinstall?: () => void;
}
