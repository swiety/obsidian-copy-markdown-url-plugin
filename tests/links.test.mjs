import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { clipboardContent, validRedirector } from "../links.ts";

const settings = {
  prefix: "Obsidian: ",
  redirector: "https://example.org/open/"
};
const file = { path: "A & B/Żółć (1).md", basename: "Żółć (1)" };
const vault = "My Vault";
const block = {
  name: "^anchor-xxx-2026-12-18",
  path: "#^anchor-xxx-2026-12-18"
};
const heading = { name: "Plan dnia", path: "#Środa#Plan dnia" };
const params =
  "vault=My%20Vault&file=A%20%26%20B%2F%C5%BB%C3%B3%C5%82%C4%87%20%281%29.md";
test("full links encode subpaths within file", () => {
  assert.equal(
    clipboardContent("full", settings, vault, file, block).text,
    `[Obsidian: My Vault: Żółć (1) #^anchor-xxx-2026-12-18](obsidian://open?${params}%23%5Eanchor-xxx-2026-12-18)`
  );
  assert.equal(
    clipboardContent("full", { ...settings, prefix: "" }, vault, file).text,
    `[My Vault: Żółć (1)](obsidian://open?${params})`
  );
});
test("local links keep path separators and omit vault and prefix", () => {
  assert.equal(
    clipboardContent("local", settings, vault, file, heading).text,
    "[Żółć (1) #Plan dnia](A%20%26%20B/%C5%BB%C3%B3%C5%82%C4%87%20%281%29.md#%C5%9Aroda#Plan%20dnia)"
  );
  assert.match(
    clipboardContent("local", settings, vault, file, block).text,
    /\.md#\^anchor-xxx-2026-12-18\)$/
  );
});
test("reject unsafe or ambiguous redirector bases", () => {
  for (const url of [
    "",
    "http://example.org",
    "https://example.org/?q=",
    "https://example.org/#",
    "https://user@example.org",
    "javascript:alert(1)"
  ])
    assert.equal(validRedirector(url), false);
});
function redirect(hash) {
  const link = { hidden: true };
  let destination;
  runInNewContext(
    readFileSync(new URL("../redirect/open.js", import.meta.url), "utf8"),
    {
      window: { addEventListener: (_, callback) => callback() },
      URLSearchParams,
      location: { hash, replace: (url) => (destination = url) },
      document: { querySelector: (selector) => (selector === "a" ? link : {}) }
    }
  );
  assert.equal(link.href, destination);
  assert.equal(link.hidden, !destination);
  return destination;
}
test("HTTPS page reconstructs the open action from the fragment only", () => {
  const { text, html } = clipboardContent(
    "https",
    settings,
    vault,
    file,
    heading
  );
  const url = new URL(text);
  assert.equal(
    html,
    `<a href="${text.replace("&", "&amp;")}">Obsidian: My Vault: Żółć (1) #Plan dnia</a>`
  );
  assert.equal(url.href.split("#")[0], settings.redirector);
  const open = new URL(redirect(url.hash));
  assert.equal(open.host, "open");
  assert.equal(open.searchParams.get("vault"), vault);
  assert.equal(open.searchParams.get("file"), file.path + heading.path);
  for (const hash of [
    "#r=javascript:alert(1)",
    "#vault=a&file=b&action=new",
    "#vault=a"
  ])
    assert.equal(redirect(hash), undefined);
});

test("HTML escapes untrusted labels without Markdown backslashes", () => {
  const { html } = clipboardContent(
    "https",
    { ...settings, prefix: '<img src=x> & "test" ' },
    vault,
    { ...file, basename: "[A_B]" },
    block
  );
  assert.ok(
    html.endsWith(
      "&gt; &amp; &quot;test&quot; My Vault: [A_B] #^anchor-xxx-2026-12-18</a>"
    )
  );
  assert.ok(!html.includes("<img"));
});
