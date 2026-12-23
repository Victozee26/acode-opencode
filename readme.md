<div align="center" style="padding: 14px 10%;">
  <img src="https://raw.githubusercontent.com/Victozee26/acode-opencode/main/asset/opencode-wordmark-dark.png" alt="OpenCode wordmark" width="100%"/>
</div>

<div align="center">

![Version](https://img.shields.io/badge/version-0.3.2-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Acode](https://img.shields.io/badge/Acode-Compatible-orange.svg)

</div>

**Run the OpenCode AI coding agent inside Acode Editor**

[Features](#features) • [Installation](#installation) • [Requirements](#requirements) • [Build](#build) • [Contributing](#contributing)

**OpenCode AI** is an Acode plugin that launches [OpenCode](https://github.com/anomalyco/opencode) — an AI coding agent — as a background HTTP server inside Acode's built-in Alpine Linux terminal, then embeds its web UI in a full-page iframe. Instead of running OpenCode on a separate machine, this plugin runs it locally on your device and talks to it over loopback, giving you a fully self-contained AI coding workflow inside Acode.

## Screenshot

<div align="center">
  <img src="https://raw.githubusercontent.com/Victozee26/acode-opencode/main/asset/SCREENSHOT-1.png" alt="OpenCode running inside Acode" width="100%"/>
</div>

<div align="center">
  <img src="https://raw.githubusercontent.com/Victozee26/acode-opencode/main/asset/SCREENSHOT-2.png" alt="OpenCode prompt interface" width="40%"/>
</div>

## Requirements

**Node.js and npm** must be available in Acode's built-in Alpine Linux terminal, and OpenCode is installed automatically on first launch. Acode must be a recent version with Terminal and Executor API support:

```bash
apk add --no-cache nodejs npm
```

## Features

- **Local OpenCode server.** Runs OpenCode as a background HTTP server inside Acode's Alpine terminal — no external machine required.
- **Automatic install.** Detects whether OpenCode is present and installs it on demand (`npm install -g @opencode/cli`).
- **V2 ready with automatic sign-in.** V2 servers start password-protected and the embedded UI signs in on its own; V1 installs keep working, and updating migrates V1 → V2.
- **Dedicated port.** Serves on `127.0.0.1:4123`, so it never clashes with a manually started server.
- **Debug mode.** Enable **Debug mode (commands only)** in plugin settings (or tap **Run Diagnostics** in the header menu) to run only diagnostic shell commands — system, binaries, versions, npm config, and package files — and display a copyable report without installing or starting OpenCode.

## Installation

1. Open **Settings**
2. Select **Plugins**
3. Search for **"OpenCode AI"**
4. Tap **Install**
5. Restart

### Having trouble?

If the automatic install fails, reinstall cleanly in the terminal:

```sh
npm uninstall -g opencode-ai @opencode/cli
npm install -g --include=optional --foreground-scripts --ignore-scripts=false @opencode/cli
opencode --version
```

On npm 11.16.0+ also pass `--allow-scripts=@opencode/cli` before `@opencode/cli` to allow the package's postinstall script.

For diagnostics, enable **Debug mode (commands only)** in the plugin settings (or open the header menu → **Run Diagnostics**), then tap **Copy** and share the output.

### How It Works

The plugin follows a **Check → Install → Serve → Render** workflow:

| Stage               | Responsibility                                                            |
| ------------------- | ------------------------------------------------------------------------- |
| **Check**           | Verify OpenCode runs (`opencode --version`) and whether the server is up  |
| **Install**         | Install/verify OpenCode with hardened npm flags and postinstall repair    |
| **Serve**           | Start `opencode serve --port 4123 --hostname 127.0.0.1` in the background |
| **Render**          | Embed the web UI in an iframe and reactively reflect the current state    |

## Project Structure

```
src/
  main.ts               # plugin init/destroy, flow orchestration
  types.ts              # AppState enum, StateContext, ErrorInfo
  state.ts              # state machine (transition, onStateChange, reset)
  logger.ts             # leveled logging (createLogger, setLogLevel)
  error.ts              # extractErrorInfo() — normalizes unknown errors
  config/               # named constants, split by domain (debug.ts holds diagnostic probes)
  terminal/executor.ts  # thin wrapper over global Executor
  opencode/
    install.ts          # checkInstalled, installOpenCode
    server.ts           # startServer, stopServer, restartServer
    auth.ts             # per-launch password, auth_token iframe sign-in
    update.ts           # checkForUpdates, installUpdate
    health.ts           # loopback health probe via cordova.plugin.http
    diagnostics.ts      # runtime node/npm version probe
    debug.ts            # command-only debug diagnostics report
  ui/
    index.ts            # render orchestrator, one render func per state
    components/         # DOM factory functions, one file per component
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request and leave a ⭐

## Credits & Attribution

This project (the Acode OpenCode integration) is licensed under the MIT License. See the `LICENSE` file.

- OpenCode — https://github.com/anomalyco/opencode  
  Licensed under the MIT License.

## Support & Contact

- **Issues**: [GitHub Issues](https://github.com/Victozee26/acode-opencode/issues)
- **Email**: victorelijha@gmail.com

---

<div align="center">

_Happy coding ✨_

</div>
