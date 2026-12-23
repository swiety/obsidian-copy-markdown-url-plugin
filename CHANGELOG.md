# Changelog

## 1.0.2

* Find both settings in Obsidian search from 1.13 onward. Older versions retain the existing settings form.
* Assign your own shortcut in **Settings → Hotkeys**. The previous default has been removed to avoid conflicts. Command IDs and saved settings are unchanged.
* Report copy failures from menu and picker actions and link to the public GitHub author profile.
* Add dependency checks, ClamAV scanning and GitHub build provenance to the release workflow.

## 1.0.1

### Changed

* **Copy HTTPS link** now copies a labeled HTML link for rich text editors and a plain HTTPS URL for text fields. If the clipboard rejects HTML, the plugin copies the URL alone. Full Obsidian and local links still use Markdown.

## 0.1.0

### Added

* Copy Markdown links to headings and named blocks such as `^anchor-xxx` from the editor context menu.
* Right-click a heading in Outline to link to it directly. Search for headings and named blocks from Outline or the command palette.
* Copy local Markdown links for use within the same vault. Their labels omit the prefix and vault name.
* Copy HTTPS links through an optional [self-hosted redirect page](README.md#optional-https-links). The page reads the vault and file from the URL fragment, keeping them out of the HTTP request.
* Configure the label prefix for full and HTTPS links. The default is `Obsidian: `, including the trailing space.
* Distinguish repeated headings by their parent headings. If the target remains ambiguous, the plugin suggests using a named block.

### Changed

* Full links now include the prefix and vault name in the label. For example,  `[Meeting]` becomes `[Obsidian: Work: Meeting]`. Links to headings and blocks also include the target, such as `#Agenda` or `#^anchor-xxx`.
* Markdown labels and URLs now escape special characters such as square brackets in titles and parentheses in paths.

## 0.0.1

### Initial release

* Copied a Markdown link to the active note from the command palette or with the default shortcut (`⌘ Ctrl ⌥ C` on macOS).
* Added **Copy Markdown URL** to the file context menu.
* Used the file name without its extension as the label and included the encoded vault name and full vault-relative file path in the Obsidian URI, for example `[Meeting](obsidian://open?vault=Work&file=Notes%2FMeeting.md)`.
* Displayed a notice after copying, when no file was active, or when clipboard access failed.
