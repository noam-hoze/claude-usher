# Claude Usher

A Chrome extension that lets you tell each Claude in Chrome chat which Chrome window to
work in.

Every Chrome window gets a number, shown on the extension's icon. Say "use window 2" in
a chat and that chat's tab group moves to window 2 and stays there. Another chat can use
window 3. A chat you give no number to is left wherever Claude in Chrome opened it.

## Install

**1. Add the extension to Chrome.** Open `chrome://extensions`, turn on Developer mode,
click "Load unpacked" and choose the `extension` folder of this repo. A welcome page
opens with the next step; clicking the extension's icon opens it again.

**2. Teach Claude, once.** The skill is one file,
[`SKILL.md`](plugin/skills/chrome-window/SKILL.md).

- The Claude app (chats, projects and the Code tab): download the skill with the button
  on the welcome page, or from the link above. In Claude, open **Plugins**, choose
  **Upload a plugin** and add the file.

- Claude Code in a terminal: run these two commands in a session.

  ```
  /plugin marketplace add noam-hoze/claude-usher
  /plugin install usher@claude-usher
  ```

- Without installing anything: paste the instruction from the welcome page into a chat.
  It lasts for that chat only.

**3. Use it.** Say "use window 2" in a chat.

## How it works

Claude can't talk to the extension directly. The only thing a chat can do that the
extension can see is open a web address, so the chat opens
`https://claude.ai/new#window=2` in one of its tabs. The extension sees that address,
moves the tab's group to window 2, and rewrites the end of the address to `#in-window=2`
(or `#no-window=2`, `#move-failed=2`) so the chat can read the result. The part after
`#` never leaves the browser.

One chat works in one window: Chrome keeps a tab group in a single window, and Claude in
Chrome only lets a chat use tabs in its own group. Separate windows take separate chats.

Window numbers are handed out again when Chrome restarts.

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

## Repo layout

- `extension/` is the Chrome extension.
- `plugin/` is the Claude Code plugin. The skill itself is
  `plugin/skills/chrome-window/SKILL.md`.

## License

MIT. Claude Usher is an independent project and is not affiliated with Anthropic.
