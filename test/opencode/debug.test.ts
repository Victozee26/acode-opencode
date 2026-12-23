import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { runDebugCommands } from '../../src/opencode/debug';
import * as executorModule from '../../src/terminal/executor';
import {
  DEBUG_COMMANDS,
  DEBUG_COMMAND_TIMEOUT,
  DEBUG_NO_OUTPUT,
  DEBUG_TIMED_OUT,
} from '../../src/config/debug';

vi.mock('../../src/terminal/executor');

const mockExecute = vi.mocked(executorModule.execute);

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('debug commands config', () => {
  it('should_wrap_every_probe_in_an_alpine_shell_to_protect_host_expansion', () => {
    for (const probe of DEBUG_COMMANDS) {
      expect(probe.command).toMatch(/^sh -c '[^']*'$/);
    }
  });
});

describe('runDebugCommands', () => {
  it('should_run_every_probe_and_include_label_command_and_output', async () => {
    // Arrange
    mockExecute.mockImplementation(async (command) => `output for ${command}`);

    // Act
    const report = await runDebugCommands();

    // Assert
    expect(mockExecute).toHaveBeenCalledTimes(DEBUG_COMMANDS.length);
    for (const probe of DEBUG_COMMANDS) {
      expect(mockExecute).toHaveBeenCalledWith(probe.command);
      expect(report).toContain(probe.label);
      expect(report).toContain(`$ ${probe.command}`);
      expect(report).toContain(`output for ${probe.command}`);
    }
  });

  it('should_use_no_output_placeholder_when_probe_returns_empty', async () => {
    // Arrange
    mockExecute.mockResolvedValue('   \n');

    // Act
    const report = await runDebugCommands();

    // Assert
    expect(report).toContain(DEBUG_NO_OUTPUT);
  });

  it('should_include_probe_error_when_execute_rejects', async () => {
    // Arrange
    mockExecute.mockRejectedValueOnce(new Error('boom'));
    mockExecute.mockResolvedValue('ok');

    // Act
    const report = await runDebugCommands();

    // Assert
    expect(report).toContain('boom');
    expect(report).toContain('ok');
  });

  it('should_mark_probe_timed_out_when_command_hangs', async () => {
    // Arrange
    vi.useFakeTimers();
    mockExecute.mockReturnValue(new Promise<string>(() => {}));

    // Act
    const pending = runDebugCommands();
    for (let i = 0; i < DEBUG_COMMANDS.length; i++) {
      await vi.advanceTimersByTimeAsync(DEBUG_COMMAND_TIMEOUT);
    }
    const report = await pending;

    // Assert
    expect(report.match(new RegExp(DEBUG_TIMED_OUT, 'g'))).toHaveLength(DEBUG_COMMANDS.length);
  });
});
