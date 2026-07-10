# Better Terminal

Better Terminal gives you a simple Bash terminal in the Home Assistant sidebar with clipboard controls that work well on desktop and mobile.

## First start

1. Start the app.
2. Enable **Show in sidebar** on the app's Info page.
3. Open **Better Terminal** from the sidebar.

Every browser tab starts a separate shell in `/config`.

The official Home Assistant CLI is included. Useful commands include `ha help`, `ha core check`, and `ha core restart`.

## Copy and paste

- Drag over text to select it. Better Terminal immediately tries to copy the selection.
- Click **Copy** to copy the current selection.
- Click **Paste** to insert clipboard text at the cursor.
- Click **Select & Copy All** to copy the terminal's visible output and scrollback.
- Desktop shortcuts: `Ctrl+Shift+C`, `Ctrl+Shift+V`, and `Ctrl+Shift+A`.

Your browser may ask for clipboard permission. If clipboard buttons are blocked, use the keyboard shortcuts or allow clipboard access for your Home Assistant address.

## Available folders

| Path | Purpose |
| --- | --- |
| `/config` | Home Assistant configuration; starting folder |
| `/addons` | Local apps/add-ons |
| `/share` | Shared files |
| `/media` | Home Assistant media |
| `/backup` | Backups |

Edits are live. Make a backup before changing important files, and run `ha core check` when the Home Assistant CLI is available before restarting after YAML changes.

## Options

- **theme**: Follow the device color scheme, or force dark/light.
- **font_size**: Terminal font size from 11 to 24 pixels.

Restart the app after changing an option.

## Limits

This shell is inside the Better Terminal container. It is not a shell on the Home Assistant host and does not expose Docker. This is intentional for safety.
