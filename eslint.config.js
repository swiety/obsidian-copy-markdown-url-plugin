import obsidian from "eslint-plugin-obsidianmd";
import globals from "globals";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";

export default [
  { ignores: ["main.js"] },
  {
    files: ["**/*.ts"],
    languageOptions: { parserOptions: { project: "./tsconfig.json" } },
    plugins: { obsidianmd: obsidian },
    rules: {
      "@typescript-eslint/no-misused-promises": "error",
      "obsidianmd/commands/no-default-hotkeys": "error",
      "obsidianmd/settings-tab/prefer-setting-definitions": "error"
    }
  },
  {
    files: ["**/*.{js,mjs,cjs,ts}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      parser: tsParser,
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    plugins: {
      "@typescript-eslint": tseslint
    },
    rules: {}
  }
];

