// Copy buttons: each copies the text of the element its data-copy names.
for (const button of document.querySelectorAll("button[data-copy]")) {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = "Copy"), 1500);
  });
}

// Download button: the skill is fetched from the repo, so it is always the current one.
const SKILL = "noam-hoze/claude-usher/main/plugin/skills/chrome-window/SKILL.md";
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

// Headline: the number of the window this page is open in.
(async () => {
  const win = await chrome.windows.getCurrent();
  const { numbers = {} } = await chrome.storage.session.get("numbers");
  const n = numbers[win.id];
  if (n == null) return;
  const b = document.createElement("b");
  b.textContent = n;
  document.getElementById("window").replaceChildren("This is window ", b);
})();
