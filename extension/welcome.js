// Download button: the skill is fetched from the repo, so it is always the current one.
const SKILL = "noam-hoze/claude-usher/main/plugin/skills/claude-usher/SKILL.md";
document.getElementById("download").addEventListener("click", async () => {
  try {
    const response = await fetch(`https://raw.githubusercontent.com/${SKILL}`);
    if (!response.ok) throw new Error(response.statusText);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = "SKILL.md";
    link.click();
    URL.revokeObjectURL(link.href);
  } catch {
    window.open(`https://github.com/${SKILL.replace("/main/", "/blob/main/")}`); // offline or blocked
  }
});

// Headline: the label of the window this page is open in.
(async () => {
  const win = await chrome.windows.getCurrent();
  const { labels = {} } = await chrome.storage.session.get("labels");
  const label = labels[win.id];
  if (label == null) return;
  const b = document.createElement("b");
  b.textContent = label;
  document.getElementById("window").replaceChildren("This is window ", b);
})();
