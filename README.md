# SummonDesk

**SummonDesk — original desktop AI assistant popover: press one shortcut, ask, get back to work. Bring your own API key, history stays local, EN/HI/MR.**

[![CI](https://github.com/mishraak247/summon-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/mishraak247/summon-desk/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.1.0-informational.svg)](CHANGELOG.md)

![SummonDesk demo](assets/demo.svg)

> Status: v0.1.0 MVP, not yet published to GitHub. Windows/macOS/Linux via Electron; needs a real desktop test before release claims.

## Why

AI chat usually means finding a browser tab, signing in, and losing your place. SummonDesk is a small always-on-top popover summoned with **Ctrl/Cmd + Shift + Space**, with local conversation history and quick actions (summarize, rewrite, explain, translate, code review).

## Privacy by design

- **Bring your own key.** No account, no bundled key, no telemetry.
- The key is entered in Settings, stored locally (OS-encrypted via Electron `safeStorage` when available), and used **only** in the main process for the endpoint **you** configure.
- The sandboxed renderer never receives the key — only a masked hint like `••••5678`.
- Endpoints must be HTTPS, except `http://localhost` for local models (e.g. Ollama-style OpenAI-compatible servers).
- History is stored in a local JSON file in the app's user-data folder. Nothing is uploaded by SummonDesk itself; your prompts go only to your chosen provider.

## Quickstart

```bash
npm install
npm start
```

Then open Settings (⚙), paste your API key, confirm endpoint/model, and save. Press **Ctrl/Cmd + Shift + Space** anywhere to show/hide.

Run tests (no Electron download needed):

```bash
npm test
# 7 tests: settings, endpoint safety, history, templates, provider, i18n parity
```

## Features

- Global shortcut popover, tray icon, hide-on-blur, Esc to hide
- Chat with any OpenAI-compatible `/chat/completions` endpoint
- Local history with search, quick-action prompt templates
- English / हिन्दी / मराठी UI, light/dark/system theme
- Sandboxed renderer: context isolation, no Node integration, strict CSP

## Roadmap

- Streaming responses
- Screenshot / selected-text context (opt-in)
- Voice input
- Packaged installers for Windows, macOS, Linux
- Export/import history

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## Licence

MIT — see [LICENSE](LICENSE). Original project by Harsh Mishra; not affiliated with any AI provider.
