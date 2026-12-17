# Project Eye

An unofficial Windows desktop launcher shell for managing and starting Fortnite builds that are already installed on your PC.

## Included
- Project Eye identity and supplied emblem as the app icon
- Dark launcher UI with Build Library, Servers, and Settings
- Import a local `FortniteClient-Win64-Shipping.exe`
- Save multiple local builds and select a default build
- Launch the selected local executable with optional launch arguments
- Persist settings in the app's per-user configuration directory

## Requirements
- Windows 10/11 x64
- Node.js 20+
- Rust toolchain (stable)
- Microsoft C++ Build Tools / Visual Studio Build Tools
- WebView2 Runtime

## Run in development
```powershell
npm install
npm run tauri dev
```

## Build installer
```powershell
npm install
npm run tauri build
```
The NSIS installer is generated under `src-tauri/target/release/bundle/nsis/`.

## Importing a build
In Build Library, choose **Add Build** and paste the full path to your existing
`FortniteClient-Win64-Shipping.exe`. Project Eye does not download, host, or
include Fortnite files.

## Important implementation notes
- This is a working starter project, not a clone of every feature in the referenced repository.
- The backend screen stores a configurable endpoint only; a backend-specific API adapter still needs to be implemented for the community server you use.
- Launching is a plain local process start. This project does not bypass DRM, anti-cheat, Epic authentication, TLS/certificate checks, or platform protections.
- Use only game files and services you are authorized to access. Fortnite is a trademark of Epic Games; Project Eye is an independent community project and is not affiliated with Epic Games.

## Next integrations
A backend's authentication, news, build manifest, and server status APIs differ. Add an adapter for your chosen backend rather than assuming a universal API.


## Build the Windows `.exe` using GitHub Actions
1. Push this folder to a GitHub repository (include `.github/workflows/build-windows.yml`).
2. Open the repository's **Actions** tab.
3. Run **Build Project Eye for Windows**, or push to `main`/`master`.
4. When the workflow finishes, download the `Project-Eye-Windows-Installer` artifact.

The artifact contains the NSIS installer `.exe` generated on a Windows runner.
