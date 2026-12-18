// Only construct an open action. Never forward a supplied URL or extra parameters.
const params = new URLSearchParams(location.hash.slice(1));
const vault = params.get("vault");
const file = params.get("file");
const statusText = document.querySelector("#status");
if (vault && file && [...params].length === 2) {
  const link = document.querySelector("a");
  link.href =
    "obsidian://open?vault=" +
    encodeURIComponent(vault) +
    "&file=" +
    encodeURIComponent(file);
  link.hidden = false;
  statusText.textContent = "If Obsidian did not open, use the link below.";
  window.addEventListener("load", () => location.replace(link.href), {
    once: true
  });
} else {
  statusText.textContent = "Invalid Obsidian link.";
}
