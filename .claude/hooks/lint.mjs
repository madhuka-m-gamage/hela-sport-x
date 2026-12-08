import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const { tool_input, cwd } = JSON.parse(readFileSync(0, "utf8"));
const root = process.env.CLAUDE_PROJECT_DIR ?? cwd;
const file = resolve(cwd, tool_input.file_path ?? "");
const eslint = join(root, "node_modules/.bin/eslint");

if (
  /\.(ts|tsx|js|jsx|mjs)$/.test(file) &&
  !relative(root, file).startsWith("..") &&
  existsSync(eslint)
) {
  const result = spawnSync(eslint, [file], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    console.error(result.stdout + result.stderr);
    process.exit(2);
  }
}
