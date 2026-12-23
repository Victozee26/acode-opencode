import { describe, it, expect, vi, beforeEach } from 'vitest';
import { installUpdate, getInstalledVersion } from '../../src/opencode/update';
import * as executorModule from '../../src/terminal/executor';
import {
  INSTALL_UPDATE_COMMAND,
  INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS,
  VERSION_CHECK_COMMAND,
} from '../../src/config/update';
import {
  INSTALL_HARDENING_FLAGS,
  NPM_VERSION_COMMAND,
  POSTINSTALL_REPAIR_COMMAND,
  UNINSTALL_COMMAND,
} from '../../src/config/opencode';

vi.mock('../../src/terminal/executor');

const mockExecute = vi.mocked(executorModule.execute);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('update commands', () => {
  it('should_harden_both_update_commands_with_optional_foreground_and_ignore_scripts_override', () => {
    for (const command of [INSTALL_UPDATE_COMMAND, INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS]) {
      expect(command).toContain(INSTALL_HARDENING_FLAGS);
      expect(command).toContain('--include=optional');
      expect(command).toContain('--foreground-scripts');
      expect(command).toContain('--ignore-scripts=false');
      expect(command).toContain('@opencode/cli');
    }
    expect(INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS).toContain('--allow-scripts=@opencode/cli');
    expect(INSTALL_UPDATE_COMMAND).not.toContain('--allow-scripts');
  });
});

describe('installUpdate', () => {
  it('should_use_allow_scripts_command_when_npm_is_at_minimum', async () => {
    // Arrange
    mockExecute.mockResolvedValue('11.16.0');

    // Act
    await installUpdate();

    // Assert
    expect(mockExecute).toHaveBeenNthCalledWith(1, UNINSTALL_COMMAND);
    expect(mockExecute).toHaveBeenNthCalledWith(2, NPM_VERSION_COMMAND);
    expect(mockExecute).toHaveBeenNthCalledWith(3, INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS);
    expect(mockExecute).toHaveBeenNthCalledWith(4, VERSION_CHECK_COMMAND);
  });

  it('should_use_plain_command_when_npm_is_below_minimum', async () => {
    // Arrange
    mockExecute.mockResolvedValueOnce('removed');
    mockExecute.mockResolvedValueOnce('11.15.9');
    mockExecute.mockResolvedValueOnce('installed');
    mockExecute.mockResolvedValueOnce('opencode v2.6.7');

    // Act
    await installUpdate();

    // Assert
    expect(mockExecute).toHaveBeenNthCalledWith(3, INSTALL_UPDATE_COMMAND);
  });

  it('should_use_plain_command_when_npm_probe_fails', async () => {
    // Arrange
    mockExecute.mockResolvedValueOnce('removed');
    mockExecute.mockRejectedValueOnce(new Error('npm: not found'));
    mockExecute.mockResolvedValueOnce('installed');
    mockExecute.mockResolvedValueOnce('opencode v2.6.7');

    // Act
    await installUpdate();

    // Assert
    expect(mockExecute).toHaveBeenNthCalledWith(3, INSTALL_UPDATE_COMMAND);
  });

  it('should_propagate_install_failure', async () => {
    // Arrange
    mockExecute.mockResolvedValueOnce('removed');
    mockExecute.mockResolvedValueOnce('11.16.0');
    mockExecute.mockRejectedValueOnce(new Error('Command failed: EACCES'));

    // Act
    const promise = installUpdate();

    // Assert
    await expect(promise).rejects.toThrow('Command failed: EACCES');
  });

  it('should_proceed_when_uninstall_fails', async () => {
    // Arrange
    mockExecute.mockRejectedValueOnce(new Error('not installed'));
    mockExecute.mockResolvedValue('11.16.0');

    // Act
    const promise = installUpdate();

    // Assert
    await expect(promise).resolves.toBeUndefined();
    expect(mockExecute).toHaveBeenNthCalledWith(3, INSTALL_UPDATE_COMMAND_ALLOW_SCRIPTS);
  });

  it('should_repair_via_postinstall_when_binary_verification_initially_fails', async () => {
    // Arrange
    mockExecute.mockResolvedValueOnce('removed');
    mockExecute.mockResolvedValueOnce('11.16.0');
    mockExecute.mockResolvedValueOnce('installed');
    mockExecute.mockRejectedValueOnce(new Error('postinstall stub'));
    mockExecute.mockResolvedValueOnce('repaired');
    mockExecute.mockResolvedValueOnce('opencode v2.6.7');

    // Act
    const promise = installUpdate();

    // Assert
    await expect(promise).resolves.toBeUndefined();
    expect(mockExecute).toHaveBeenNthCalledWith(5, POSTINSTALL_REPAIR_COMMAND);
    expect(mockExecute).toHaveBeenNthCalledWith(6, VERSION_CHECK_COMMAND);
  });

  it('should_throw_update_prefix_when_binary_stays_broken_after_repair', async () => {
    // Arrange
    mockExecute.mockResolvedValueOnce('removed');
    mockExecute.mockResolvedValueOnce('11.16.0');
    mockExecute.mockResolvedValueOnce('installed');
    mockExecute.mockRejectedValueOnce(new Error('postinstall stub'));
    mockExecute.mockRejectedValueOnce(new Error('repair failed'));
    mockExecute.mockRejectedValueOnce(new Error('postinstall stub'));

    // Act
    const promise = installUpdate();

    // Assert
    await expect(promise).rejects.toThrow(
      'Update failed: opencode --version failed after install',
    );
    await expect(promise).rejects.toThrow('postinstall repair failed: repair failed');
  });
});

describe('getInstalledVersion', () => {
  it('should_return_version_when_probe_succeeds', async () => {
    // Arrange
    mockExecute.mockResolvedValue('opencode v2.0.27');

    // Act
    const version = await getInstalledVersion();

    // Assert
    expect(version).toBe('2.0.27');
  });

  it('should_return_null_when_unparseable', async () => {
    // Arrange
    mockExecute.mockResolvedValue('no version here');

    // Act
    const version = await getInstalledVersion();

    // Assert
    expect(version).toBeNull();
  });

  it('should_return_null_when_probe_rejects', async () => {
    // Arrange
    mockExecute.mockRejectedValue(new Error('not found'));

    // Act
    const version = await getInstalledVersion();

    // Assert
    expect(version).toBeNull();
  });
});
