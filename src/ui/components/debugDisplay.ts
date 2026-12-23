import {
  DEBUG_COPY_LABEL,
  DEBUG_HINT,
  DEBUG_RUN_AGAIN_LABEL,
  DEBUG_TITLE,
} from '../../config/debug';
import { createContainer } from './container';

/**
 * Build the debug-mode diagnostics view: heading, hint, scrollable command
 * output and Copy / Run again actions. Copy reads the live `<pre>` text at
 * click time so it always carries the latest diagnostic output.
 */
export function createDebugDisplay(output: string, onRunAgain: () => void): HTMLElement {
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

  const rerunBtn = document.createElement('button');
  rerunBtn.textContent = DEBUG_RUN_AGAIN_LABEL;
  rerunBtn.className = 'opencode-btn opencode-debug-rerun';
  rerunBtn.addEventListener('click', onRunAgain);
  buttonRow.appendChild(rerunBtn);

  wrapper.appendChild(buttonRow);

  return wrapper;
}
