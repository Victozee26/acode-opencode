import { describe, it, expect, vi } from 'vitest';
import { createDebugDisplay } from '../../src/ui/components';
import {
  DEBUG_COPY_LABEL,
  DEBUG_HINT,
  DEBUG_RUN_AGAIN_LABEL,
  DEBUG_TITLE,
} from '../../src/config/debug';

describe('createDebugDisplay', () => {
  it('should_render_title_hint_and_output', () => {
    // Act
    const el = createDebugDisplay('diagnostic output', vi.fn());

    // Assert
    expect(el.querySelector('.opencode-debug-heading')!.textContent).toBe(DEBUG_TITLE);
    expect(el.querySelector('.opencode-debug-hint')!.textContent).toBe(DEBUG_HINT);
    expect(el.querySelector('.opencode-debug-log')!.textContent).toBe('diagnostic output');
  });

  it('should_copy_live_output_when_copy_clicked', () => {
    // Arrange
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const el = createDebugDisplay('copy me', vi.fn());

    // Act
    (el.querySelector('.opencode-debug-copy') as HTMLButtonElement).click();

    // Assert
    expect(writeText).toHaveBeenCalledWith('copy me');
  });

  it('should_call_onRunAgain_when_rerun_clicked', () => {
    // Arrange
    const onRunAgain = vi.fn();
    const el = createDebugDisplay('out', onRunAgain);

    // Act
    (el.querySelector('.opencode-debug-rerun') as HTMLButtonElement).click();

    // Assert
    expect(onRunAgain).toHaveBeenCalledTimes(1);
  });

  it('should_use_expected_button_labels', () => {
    // Act
    const el = createDebugDisplay('out', vi.fn());

    // Assert
    expect(el.querySelector('.opencode-debug-copy')!.textContent).toBe(DEBUG_COPY_LABEL);
    expect(el.querySelector('.opencode-debug-rerun')!.textContent).toBe(DEBUG_RUN_AGAIN_LABEL);
  });
});
