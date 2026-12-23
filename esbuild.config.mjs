import { readFileSync } from "node:fs";
import esbuild from "esbuild";
import { builtinModules as builtins } from "node:module";
import process from "process";

const isProd = process.argv[2] === "production";

const options = {
  entryPoints: ["main.ts"],
  bundle: true,
  banner: { js: `/*!\n${readFileSync("LICENSE", "utf8")}*/` },
  external: ["obsidian", "electron", ...builtins],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: isProd ? false : "inline",
  minify: isProd,
  treeShaking: true,
  outfile: "main.js"
};

if (isProd) {
  await esbuild.build(options);
} else {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log("Watching for changes...");
}

