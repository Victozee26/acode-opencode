import { describe, it, expect, vi } from 'vitest';
import { createDebugDisplay } from '../../src/ui/components';
import {
  DEBUG_COPY_LABEL,
  DEBUG_HINT,
  DEBUG_TITLE,
} from '../../src/config/debug';

describe('createDebugDisplay', () => {
  it('should_render_title_hint_and_output', () => {
    // Act
    const el = createDebugDisplay('diagnostic output');

    // Assert
    expect(el.querySelector('.opencode-debug-heading')!.textContent).toBe(DEBUG_TITLE);
    expect(el.querySelector('.opencode-debug-hint')!.textContent).toBe(DEBUG_HINT);
    expect(el.querySelector('.opencode-debug-log')!.textContent).toBe('diagnostic output');
  });

  it('should_copy_live_output_when_copy_clicked', () => {
    // Arrange
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const el = createDebugDisplay('copy me');

    // Act
    (el.querySelector('.opencode-debug-copy') as HTMLButtonElement).click();

    // Assert
    expect(writeText).toHaveBeenCalledWith('copy me');
  });

  it('should_use_expected_button_label', () => {
    // Act
    const el = createDebugDisplay('out');

    // Assert
    expect(el.querySelector('.opencode-debug-copy')!.textContent).toBe(DEBUG_COPY_LABEL);
    expect(el.querySelector('.opencode-debug-rerun')).toBeNull();
  });
});
