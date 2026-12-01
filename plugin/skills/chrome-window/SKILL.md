---
name: chrome-window
description: Send this chat's Claude in Chrome tabs to a numbered Chrome window. Use when the user names a Chrome window by number, for example "use window 2", "open in 3", "work in window 1" or "move your tabs to window 4". Needs the Claude Usher Chrome extension.
---

# Working in a numbered Chrome window

The user has the Claude Usher extension installed in Chrome. It gives every Chrome window
a number, shown on the extension's icon, and moves a chat's tab group to the window the
chat asks for. You ask by opening a page address; there is no other channel to the
extension.

## Steps

1. Take the window number N from the user's request.
2. Open `https://claude.ai/new#window=N` in a tab of your Claude in Chrome tab group.
   Use a new tab if your current tab holds a page you still need, because opening the
   address replaces the page in that tab.
3. Read the tab's address again (for example with `tabs_context_mcp`). The extension
   rewrites the end of it with the result:
   - `#in-window=N`: your tab group is now in window N. Carry on with the task in it.
   - `#no-window=N`: there is no window with that number. Tell the user, and ask them to
     check the number on the Claude Usher icon.
   - `#move-failed=N`: Chrome refused the move, usually because a tab was being dragged.
     Open the address once more; if it fails again, tell the user.
   - `#not-in-a-group=N`: the tab is not in your tab group. Open the address in a tab
     that is.
   - Still `#window=N` after a few seconds: the extension did not react. Tell the user it
     seems to be missing or switched off, and continue in the current window.
4. If you opened a tab only to send the address and don't need it, reuse it for the
   user's task or close it.

## What to know

- Your whole tab group moves, not one tab. One chat works in one window; you cannot keep
  tabs in two windows. If the user wants two windows used at once, that takes two chats.
- The placement sticks: the extension keeps your group in window N until you ask for
  another number, so do this once per chat, not before every action.
- The number only reaches the extension. The part of an address after `#` is never sent
  to claude.ai.
- If the user names no window, do nothing special. Your tabs stay where Claude in Chrome
  opened them.
