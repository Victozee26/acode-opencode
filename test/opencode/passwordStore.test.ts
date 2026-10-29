import { describe, it, expect, vi } from 'vitest';
import {
  initPasswordStore,
  saveServerPassword,
  loadServerPassword,
  clearStoredServerPassword,
  saveEnteredPassword,
  loadEnteredPassword,
  clearStoredEnteredPassword,
} from '../../src/opencode/passwordStore';
import { SECRET_KEY_SERVER_PASSWORD, SECRET_KEY_ENTERED_PASSWORD } from '../../src/config/auth';

function fakeCtx(saved: Record<string, string> = {}) {
  return {
    getSecret: vi.fn(async (key: string) => saved[key] ?? ''),
    setSecret: vi.fn(async () => {}),
  };
}

describe('passwordStore without backing', () => {
  it('should_noop_when_ctx_null', async () => {
    // Arrange
    initPasswordStore(null);

    // Act
    await saveServerPassword('pw');
    const loaded = await loadServerPassword();

    // Assert
    expect(loaded).toBeNull();
  });
});

describe('passwordStore with backing', () => {
  it('should_round_trip_server_password', async () => {
    // Arrange
    const ctx = fakeCtx();
    initPasswordStore(ctx as any);

    // Act
    await saveServerPassword('pw123');

    // Assert
    expect(ctx.setSecret).toHaveBeenCalledWith(SECRET_KEY_SERVER_PASSWORD, 'pw123');
    initPasswordStore(null);
  });

  it('should_load persisted values', async () => {
    // Arrange
    initPasswordStore(fakeCtx({ [SECRET_KEY_ENTERED_PASSWORD]: 'typed' }) as any);

    // Act
    const server = await loadServerPassword();
    const entered = await loadEnteredPassword();

    // Assert
    expect(server).toBeNull();
    expect(entered).toBe('typed');
    initPasswordStore(null);
  });

  it('should_clear_to_empty', async () => {
    // Arrange
    const ctx = fakeCtx();
    initPasswordStore(ctx as any);

    // Act
    await saveEnteredPassword('typed');
    await clearStoredEnteredPassword();
    await clearStoredServerPassword();

    // Assert
    expect(ctx.setSecret).toHaveBeenCalledWith(SECRET_KEY_ENTERED_PASSWORD, '');
    expect(ctx.setSecret).toHaveBeenCalledWith(SECRET_KEY_SERVER_PASSWORD, '');
    initPasswordStore(null);
  });

  it('should_return_null_when_backing_throws', async () => {
    // Arrange
    initPasswordStore({
      getSecret: async () => {
        throw new Error('denied');
      },
      setSecret: async () => {
        throw new Error('denied');
      },
    } as any);

    // Act
    const loaded = await loadServerPassword();
    const act = async () => {
      await saveServerPassword('pw');
    };

    // Assert
    expect(loaded).toBeNull();
    await expect(act()).resolves.toBeUndefined();
    initPasswordStore(null);
  });
});
