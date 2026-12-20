# Security Policy

## Key handling

- SummonDesk never ships with an API key and never sends your key anywhere except the endpoint you configure in Settings.
- Keys are stored locally, OS-encrypted via Electron `safeStorage` when available; otherwise in a local file with `0600` permissions (the UI reports which mode is active via state).
- The renderer is sandboxed (context isolation, no Node integration) and never receives the key — only a masked hint.
- Endpoints must be HTTPS, except HTTP on localhost for local models.

## Reporting

Found a vulnerability? Open a private security advisory on GitHub (once published) or contact the maintainer. Never include a real API key in a report — rotate it first if it was exposed.
