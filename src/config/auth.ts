// Server-auth values for the V2 password + auth_token flow. These V2 builds
// gate the web UI behind basic auth (auto-generating a password when none is
// set), so the plugin always sets a known per-launch password and signs the
// iframe in via `?auth_token=` (see auth.ts).
export const PASSWORD_BYTE_LENGTH = 24;

// Major version at which the installed CLI switched to mandatory serve auth.
// Below this the plugin keeps the legacy behavior (no password, iframe loads
// the base URL directly); at/above it the token-URL flow is used.
export const V2_MAJOR_VERSION = 2;

// PluginContext secret keys for passwords. Unlike module memory, ctx secrets
// survive WebView restarts — without them a minimized-and-restored Acode
// would lose the password of its still-running server and land on login.
export const SECRET_KEY_SERVER_PASSWORD = 'serverPassword';
export const SECRET_KEY_ENTERED_PASSWORD = 'enteredPassword';
