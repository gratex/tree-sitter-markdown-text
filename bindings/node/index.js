import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../..", import.meta.url));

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
  // Support `bun build --compile` by being statically analyzable enough to find the .node file at build-time
  ? await import(`${root}/prebuilds/${process.platform}-${process.arch}/tree-sitter-markdown-text.node`)
  : loadBinding();

try {
  const nodeTypes = await import(`${root}/src/node-types.json`, { with: { type: "json" } });
  binding.nodeTypeInfo = nodeTypes.default;
} catch { }

const queries = [
  ["HIGHLIGHTS_QUERY", `${root}/queries/highlights.scm`],
  ["INJECTIONS_QUERY", `${root}/queries/injections.scm`],
  ["LOCALS_QUERY", `${root}/queries/locals.scm`],
  ["TAGS_QUERY", `${root}/queries/tags.scm`],
];

for (const [prop, path] of queries) {
  Object.defineProperty(binding, prop, {
    configurable: true,
    enumerable: true,
    get() {
      delete binding[prop];
      try {
        binding[prop] = readFileSync(path, "utf8");
      } catch { }
      return binding[prop];
    }
  });
}

export default binding;
