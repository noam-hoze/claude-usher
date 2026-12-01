// Claude Usher
// Every Chrome window gets a number, shown on the extension's icon. A Claude in Chrome
// chat sends its own tab group to window N by opening SIGNAL_BASE#window=N in one of its
// tabs. A chat that names no window is left wherever Claude in Chrome put it.
// Clicking the icon opens the welcome page.

// Claude can only open https:// addresses, so the "go to window N" message is a page
// address. claude.ai is used because every Claude user can load it; the part after #
// never leaves the browser. (claude.ai/ redirects to claude.ai/new and keeps the #.)
const SIGNAL_BASE = "https://claude.ai/new";
const SIGNAL = /^https:\/\/claude\.ai\/(?:new)?#window=(\d+)$/;

// Event handlers overlap; run storage read-modify-writes one at a time.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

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
  const numbers = await getNumbers();
  for (const tab of await chrome.tabs.query({})) {
    const n = numbers[tab.windowId];
    if (n == null) continue; // popup / app window
    chrome.action.setBadgeText({ tabId: tab.id, text: String(n) });
    chrome.action.setTitle({ tabId: tab.id, title: `Claude Usher: this is window ${n}` });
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

// A tab opened SIGNAL_BASE#window=N: send its group to window N and keep it there.
// The answer is written back into the address so the chat can read it.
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

// The welcome page explains the numbers and how to teach Claude to use them.
const openWelcome = () => chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") });

chrome.action.onClicked.addListener(openWelcome);
chrome.tabGroups.onCreated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onUpdated.addListener((g) => pullGroup(g.id));
chrome.tabGroups.onRemoved.addListener((g) => setAssigned(g.id, null));
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if ("groupId" in info) pullGroup(info.groupId);
  if (info.status) refreshBadges(); // Chrome clears a tab's badge when it navigates
  const signal = info.url && SIGNAL.exec(info.url);
  if (signal) onSignal(tab, Number(signal[1]));
});
chrome.tabs.onCreated.addListener(refreshBadges);
chrome.tabs.onAttached.addListener(refreshBadges);
chrome.windows.onCreated.addListener(refreshBadges);
chrome.windows.onRemoved.addListener(refreshBadges);
chrome.runtime.onStartup.addListener(refreshBadges);
chrome.runtime.onInstalled.addListener(({ reason }) => {
  refreshBadges();
  if (reason === "install") openWelcome();
});
