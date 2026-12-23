import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { runDebugCommands, isDebugEnabled } from '../../src/opencode/debug';
import * as executorModule from '../../src/terminal/executor';
import {
  DEBUG_COMMAND_TIMEOUT,
  DEBUG_ENABLED,
  DEBUG_NO_COMMANDS,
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

describe('isDebugEnabled', () => {
  it('should_return_the_developer_flag_from_config', () => {
    // Act / Assert
    expect(isDebugEnabled()).toBe(DEBUG_ENABLED);
  });
});

describe('runDebugCommands', () => {
  it('should_run_every_configured_command_and_include_command_and_output', async () => {
    // Arrange
    const commands = ['echo one', 'uname -a'];
    mockExecute.mockImplementation(async (command) => `output for ${command}`);

    // Act
    const report = await runDebugCommands(commands);

    // Assert
    expect(mockExecute).toHaveBeenCalledTimes(2);
    expect(mockExecute).toHaveBeenNthCalledWith(1, commands[0]);
    expect(mockExecute).toHaveBeenNthCalledWith(2, commands[1]);
    expect(report).toContain(`$ ${commands[0]}\noutput for ${commands[0]}`);
    expect(report).toContain(`$ ${commands[1]}\noutput for ${commands[1]}`);
  });

  it('should_return_no_commands_placeholder_when_list_is_empty', async () => {
    // Act
    const report = await runDebugCommands([]);

    // Assert
    expect(report).toBe(DEBUG_NO_COMMANDS);
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it('should_use_no_output_placeholder_when_command_returns_empty', async () => {
    // Arrange
    mockExecute.mockResolvedValue('   \n');

    // Act
    const report = await runDebugCommands(['cmd']);

    // Assert
    expect(report).toContain(DEBUG_NO_OUTPUT);
  });

  it('should_include_command_error_when_execute_rejects', async () => {
    // Arrange
    mockExecute.mockRejectedValueOnce(new Error('boom'));

    // Act
    const report = await runDebugCommands(['cmd']);

    // Assert
    expect(report).toContain('boom');
  });

  it('should_mark_command_timed_out_when_it_hangs', async () => {
    // Arrange
    vi.useFakeTimers();
    mockExecute.mockReturnValue(new Promise<string>(() => {}));

    // Act
    const pending = runDebugCommands(['slow1', 'slow2']);
    for (let i = 0; i < 2; i++) {
      await vi.advanceTimersByTimeAsync(DEBUG_COMMAND_TIMEOUT);
    }
    const report = await pending;

    // Assert
    expect(report.match(new RegExp(DEBUG_TIMED_OUT, 'g'))).toHaveLength(2);
  });
});
