import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const { tool_name, tool_input, cwd } = JSON.parse(readFileSync(0, "utf8"));

function block(reason) {
  console.error(reason);
  process.exit(2);
}

function git(dir, ...args) {
  try {
    return execFileSync("git", ["-C", dir, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function checkFile(path) {
  const name = basename(path);
  if (name.startsWith(".env") && name !== ".env.example") {
    block(`Blocked: ${name} holds secrets. Ask the user to edit it.`);
  }
  if (
    basename(dirname(path)) === "migrations" &&
    git(dirname(path), "cat-file", "-e", `HEAD:./${name}`) !== null
  ) {
    block(`Blocked: ${name} is a committed migration. Add a new migration instead.`);
  }
}

function checkCommand(command) {
  for (const part of command.split(/&&|\|\||[;|\n]/)) {
    const push = part.match(/\bgit((?:\s+-[Cc]\s+\S+)*)\s+push\b(.*)/);
    if (!push) continue;
    const dir = resolve(cwd, push[1].match(/-C\s+(\S+)/)?.[1] ?? ".");
    const args = push[2].replace(/["']/g, "").trim().split(/\s+/).filter(Boolean);
    const [, ...refs] = args.filter((arg) => !arg.startsWith("-"));
    const targets = (refs.length ? refs : ["HEAD"]).map((ref) => {
      const target = ref.split(":").pop().replace(/^\+/, "").replace(/^refs\/heads\//, "");
      return target === "HEAD" ? git(dir, "branch", "--show-current") : target;
    });
    if (
      args.includes("--all") ||
      args.includes("--mirror") ||
      targets.some((target) => ["main", "master", "staging"].includes(target))
    ) {
      block("Blocked: pushing to a protected branch. Push your branch and open a pull request.");
    }
  }
}

if (tool_name === "Bash") checkCommand(tool_input.command ?? "");
else if (tool_input.file_path) checkFile(resolve(cwd, tool_input.file_path));
