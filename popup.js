const paper = document.getElementById("paper");
const save = document.getElementById("save");
const status = document.getElementById("status");
paper.value = localStorage.getItem("paper") || "window";
save.onclick = async () => {
  localStorage.setItem("paper", paper.value);
  save.disabled = true;
  status.textContent = "Making your PDF...";
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const { error } = await chrome.runtime.sendMessage({ tab, paper: paper.value });
  status.textContent = error ? "Could not save: " + error : "Saved.";
  save.disabled = false;
};
