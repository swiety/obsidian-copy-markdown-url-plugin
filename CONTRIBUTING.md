# Contributing

Use Node.js 24 and run `npm ci`, `npm test` and `npm run build`. The build runs ESLint and TypeScript before bundling. Use `npm run dev` for watch mode.

Open a pull request with a short description, regression tests and the Obsidian versions you tested. Use a disposable vault. Check the command palette, editor, file menu and Outline with notes, duplicate headings and named blocks. Check rich and plain text paste, clipboard denial and custom shortcuts. Verify settings persistence on both sides of Obsidian 1.13. Keep private vault names out of examples.

## Releases

Update the manifest, package, lockfile, versions map and changelog together. Run the workflow manually to check the build and scan without publishing. Pushing a matching numeric tag such as `1.0.2` triggers publication. Only tag a reviewed commit.

The scan job updates ClamAV signatures and checks the two packaged files. If it fails, inspect the logs and resolve the detection or update failure before retrying. The release job verifies GitHub attestations against the tagged commit before publishing. To check a downloaded release, run the following for both files.

```sh
gh attestation verify main.js --repo swiety/obsidian-copy-markdown-url-plugin
gh attestation verify manifest.json --repo swiety/obsidian-copy-markdown-url-plugin
```
