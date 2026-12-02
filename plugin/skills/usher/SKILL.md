---
name: usher
description: Send this chat's Claude in Chrome tabs to the Chrome window the user names, by its number or by the name they gave it. Use when the user says, for example, "use window 2", "open in 3", "use the work window" or "move your tabs to personal". Also use when a request to open or do something in the browser ends with "in NAME" or "on NAME" and NAME could be a window's name, for example "open bing in finance" or "check my mail in work". Needs Claude in Chrome and the Claude Usher Chrome extension.
---

# Working in the Chrome window the user names

The user has the Claude Usher extension installed in Chrome. It gives every Chrome window
a label, shown on the extension's icon: a number, or a name the user typed after clicking
the icon. It moves a chat's tab group to the window the chat asks for. You ask by opening
a page address; there is no other channel to the extension.

## Steps

1. Take the window's label from the user's request: the number, or the name without
   words like "the" and "window" ("the work window" is `work`). Upper and lower case
   don't matter.
   In "open bing in finance", `finance` is the window and "open bing" is the task. If
   you are not sure the word is a window, try it: the answer in step 3 tells you.
2. Open `https://claude.ai/new#window=LABEL` in a tab of your Claude in Chrome tab group,
   with the label percent-encoded (a space is `%20`). Use a new tab if your current tab
   holds a page you still need, because opening the address replaces the page in that
   tab.
3. Read the tab's address again (for example with `tabs_context_mcp`). The extension
   rewrites the end of it with the result:
   - `#in-window=LABEL`: your tab group is now in that window. Carry on with the task in
     it.
   - `#no-window=LABEL&windows=1,research,work`: no window has that label. The list is
     the labels that exist, percent-encoded. If one of them is clearly what the user
     meant (a typo, a plural, a longer or shorter form), open the address again with
     that label and tell the user which window you used. If you were only guessing
     that the word was a window and nothing in the list is close, it wasn't one: carry
     on with the request as written. Otherwise tell the user which windows there are
     and ask.
   - `#move-failed=LABEL`: Chrome refused the move, usually because a tab was being
     dragged. Open the address once more; if it fails again, tell the user.
   - `#not-in-a-group=LABEL`: the tab is not in your tab group. Open the address in a
     tab that is.
   - Still `#window=LABEL` after a few seconds: the extension did not react. Tell the
     user it seems to be missing or switched off, and continue in the current window.
4. If you opened a tab only to send the address and don't need it, reuse it for the
   user's task or close it.

## What to know

- This works only with Claude in Chrome, the user's real Chrome. If you have another
  browser, such as a built-in one, do the task in Claude in Chrome so it lands in the
  window the user named.
- Your whole tab group moves, not one tab. One chat works in one window; you cannot keep
  tabs in two windows. If the user wants two windows used at once, that takes two chats.
- The placement sticks: the extension keeps your group in that window until you ask for
  another one, even if the user renames the window. Do this once per chat, not before
  every action.
- The label only reaches the extension. The part of an address after `#` is never sent
  to claude.ai.
- Labels last until Chrome is closed. After a restart the windows are numbered again
  and the user has to name them again.
- If the user names no window, do nothing special. Your tabs stay where Claude in Chrome
  opened them.
