import {
  DEBUG_COPY_LABEL,
  DEBUG_HINT,
  DEBUG_TITLE,
} from '../../config/debug';
import { createContainer } from './container';

/**
 * Build the developer-only diagnostics view: heading, hint, scrollable command
 * output and a Copy action. Copy reads the live `<pre>` text at click time.
 */
export function createDebugDisplay(output: string): HTMLElement {
  const wrapper = createContainer('opencode-debug');

  const heading = document.createElement('h3');
  heading.className = 'opencode-debug-heading';
  heading.textContent = DEBUG_TITLE;
  wrapper.appendChild(heading);

  const hint = document.createElement('p');
  hint.className = 'opencode-debug-hint';
  hint.textContent = DEBUG_HINT;
  wrapper.appendChild(hint);

  const pre = document.createElement('pre');
  pre.className = 'opencode-debug-log';
  pre.textContent = output;
  wrapper.appendChild(pre);

  const buttonRow = document.createElement('div');
  buttonRow.className = 'opencode-debug-actions';

  const copyBtn = document.createElement('button');
  copyBtn.textContent = DEBUG_COPY_LABEL;
  copyBtn.className = 'opencode-btn opencode-debug-copy';
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(pre.textContent ?? '');
  });
  buttonRow.appendChild(copyBtn);

  wrapper.appendChild(buttonRow);

  return wrapper;
}
