import { SECRET_KEY_SERVER_PASSWORD, SECRET_KEY_ENTERED_PASSWORD } from '../config/auth';
import { createLogger } from '../logger';

const log = createLogger('passwordStore');

// Acode PluginContext backing for persisted passwords. Null outside a live
// plugin session (or when Acode supplies no context) — every operation below
// degrades to a safe no-op then, so callers never branch on availability.
let ctx: Acode.PluginContext | null = null;

/**
 * Binds (or unbinds, with null) the persistence backing. Called from
 * `AcodePlugin.init()` on every init and from `destroy()` on teardown so a
 * stale context is never retained.
 */
export function initPasswordStore(context: Acode.PluginContext | null): void {
  ctx = context;
}

async function read(key: string): Promise<string | null> {
  if (!ctx) return null;
  try {
    const value = await ctx.getSecret(key, '');
    return value ? value : null;
  } catch {
    return null;
  }
}

async function write(key: string, value: string): Promise<void> {
  if (!ctx) return;
  try {
    await ctx.setSecret(key, value);
  } catch (err) {
    log.warn(`passwordStore: failed to persist ${key}`, err);
  }
}

async function clear(key: string): Promise<void> {
  if (!ctx) return;
  try {
    await ctx.setSecret(key, '');
  } catch (err) {
    log.warn(`passwordStore: failed to clear ${key}`, err);
  }
}

/**
 * Persists the plugin-generated server password. Best-effort, never rejects.
 */
export async function saveServerPassword(password: string): Promise<void> {
  await write(SECRET_KEY_SERVER_PASSWORD, password);
}

/**
 * Loads the persisted server password, or null when absent/unavailable.
 * Never rejects.
 */
export async function loadServerPassword(): Promise<string | null> {
  return read(SECRET_KEY_SERVER_PASSWORD);
}

/**
 * Clears the persisted server password. Best-effort, never rejects.
 */
export async function clearStoredServerPassword(): Promise<void> {
  await clear(SECRET_KEY_SERVER_PASSWORD);
}

/**
 * Persists a user-typed password for an already-running server.
 * Best-effort, never rejects.
 */
export async function saveEnteredPassword(password: string): Promise<void> {
  await write(SECRET_KEY_ENTERED_PASSWORD, password);
}

/**
 * Loads the persisted user-typed password, or null when absent/unavailable.
 * Never rejects.
 */
export async function loadEnteredPassword(): Promise<string | null> {
  return read(SECRET_KEY_ENTERED_PASSWORD);
}

/**
 * Clears the persisted user-typed password. Best-effort, never rejects.
 */
export async function clearStoredEnteredPassword(): Promise<void> {
  await clear(SECRET_KEY_ENTERED_PASSWORD);
}
