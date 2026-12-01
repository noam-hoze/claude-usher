# Claude Anchor

A Chrome extension that decides which Chrome window Claude in Chrome works in.

## What it does

- **Default window.** Click the extension's icon in a window. Claude's tab groups are
  moved to that window from then on. The icon shows ⚓ there.
- **Numbered windows.** Every Chrome window gets a number, shown on the icon. Tell a chat
  "use window 2" and that chat's tab group moves to window 2 and stays there. Other chats
  can use other windows.

A chat with no number goes to the default window. With no default set, nothing moves.

## Install

1. Open `chrome://extensions` and turn on Developer mode.
2. Click "Load unpacked" and choose this folder.

## Teaching Claude the window numbers

Claude can't talk to the extension directly, so it opens a page address with the number
in it. Add this to your Claude instructions (for Claude Code, in `CLAUDE.md`):

```
When I tell you to use a numbered Chrome window (e.g. "use window 2"), first open
https://noam-hoze.github.io/claude-browser-anchor/#window=2 (with my number) in a tab of
your Claude in Chrome tab group. The Claude Anchor extension then moves your tab group to
that window and changes the address to #in-window=2. If it shows #no-window=2 or
#move-failed=2 instead, tell me.
```

The part of the address after `#` never leaves the browser.

Window numbers are reassigned when Chrome restarts.
