import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const targetLabel = `${process.platform}-${process.arch}`;

const prebuilt = path.join(root, "prebuilds", targetLabel, "tree-sitter-markdown-text.node");

if (fs.existsSync(prebuilt)) {
  process.exit(0);
}

if (typeof process.versions.bun === "string") {
  console.error(
    `tree-sitter-markdown-text: no prebuilt binary for ${targetLabel} and Bun cannot ` +
      "build it locally. Use a platform with a shipped prebuild."
  );
  process.exit(1);
}

const nodeGyp = process.env.npm_config_node_gyp;
const command = nodeGyp ? process.execPath : "node-gyp";
const args = nodeGyp ? [nodeGyp, "rebuild"] : ["rebuild"];

const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });

if (result.error) {
  console.error(`tree-sitter-markdown-text: failed to run node-gyp for ${targetLabel}: ${result.error.message}`);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(
    `tree-sitter-markdown-text: no prebuilt binary for ${targetLabel} and the local build ` +
      "failed. Install a C++ toolchain (Xcode Command Line Tools on macOS, " +
      "Visual Studio Build Tools on Windows) and run `npm rebuild tree-sitter-markdown-text`."
  );
  process.exit(result.status || 1);
}

const built = path.join(root, "build", "Release", "tree_sitter_markdown_text_binding.node");

if (!fs.existsSync(built)) {
  console.error(
    `tree-sitter-markdown-text: build reported success but ${built} is missing.`
  );
  process.exit(1);
}

// Package the freshly built binary as a prebuild so it survives `npm pack`
// (git installs build in a temp clone, then pack only ships the `files` list).
fs.mkdirSync(path.dirname(prebuilt), { recursive: true });
fs.copyFileSync(built, prebuilt);
