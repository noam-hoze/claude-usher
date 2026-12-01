// Claude Anchor: click the icon in a window -> Claude's tab group always lives there.
// Claude in Chrome titles its group "<status emoji> <name>", where the name is "Claude"
// or the session's title (e.g. "✅ Claude", "⌛ Set the redesign..."). The status emoji
// is the only part that is always Claude's, so match on it, or on a bare "Claude".
const CLAUDE_GROUP = /^(?:(?:✅|⌛|⏳)️?\s|claude$)/iu;

async function getAnchor() {
  const { anchor } = await chrome.storage.local.get("anchor");
  if (anchor == null) return null;
  try { await chrome.windows.get(anchor); return anchor; }
  catch { await chrome.storage.local.remove("anchor"); return null; } // window closed
}

async function refreshBadges() {
  const anchor = await getAnchor();
  for (const tab of await chrome.tabs.query({})) {
    const on = tab.windowId === anchor;
    chrome.action.setBadgeText({ tabId: tab.id, text: on ? "⚓" : "" });
    chrome.action.setTitle({ tabId: tab.id,
      title: on ? "Claude Anchor: Claude works in THIS window" : "Claude Anchor: click to move Claude here" });
  }
  chrome.action.setBadgeBackgroundColor({ color: "#d97757" });
}

async function pullGroup(groupId) {
  if (groupId == null || groupId < 0) return;
  const anchor = await getAnchor();
  if (anchor == null) return;
  let group;
  try { group = await chrome.tabGroups.get(groupId); } catch { return; }
  if (group.windowId === anchor || !CLAUDE_GROUP.test((group.title || "").trim())) return;
  try {
    await chrome.tabGroups.move(groupId, { windowId: anchor, index: -1 }); // tab IDs are kept
    refreshBadges();
  } catch (e) { console.warn("Claude Anchor: move failed", e); }
}

async function pullAll() {
  for (const g of await chrome.tabGroups.query({})) await pullGroup(g.id);
}

chrome.action.onClicked.addListener(async (tab) => {
  await chrome.storage.local.set({ anchor: tab.windowId });
  await refreshBadges();
  await pullAll();
});

chrome.tabGroups.onCreated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onUpdated.addListener((g) => pullGroup(g.id)); // title often set after create
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if ("groupId" in info) pullGroup(info.groupId);
});
chrome.tabs.onCreated.addListener((tab) => { pullGroup(tab.groupId); refreshBadges(); });
chrome.tabs.onAttached.addListener(refreshBadges);
chrome.windows.onRemoved.addListener(refreshBadges);
chrome.runtime.onStartup.addListener(refreshBadges);
chrome.runtime.onInstalled.addListener(refreshBadges);
