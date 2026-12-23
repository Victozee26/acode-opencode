import { execute } from '../terminal/executor';
import {
  DEBUG_COMMANDS,
  DEBUG_COMMAND_TIMEOUT,
  DEBUG_ENABLED,
  DEBUG_NO_COMMANDS,
  DEBUG_NO_OUTPUT,
  DEBUG_TIMED_OUT,
} from '../config/debug';
import { createLogger } from '../logger';

const log = createLogger('debug');

/**
 * True only in local developer builds where `DEBUG_ENABLED` is flipped in
 * `src/config/debug.ts`. Never user-configurable.
 */
export function isDebugEnabled(): boolean {
  return DEBUG_ENABLED;
}

function withTimeout<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(fallback);
    }, DEBUG_COMMAND_TIMEOUT);

    work.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function runCommand(command: string): Promise<string> {
  try {
    const output = await withTimeout(execute(command), DEBUG_TIMED_OUT);
    return output.trim() || DEBUG_NO_OUTPUT;
  } catch (err: unknown) {
    return err instanceof Error ? err.message : String(err);
  }
}

/**
 * Runs the developer-configured debug commands sequentially and returns one
 * copyable report. Never rejects: each command's failure or timeout is
 * included in its section so diagnostics always render. Never installs,
 * starts, or stops OpenCode or touches password state.
 */
export async function runDebugCommands(
  commands: readonly string[] = DEBUG_COMMANDS,
): Promise<string> {
  log.info('runDebugCommands: starting');
  if (commands.length === 0) {
    return DEBUG_NO_COMMANDS;
  }

  const sections: string[] = [];
  for (const command of commands) {
    const output = await runCommand(command);
    sections.push(`$ ${command}\n${output}`);
  }
  log.info('runDebugCommands: done');
  return sections.join('\n\n');
}
