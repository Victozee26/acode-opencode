import { execute } from '../terminal/executor';
import { UNINSTALL_COMMAND } from '../config/opencode';
import {
  INSTALL_UPDATE_COMMAND,
  INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS,
  LATEST_VERSION_COMMAND,
  VERSION_CHECK_COMMAND,
} from '../config/update';
import { probeInstalledVersion, verifyInstalledBinary } from './install';
import { selectNpmCommand } from './npm';
import { compareVersions, parseVersion } from './version';
import type { UpdateInfo } from '../types';
import { createLogger } from '../logger';

const log = createLogger('update');

/**
 * Checks whether a newer version of OpenCode is available on npm.
 *
 * Runs `opencode --version` and `npm view @opencode/cli version` in parallel,
 * then compares versions. The promise never rejects — all errors are logged
 * and swallowed so the caller can fire-and-forget without crash risk.
 *
 * Returns null when:
 *   - The opencode binary is not installed (version check fails)
 *   - npm is unreachable or the package lookup fails
 *   - Version strings cannot be parsed
 *   - Both versions are identical or current is newer
 */
export async function checkForUpdates(): Promise<UpdateInfo | null> {
  try {
    const [currentOutput, latestOutput] = await Promise.all([
      execute(VERSION_CHECK_COMMAND),
      execute(LATEST_VERSION_COMMAND),
    ]);

    const currentVersion = parseVersion(currentOutput);
    const latestVersion = parseVersion(latestOutput);

    if (!currentVersion || !latestVersion) {
      log.warn('checkForUpdates: could not parse version strings', {
        current: currentOutput.trim(),
        latest: latestOutput.trim(),
      });
      return null;
    }

    log.info(`checkForUpdates: current=${currentVersion}, latest=${latestVersion}`);

    if (compareVersions(latestVersion, currentVersion) > 0) {
      return { currentVersion, latestVersion };
    }

    return null;
  } catch (err) {
    log.warn('checkForUpdates: failed', err);
    return null;
  }
}

/**
 * Installs the latest OpenCode version from npm.
 *
 * Best-effort removes existing OpenCode npm packages (legacy V1 opencode-ai
 * and V2 @opencode/cli) first so the update is a clean reinstall: stale or
 * partially-updated package files can't survive, V1→V2 migration leaves no
 * old package behind, and postinstall runs fresh. Then runs the command chosen
 * by {@link selectNpmCommand} via the Alpine terminal (hardened flags:
 * optional binaries included, scripts foregrounded/enabled, allow-scripts on
 * npm >= 11.16.0) and verifies `opencode --version`, repairing via postinstall
 * if needed. Throws on install or verification failure so the caller can
 * transition to an error state in the UI.
 */
export async function installUpdate(): Promise<void> {
  log.info('installUpdate: installing');
  try {
    await execute(UNINSTALL_COMMAND);
  } catch (err) {
    log.info('installUpdate: uninstall skipped', err);
  }
  const command = await selectNpmCommand(
    INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS,
    INSTALL_UPDATE_COMMAND,
  );
  log.info(`installUpdate: running "${command}"`);
  await execute(command);
  try {
    await verifyInstalledBinary();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Update failed: ${message}`);
  }
  log.info('installUpdate: done');
}

/**
 * Probes the currently installed CLI version. Returns the parsed version or
 * null when the probe fails or the output is unparseable. Never rejects —
 * used to refresh the update banner after an install.
 */
export async function getInstalledVersion(): Promise<string | null> {
  return probeInstalledVersion();
}
