// Copy buttons: each copies the text of the element its data-copy names.
for (const button of document.querySelectorAll("button[data-copy]")) {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = "Copy"), 1500);
  });
}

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
