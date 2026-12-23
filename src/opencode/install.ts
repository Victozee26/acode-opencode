import { execute, executeVerbose } from '../terminal/executor';
import {
  INSTALL_DEPS_COMMAND,
  INSTALL_OPENCODE_COMMAND,
  INSTALL_OPENCODE_COMMAND_ALLOW_SCRIPTS,
  POSTINSTALL_REPAIR_COMMAND,
  UNINSTALL_COMMAND,
} from '../config/opencode';
import { VERSION_CHECK_COMMAND } from '../config/update';
import { selectNpmCommand } from './npm';
import { parseVersion } from './version';
import { createLogger } from '../logger';

const log = createLogger('install');

/**
 * Probes the installed CLI by running `opencode --version` and parsing the
 * output. Returns the version string, or null when the command fails (missing
 * binary, postinstall stub, crash) or prints no parseable version. Never
 * rejects.
 */
export async function probeInstalledVersion(): Promise<string | null> {
  try {
    return parseVersion(await execute(VERSION_CHECK_COMMAND));
  } catch {
    return null;
  }
}

/**
 * Returns true only if the `opencode` binary actually runs and reports a
 * version. A broken stub or corrupt symlink reports "not installed", so the
 * install/retry flow repairs it instead of trying to start a dead server.
 */
export async function checkInstalled(): Promise<boolean> {
  const version = await probeInstalledVersion();
  const installed = version !== null;
  log.info(`checkInstalled: ${installed}`);
  return installed;
}

/**
 * Verifies the freshly installed CLI is usable by running `opencode
 * --version`. If npm exited 0 while leaving the pre-postinstall stub (or no
 * binary), runs the package's postinstall script once directly to repair it,
 * then re-verifies. Throws when the binary still fails so install/update
 * flows never report false success.
 */
export async function verifyInstalledBinary(): Promise<void> {
  if (await probeInstalledVersion()) return;

  log.warn('verifyInstalledBinary: binary check failed, running postinstall repair');
  let repairError = '';
  try {
    await execute(POSTINSTALL_REPAIR_COMMAND);
  } catch (err: unknown) {
    repairError = err instanceof Error ? err.message : String(err);
    log.warn('verifyInstalledBinary: postinstall repair failed', err);
  }

  if (await probeInstalledVersion()) {
    log.info('verifyInstalledBinary: repaired by postinstall');
    return;
  }

  const detail = repairError ? `; postinstall repair failed: ${repairError}` : '';
  throw new Error(`opencode --version failed after install${detail}`);
}

/**
 * Installs OpenCode by running three sequential commands: OS package
 * dependencies first (`apk add nodejs npm`), then an `npm -v` probe to pick the
 * matching install command, then the global npm package itself.
 *
 * The probe selects `INSTALL_OPENCODE_COMMAND_ALLOW_SCRIPTS` on npm >= 11.16.0
 * (which gates dependency scripts behind `--allow-scripts`) and the plain
 * `INSTALL_OPENCODE_COMMAND` otherwise. It never fails the install — see
 * {@link selectNpmCommand}.
 *
 * When `onProgress` is provided the two real steps are launched via
 * {@link executeVerbose} so stdout lines stream to the callback in real-time
 * for live UI display (the silent `npm -v` probe always uses the blocking
 * {@link execute}). Without `onProgress` the blocking `execute` is used
 * throughout (backward-compatible path for callers that don't need streaming
 * output).
 *
 * Failures are re-thrown with a distinct prefix — `(deps)` for the apk step and
 * `(opencode)` for the npm step — so the UI layer can tell the user exactly
 * which stage failed without needing to parse the underlying shell output.
 */
export async function installOpenCode(onProgress?: (text: string) => void): Promise<void> {
  log.info('installOpenCode: installing deps');
  try {
    if (onProgress) {
      await executeVerbose(INSTALL_DEPS_COMMAND, onProgress);
    } else {
      await execute(INSTALL_DEPS_COMMAND);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Installation failed (deps): ${message}`);
  }
  const installCommand = await selectNpmCommand(
    INSTALL_OPENCODE_COMMAND_ALLOW_SCRIPTS,
    INSTALL_OPENCODE_COMMAND,
  );
  log.info(`installOpenCode: installing opencode via "${installCommand}"`);
  try {
    if (onProgress) {
      await executeVerbose(installCommand, onProgress);
    } else {
      await execute(installCommand);
    }
    await verifyInstalledBinary();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Installation failed (opencode): ${message}`);
  }
  log.info('installOpenCode: done');
}

/**
 * Uninstalls OpenCode by running `npm uninstall -g opencode-ai`.
 *
 * Failures are re-thrown with a `Uninstallation failed:` prefix so the caller
 * can surface the exact context without parsing shell output.
 */
export async function uninstallOpenCode(): Promise<void> {
  log.info('uninstallOpenCode: uninstalling');
  try {
    await execute(UNINSTALL_COMMAND);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Uninstallation failed: ${message}`);
  }
  log.info('uninstallOpenCode: done');
}
