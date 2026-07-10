# Better Home Assistant Terminal

A small, polished Home Assistant app (formerly called an add-on) focused on painless copy and paste.

## Highlights

- Select text with the mouse to copy it
- **Copy**, **Paste**, and **Select & Copy All** buttons
- `Ctrl+Shift+C`, `Ctrl+Shift+V`, and `Ctrl+Shift+A` shortcuts
- Starts in `/config`
- Includes the official Home Assistant `ha` command
- Home Assistant ingress authentication; no public port is exposed
- Writable access to `/config`, `/addons`, `/share`, `/media`, and `/backup`
- Works on amd64 and aarch64 Home Assistant systems

## Install it locally

This method is best while developing:

1. Copy the `better_terminal` folder into `/addons/better_terminal` on the Home Assistant machine. Use the Samba share app, Studio Code Server app, or an SSH/SFTP connection.
2. In Home Assistant, open **Settings > Apps** (older versions call this **Add-ons**).
3. Open the app store menu and choose **Check for updates** or **Reload**.
4. Find **Better Terminal** under **Local apps**, then choose **Install**.
5. Start it and enable **Start on boot**, **Watchdog**, and **Show in sidebar**.

If the local app does not appear, enable **Advanced mode** in your Home Assistant profile and reload the app store.

## Install it from GitHub

To install this on another Home Assistant system without manually copying files:

1. Create a GitHub repository and upload everything in this folder.
2. Change the placeholder URL in `repository.yaml` to the real GitHub URL.
3. In Home Assistant, open **Settings > Apps > App store**.
4. Open the top-right menu, select **Repositories**, paste the GitHub repository URL, and save.
5. Install **Better Terminal**, start it, and enable **Show in sidebar**.

## Clipboard behavior

Clipboard access is safest through Home Assistant ingress over HTTPS. If the browser blocks clipboard access, use `Ctrl+Shift+C` and `Ctrl+Shift+V`. On a phone or tablet, the toolbar buttons are usually easiest.

## Scope and security

The terminal runs inside its own container. It can edit the mapped Home Assistant folders, but it is intentionally not given unrestricted access to the Home Assistant host operating system or Docker socket.

## Development

Run `powershell -ExecutionPolicy Bypass -File .\scripts\validate.ps1` to check the repository files and Python syntax. Build testing must be done on a machine with Docker or from Home Assistant's local app store.
