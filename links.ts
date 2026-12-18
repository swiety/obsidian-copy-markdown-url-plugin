export type Mode = "full" | "local" | "https";
export interface Settings {
  prefix: string;
  redirector: string;
}

export interface Target {
  name: string;
  path: string;
}

function encode(value: string) {
  return encodeURIComponent(value)
    .replaceAll("(", "%28")
    .replaceAll(")", "%29");
}

export function validRedirector(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !/[?#]/.test(value)
    );
  } catch {
    return false;
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function clipboardContent(
  mode: Mode,
  settings: Settings,
  vault: string,
  file: { path: string; basename: string },
  target?: Target
): { text: string; html?: string } {
  const title =
    (mode === "local" ? "" : settings.prefix + vault + ": ") +
    file.basename +
    (target ? " #" + target.name : "");
  const subpath = target?.path ?? "";
  let url: string;
  if (mode === "local") {
    url =
      file.path.split("/").map(encode).join("/") +
      subpath
        .split("#")
        .map((part) => encode(part).replace(/^%5E/, "^"))
        .join("#");
  } else {
    const params =
      "vault=" + encode(vault) + "&file=" + encode(file.path + subpath);
    if (mode === "https") {
      if (!validRedirector(settings.redirector))
        throw new Error("Invalid redirector URL");
      url =
        new URL(settings.redirector).href
          .replaceAll("(", "%28")
          .replaceAll(")", "%29") +
        "#" +
        params;
    } else {
      url = "obsidian://open?" + params;
    }
  }
  if (mode === "https") {
    return {
      text: url,
      html: `<a href="${escapeHtml(url)}">${escapeHtml(title)}</a>`
    };
  }
  const label = title.replace(/[\\[\]*_`]/g, "\\$&");
  return { text: `[${label}](${url})` };
}
