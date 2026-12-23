import { execute } from '../terminal/executor';
import {
  DEBUG_COMMANDS,
  DEBUG_COMMAND_TIMEOUT,
  DEBUG_NO_OUTPUT,
  DEBUG_TIMED_OUT,
} from '../config/debug';
import { createLogger } from '../logger';

const log = createLogger('debug');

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

async function runProbe(command: string): Promise<string> {
  try {
    const output = await withTimeout(execute(command), DEBUG_TIMED_OUT);
    return output.trim() || DEBUG_NO_OUTPUT;
  } catch (err: unknown) {
    return err instanceof Error ? err.message : String(err);
  }
}

/**
 * Runs the debug-mode shell probes sequentially and returns one copyable
 * report. Never rejects: each probe's failure or timeout is included in its
 * section so diagnostics always render.
 */
export async function runDebugCommands(): Promise<string> {
  log.info('runDebugCommands: starting');
  const sections: string[] = [];
  for (const probe of DEBUG_COMMANDS) {
    const output = await runProbe(probe.command);
    sections.push(`${probe.label}\n$ ${probe.command}\n${output}`);
  }
  log.info('runDebugCommands: done');
  return sections.join('\n\n');
}
