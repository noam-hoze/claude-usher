# Claude Usher

A Chrome extension that lets you tell each Claude in Chrome chat which Chrome window to
work in.

Every Chrome window gets a number, shown on the extension's icon. Click the icon to
change the number or give the window a name. Say "set chrome to 2" or "set chrome to work"
in a chat and every tab that chat opens lands in that window. Another chat can use
another window. A chat you give no window to is left wherever Claude in Chrome opened it.

## Install

**1. Add the extension to Chrome.** Open `chrome://extensions`, turn on Developer mode,
click "Load unpacked" and choose the `extension` folder of this repo. A welcome page
opens with the next step; the "Setup guide" link under the extension's icon opens it
again.

**2. Teach Claude, once.** The skill is one file,
[`SKILL.md`](plugin/skills/usher/SKILL.md). Download it with the button on the
welcome page, or from the link above. In Claude, open **Plugins**, choose **Upload a
plugin** and add the file.

**3. Use it.** Say "set chrome to 2" or "set chrome to work" in a chat. From then on,
every tab that chat opens in Chrome lands in that window.

## Numbers and names

Click the extension's icon and type a number or a name for that window, then press
Enter. Leave the field empty to get an automatic number back.

- If another window already has that number or name, you are asked first. If you take
  it, the other window gets an automatic number.
- Names can be in any language, up to 20 characters. Upper and lower case don't matter.
- The icon has room for four characters, so "research" shows as "rese".
- A chat's tabs stay in their window when you rename it.
- Names and numbers last until you quit Chrome. Chrome gives every window a new identity
  when it starts, so the extension can't tell which window was which. After a restart
  the windows are numbered 1, 2, 3 again.

## How it works

Claude can't talk to the extension directly. The only thing a chat can do that the
extension can see is open a web address, so the chat opens
`https://claude.ai/new#window=2` (or `#window=work`) in one of its tabs. The extension
sees that address, moves the tab's group to that window, and rewrites the end of the
address to `#in-window=2` (or `#move-failed=2`) so the chat can read the result. When no
window matches, the answer lists the ones that exist, `#no-window=wrok&windows=1,work`,
so Claude can pick the one you meant. The part after `#` never leaves the browser.

One chat works in one window: Chrome keeps a tab group in a single window, and Claude in
Chrome only lets a chat use tabs in its own group. Separate windows take separate chats.

## Known limitation: the group appears in the wrong window first

Claude in Chrome (checked in version 1.0.109) has no way to choose the window. It always
starts a chat's tab group as a background New Tab in the Chrome window you used last, and
it accepts no setting or message that would change that. Claude Usher can therefore only
move the group after it has appeared.

**Workaround.** Click in the window you want before starting the chat. The group is
created there and nothing has to move.

**Proper fix: a feature request to Anthropic (to do).** Claude in Chrome should let the
chat or the user choose the target window when the tab group is created. That request
has not been filed yet. Once it exists, the `#window=...` page address is no longer needed.

## Repo layout

- `extension/` is the Chrome extension.
- `plugin/` is the Claude Code plugin. The skill itself is
  `plugin/skills/usher/SKILL.md`.

## License

MIT. Claude Usher is an independent project and is not affiliated with Anthropic.
