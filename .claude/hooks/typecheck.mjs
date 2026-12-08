import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const { cwd, stop_hook_active } = JSON.parse(readFileSync(0, "utf8"));
const root = process.env.CLAUDE_PROJECT_DIR ?? cwd;
const bin = join(root, "node_modules/.bin");

// stop_hook_active: this turn was already sent back once, so let it end.
if (stop_hook_active || !existsSync(join(bin, "tsc"))) process.exit(0);

const changed = execFileSync("git", ["-C", root, "status", "--porcelain", "-uall"], {
  encoding: "utf8",
});
if (!/\.tsx?"?$/m.test(changed)) process.exit(0);

for (const [command, ...args] of [["next", "typegen"], ["tsc", "--noEmit"]]) {
  const result = spawnSync(join(bin, command), args, { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    console.error(result.stdout + result.stderr);
    process.exit(2);
  }
}
