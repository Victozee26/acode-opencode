// Debug-mode diagnostics: shell probes run without installing or starting
// OpenCode, with copyable output for troubleshooting.
export const DEBUG_COMMAND_TIMEOUT = 15000;

export const DEBUG_TITLE = 'Debug diagnostics';
export const DEBUG_HINT =
  'No OpenCode install or server commands were run. Copy this output for troubleshooting.';
export const DEBUG_COPY_LABEL = 'Copy';
export const DEBUG_RUN_AGAIN_LABEL = 'Run again';
export const DEBUG_NO_OUTPUT = '(no output)';
export const DEBUG_TIMED_OUT = '(timed out)';

// Every probe is wrapped in `sh -c '...'`. Acode's Executor passes the command
// string through the host Android shell before Alpine, so shell features
// (`$(...)`, loops, quotes) must be protected from host-shell expansion and
// evaluated inside Alpine instead.
export const DEBUG_COMMANDS = [
  {
    label: 'System',
    command: `sh -c 'echo "pwd: $(pwd)"; echo "uname: $(uname -a)"; echo "id: $(id)"; echo "HOME: $HOME"; echo "PREFIX: $PREFIX"; echo "PATH: $PATH"'`,
  },
  {
    label: 'Binaries',
    command:
      `sh -c 'for c in node npm opencode; do printf "%s: " "$c"; command -v "$c" || echo "NOT FOUND"; done; true'`,
  },
  {
    label: 'Versions',
    command:
      `sh -c 'echo "node: $(node -v 2>&1)"; echo "npm: $(npm -v 2>&1)"; echo "opencode: $(opencode --version 2>&1)"'`,
  },
  {
    label: 'npm config',
    command:
      `sh -c 'echo "prefix: $(npm prefix -g 2>&1)"; echo "root: $(npm root -g 2>&1)"; echo "ignore-scripts: $(npm config get ignore-scripts 2>&1)"; echo "omit: $(npm config get omit 2>&1)"; echo "foreground-scripts: $(npm config get foreground-scripts 2>&1)"; echo "allow-scripts: $(npm config get allow-scripts 2>&1)"'`,
  },
  {
    label: 'Package files',
    command:
      `sh -c 'root="$(npm root -g 2>/dev/null)"; prefix="$(npm prefix -g 2>/dev/null)"; echo "global root: $root"; echo "global prefix: $prefix"; echo "--- @opencode"; ls -la "$root/@opencode" 2>&1; echo "--- cli package"; ls -la "$root/@opencode/cli" 2>&1; echo "--- cli bin"; ls -la "$root/@opencode/cli/bin" 2>&1; echo "--- prefix bin"; ls -la "$prefix/bin/opencode" "$prefix/bin/opencode2" 2>&1; echo "--- binary bytes"; wc -c "$root/@opencode/cli/bin/opencode.exe" 2>&1; true'`,
  },
  {
    label: 'Global packages',
    command: `sh -c 'npm ls -g --depth=0 2>&1; true'`,
  },
] as const;
