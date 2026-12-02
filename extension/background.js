// Claude Usher
// Every Chrome window has a label, shown on the extension's icon: a number, until the
// user clicks the icon and types another number or a name. A Claude in Chrome chat sends
// its own tab group to a window by opening SIGNAL_BASE#window=LABEL in one of its tabs.
// A chat that names no window is left wherever Claude in Chrome put it.

// Claude can only open https:// addresses, so the "go to this window" message is a page
// address. claude.ai is used because every Claude user can load it; the part after #
// never leaves the browser. (claude.ai/ redirects to claude.ai/new and keeps the #.)
const SIGNAL_BASE = "https://claude.ai/new";
const SIGNAL = /^https:\/\/claude\.ai\/(?:new)?#window=([^&]+)$/;

// Labels are compared without regard to case, and "02" is the same label as "2".
const key = (label) => {
  const s = label.trim().toLowerCase();
  return /^\d+$/.test(s) ? String(Number(s)) : s;
};

// Event handlers overlap; run storage read-modify-writes one at a time.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

// { windowId: label } for every open normal window. A window keeps its label until it
// closes or the user changes it; a window without one takes the lowest free number.
// Window IDs don't survive a Chrome restart, so this lives in session storage.
function getLabels() {
  return serial(async () => {
    const wins = await chrome.windows.getAll({ windowTypes: ["normal"] });
    const { labels = {} } = await chrome.storage.session.get("labels");
    const next = {};
    for (const w of wins) if (labels[w.id]) next[w.id] = labels[w.id];
    const used = new Set(Object.values(next).map(key));
    for (const w of wins.sort((a, b) => a.id - b.id)) {
      if (next[w.id]) continue;
      let n = 1;
      while (used.has(String(n))) n++;
      used.add(String(n));
      next[w.id] = String(n);
    }
    if (JSON.stringify(next) !== JSON.stringify(labels)) {
      await chrome.storage.session.set({ labels: next });
    }
    return next;
  });
}

// The popup's request to label a window; an empty label means "a number again". A label
// another window has is taken from it only once the user agreed (take), and that window
// then gets a number. Groups follow their window, not its label, so none of them move.
async function setLabel({ windowId, label, take }) {
  const result = await serial(async () => {
    const { labels = {} } = await chrome.storage.session.get("labels");
    const owner = Object.keys(labels).find(
      (id) => Number(id) !== windowId && key(labels[id]) === key(label));
    if (owner && !take) return { taken: true };
    if (owner) delete labels[owner];
    if (label.trim()) labels[windowId] = label.trim();
    else delete labels[windowId];
    await chrome.storage.session.set({ labels });
    return {};
  });
  await refreshBadges(); // also hands out the numbers
  return result;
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

// Show each window's label on the icon, in one tab or, given none, in every tab.
async function refreshBadges(only) {
  const labels = await getLabels();
  for (const tab of only ? [only] : await chrome.tabs.query({})) {
    const label = labels[tab.windowId];
    if (label == null) continue; // popup / app window
    const text = [...label].slice(0, 4).join(""); // all a badge has room for
    chrome.action.setBadgeText({ tabId: tab.id, text });
    chrome.action.setTitle({
      tabId: tab.id, title: `Claude Usher: this is window ${label}. Click to change.` });
  }
  chrome.action.setBadgeBackgroundColor({ color: "#d97757" });
}

// Keep a group in the window its chat asked for. Groups no chat has placed are not touched.
async function pullGroup(groupId) {
  if (groupId == null || groupId < 0) return;
  const { assigned = {} } = await chrome.storage.session.get("assigned");
  const target = assigned[groupId];
  if (target == null) return;
  let group;
  try { group = await chrome.tabGroups.get(groupId); } catch { return; }
  if (group.windowId === target) return;
  try {
    await chrome.windows.get(target);
  } catch {
    return setAssigned(groupId, null); // that window closed
  }
  try {
    await chrome.tabGroups.move(groupId, { windowId: target, index: -1 }); // tab IDs are kept
    refreshBadges();
  } catch (e) { console.warn("Claude Usher: move failed", e); }
}

// A tab opened SIGNAL_BASE#window=LABEL: send its group to that window and keep it
// there. The answer is written back into the address so the chat can read it; when no
// window has the label, the answer lists the labels there are.
async function onSignal(tab, asked) {
  const labels = await getLabels();
  let wanted;
  try { wanted = key(decodeURIComponent(asked)); } catch {} // malformed: no such window
  const win = Object.keys(labels).find((id) => key(labels[id]) === wanted);
  let status;
  if (tab.groupId == null || tab.groupId < 0) status = "not-in-a-group";
  else if (win == null) {
    status = "no-window";
    asked += `&windows=${Object.values(labels).map(encodeURIComponent).join(",")}`;
  } else {
    await setAssigned(tab.groupId, Number(win));
    await pullGroup(tab.groupId);
    const group = await chrome.tabGroups.get(tab.groupId).catch(() => null);
    status = group && group.windowId === Number(win) ? "in-window" : "move-failed";
  }
  chrome.tabs.update(tab.id, { url: `${SIGNAL_BASE}#${status}=${asked}` }).catch(() => {});
}

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  setLabel(message).then(reply);
  return true; // the reply comes later
});
chrome.tabGroups.onCreated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onUpdated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onRemoved.addListener((g) => setAssigned(g.id, null));
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if ("groupId" in info) pullGroup(info.groupId);
  if (info.status) refreshBadges(tab); // Chrome clears a tab's badge when it navigates
  const signal = info.url && SIGNAL.exec(info.url);
  if (signal) onSignal(tab, signal[1]);
});
chrome.tabs.onCreated.addListener((tab) => refreshBadges(tab));
chrome.tabs.onAttached.addListener((id, { newWindowId }) =>
  refreshBadges({ id, windowId: newWindowId }));
chrome.windows.onCreated.addListener(() => refreshBadges());
chrome.windows.onRemoved.addListener(() => refreshBadges());
chrome.runtime.onStartup.addListener(() => refreshBadges());
chrome.runtime.onInstalled.addListener(({ reason }) => {
  refreshBadges();
  if (reason === "install") chrome.tabs.create({ url: "welcome.html" });
});
