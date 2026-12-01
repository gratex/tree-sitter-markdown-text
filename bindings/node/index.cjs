"use strict";

const { existsSync, readFileSync } = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "..");

const prebuilt = path.join(
  root,
  "prebuilds",
  `${process.platform}-${process.arch}`,
  "tree-sitter-markdown-text.node"
);

function loadBinding() {
  const candidates = [
    prebuilt,
    path.join(root, "build", "Release", "tree_sitter_markdown_text_binding.node"),
  ];
  for (const file of candidates) {
    if (existsSync(file)) {
      return require(file);
    }
  }
  throw new Error(
    `tree-sitter-markdown-text: no binary for ${process.platform}-${process.arch}. ` +
      "Run `npm rebuild tree-sitter-markdown-text` with a C++ toolchain installed " +
      "(Xcode Command Line Tools on macOS, Visual Studio Build Tools on Windows)."
  );
}

const binding = typeof process.versions.bun === "string"
  ? require(prebuilt)
  : loadBinding();

try {
  binding.nodeTypeInfo = require(path.join(root, "src", "node-types.json"));
} catch { }

const queries = [
  ["HIGHLIGHTS_QUERY", "queries/highlights.scm"],
  ["INJECTIONS_QUERY", "queries/injections.scm"],
  ["LOCALS_QUERY", "queries/locals.scm"],
  ["TAGS_QUERY", "queries/tags.scm"],
];

for (const [prop, rel] of queries) {
  Object.defineProperty(binding, prop, {
    configurable: true,
    enumerable: true,
    get() {
      delete binding[prop];
      try {
        binding[prop] = readFileSync(path.join(root, rel), "utf8");
      } catch { }
      return binding[prop];
    }
  });
}

module.exports = binding;
