// Claude Anchor
// - Click the icon in a window -> Claude's tab groups live there by default (the anchor).
// - Every window gets a number, shown on the icon. A chat can send its own tab group to
//   window N by opening SIGNAL_BASE#window=N in one of its tabs.

// Claude in Chrome titles its group "<status emoji> <name>", where the name is "Claude"
// or the session's title (e.g. "✅ Claude", "⌛ Set the redesign..."). The status emoji
// is the only part that is always Claude's, so match on it, or on a bare "Claude".
// The three emojis are the ones Claude in Chrome 1.0.109 uses: working, needs you, done.
const CLAUDE_GROUP = /^(?:(?:⌛|🔔|✅)\s*\S|claude$)/iu;

// Claude can only open https:// addresses, so the "go to window N" message is a page
// address. The part after # never leaves the browser.
const SIGNAL_BASE = "https://noam-hoze.github.io/claude-browser-anchor/";
const SIGNAL = /^https:\/\/noam-hoze\.github\.io\/claude-browser-anchor\/?#window=(\d+)$/;

// Event handlers overlap; run storage read-modify-writes one at a time.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

async function getAnchor() {
  const { anchor } = await chrome.storage.local.get("anchor");
  if (anchor == null) return null;
  try { await chrome.windows.get(anchor); return anchor; }
  catch { await chrome.storage.local.remove("anchor"); return null; } // window closed
}

// { windowId: number } for every open normal window. A window keeps its number until it
// closes; a new window takes the lowest free one. Window IDs don't survive a Chrome
// restart, so this lives in session storage.
function getNumbers() {
  return serial(async () => {
    const wins = await chrome.windows.getAll({ windowTypes: ["normal"] });
    const { numbers = {} } = await chrome.storage.session.get("numbers");
    const next = {};
    for (const w of wins) if (numbers[w.id]) next[w.id] = numbers[w.id];
    const used = new Set(Object.values(next));
    for (const w of wins.sort((a, b) => a.id - b.id)) {
      if (next[w.id]) continue;
      let n = 1;
      while (used.has(n)) n++;
      used.add(n);
      next[w.id] = n;
    }
    await chrome.storage.session.set({ numbers: next });
    return next;
  });
}

// Claude in Chrome starts a chat's group the same way every time: it opens a background
// New Tab in the last-focused window and groups it straight away. Spotting that lets us
// move the group at once, before it has a status emoji in its title.
const FRESH_MS = 3000;
const freshTabs = new Map(); // tabId -> time a background New Tab was created

function noteNewTab(tab) {
  const url = tab.pendingUrl || tab.url || "";
  if (!tab.active && url.startsWith("chrome://newtab")) freshTabs.set(tab.id, Date.now());
  for (const [id, t] of freshTabs) if (Date.now() - t > FRESH_MS) freshTabs.delete(id);
}

// Remember the group as Claude's if this tab is such a New Tab and is alone in the group.
async function noteGrouped(tabId, groupId) {
  const t = freshTabs.get(tabId);
  freshTabs.delete(tabId);
  if (groupId == null || groupId < 0 || t == null || Date.now() - t > FRESH_MS) return;
  if ((await chrome.tabs.query({ groupId })).length !== 1) return;
  await serial(async () => {
    const { claudeGroups = [] } = await chrome.storage.session.get("claudeGroups");
    if (!claudeGroups.includes(groupId)) claudeGroups.push(groupId);
    await chrome.storage.session.set({ claudeGroups });
  });
}

function forgetGroup(groupId) {
  return serial(async () => {
    const { claudeGroups = [], assigned = {} } =
      await chrome.storage.session.get(["claudeGroups", "assigned"]);
    delete assigned[groupId];
    await chrome.storage.session.set({ assigned, claudeGroups: claudeGroups.filter((g) => g !== groupId) });
  });
}

// { groupId: windowId } for groups a chat sent to a numbered window.
function setAssigned(groupId, windowId) {
  return serial(async () => {
    const { assigned = {} } = await chrome.storage.session.get("assigned");
    if (windowId == null) delete assigned[groupId];
    else assigned[groupId] = windowId;
    await chrome.storage.session.set({ assigned });
  });
}

async function refreshBadges() {
  const anchor = await getAnchor();
  const numbers = await getNumbers();
  for (const tab of await chrome.tabs.query({})) {
    const n = numbers[tab.windowId];
    if (n == null) continue; // popup / app window
    const on = tab.windowId === anchor;
    chrome.action.setBadgeText({ tabId: tab.id, text: (on ? "⚓" : "") + n });
    chrome.action.setTitle({ tabId: tab.id,
      title: `Claude Anchor: window ${n}. ` +
        (on ? "Claude works in THIS window by default" : "Click to make this Claude's default window") });
  }
  chrome.action.setBadgeBackgroundColor({ color: "#d97757" });
}

// Where a group belongs: the window its chat asked for, else the anchor if it is Claude's.
async function targetFor(group) {
  const { assigned = {}, claudeGroups = [] } =
    await chrome.storage.session.get(["assigned", "claudeGroups"]);
  const win = assigned[group.id];
  if (win != null) {
    try { await chrome.windows.get(win); return win; }
    catch { await setAssigned(group.id, null); } // that window closed
  }
  const claudes = claudeGroups.includes(group.id) || CLAUDE_GROUP.test((group.title || "").trim());
  return claudes ? getAnchor() : null;
}

async function pullGroup(groupId) {
  if (groupId == null || groupId < 0) return;
  let group;
  try { group = await chrome.tabGroups.get(groupId); } catch { return; }
  const target = await targetFor(group);
  if (target == null || group.windowId === target) return;
  try {
    await chrome.tabGroups.move(groupId, { windowId: target, index: -1 }); // tab IDs are kept
    refreshBadges();
  } catch (e) { console.warn("Claude Anchor: move failed", e); }
}

async function pullAll() {
  for (const g of await chrome.tabGroups.query({})) await pullGroup(g.id);
}

// A tab opened SIGNAL_BASE#window=N: send its group to window N and keep it there.
// The answer is written back into the address so the chat (and the page) can read it.
async function onSignal(tab, n) {
  const numbers = await getNumbers();
  const win = Object.keys(numbers).find((id) => numbers[id] === n);
  let status;
  if (tab.groupId == null || tab.groupId < 0) status = "not-in-a-group";
  else if (win == null) status = "no-window";
  else {
    await setAssigned(tab.groupId, Number(win));
    await pullGroup(tab.groupId);
    const group = await chrome.tabGroups.get(tab.groupId).catch(() => null);
    status = group && group.windowId === Number(win) ? "in-window" : "move-failed";
  }
  chrome.tabs.update(tab.id, { url: `${SIGNAL_BASE}#${status}=${n}` }).catch(() => {});
}

chrome.action.onClicked.addListener(async (tab) => {
  await chrome.storage.local.set({ anchor: tab.windowId });
  await refreshBadges();
  await pullAll();
});

chrome.tabGroups.onCreated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onUpdated.addListener((g) => pullGroup(g.id)); // title often set after create
chrome.tabGroups.onRemoved.addListener((g) => forgetGroup(g.id));
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if ("groupId" in info) noteGrouped(id, info.groupId).then(() => pullGroup(info.groupId));
  if (info.status) refreshBadges(); // Chrome clears a tab's badge when it navigates
  const signal = info.url && SIGNAL.exec(info.url);
  if (signal) onSignal(tab, Number(signal[1]));
});
chrome.tabs.onCreated.addListener((tab) => { noteNewTab(tab); pullGroup(tab.groupId); refreshBadges(); });
chrome.tabs.onAttached.addListener(refreshBadges);
chrome.windows.onCreated.addListener(refreshBadges);
chrome.windows.onRemoved.addListener(refreshBadges);
chrome.runtime.onStartup.addListener(refreshBadges);
chrome.runtime.onInstalled.addListener(refreshBadges);
