# Claude Usher

A Chrome extension that lets you tell each Claude in Chrome chat which Chrome window to
work in.

## What it does

Every Chrome window gets a number, shown on the extension's icon. Tell a chat "use
window 2" and that chat's tab group moves to window 2 and stays there. Other chats can
use other windows.

A chat you give no number to is left alone: its tabs stay wherever Claude in Chrome put
them.

## Install

1. Open `chrome://extensions` and turn on Developer mode.
2. Click "Load unpacked" and choose this folder.

## Teaching Claude the window numbers

Claude can't talk to the extension directly, so it opens a page address with the number
in it. Add this to your Claude instructions (for Claude Code, in `CLAUDE.md`):

```
When I tell you to use a numbered Chrome window (e.g. "use window 2"), first open
https://claude.ai/new#window=2 (with my number) in a tab of your Claude in Chrome tab
group. The Claude Usher extension then moves your tab group to
that window and changes the address to #in-window=2. If it shows #no-window=2 or
#move-failed=2 instead, tell me.
```

The tab ends up on a blank new chat at claude.ai. The part of the address after `#`
never leaves the browser, so claude.ai doesn't see the number.

Window numbers are reassigned when Chrome restarts.

## Known limitation: the group appears in the wrong window first

Claude in Chrome (checked in version 1.0.109) has no way to choose the window. It always
starts a chat's tab group as a background New Tab in the Chrome window you used last, and
it accepts no setting or message that would change that. Claude Usher can therefore only
move the group after it has appeared.

**Workaround.** Click in the window you want before starting the chat. The group is
created there and nothing has to move.

**Proper fix: a feature request to Anthropic (to do).** Claude in Chrome should let the
chat or the user choose the target window when the tab group is created. That request
has not been filed yet. Once it exists, the `#window=N` page address is no longer needed.
