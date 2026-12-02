// The popup under the icon: shows this window's label and lets the user change it.
const input = document.getElementById("label");
const hint = document.getElementById("hint");
const HINT = hint.textContent;
let windowId;
let take = false; // the user agreed to take the label from another window

(async () => {
  windowId = (await chrome.windows.getCurrent()).id;
  const { labels = {} } = await chrome.storage.session.get("labels");
  input.value = labels[windowId] ?? "";
  input.select();
})();

input.addEventListener("input", () => {
  take = false;
  hint.textContent = HINT;
});

// Enter saves. The background script does the writing, one change at a time.
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { taken } = await chrome.runtime.sendMessage({ windowId, label: input.value, take });
  if (!taken) return window.close();
  take = true;
  hint.textContent = `Another window is already "${input.value.trim()}". Press Enter again ` +
    "to take it; that window gets a number instead.";
});
