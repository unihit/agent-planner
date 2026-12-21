// Runs `node --check` on the app's browser scripts (see AGENTS.md "수정 후 필수 검증").
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TARGETS = ["js/app.js", "js/api.js", "js/stats.js", "js/dev-seed.js", "sw.js"];

let failed = false;
for (const target of TARGETS) {
  const result = spawnSync(process.execPath, ["--check", path.join(ROOT, target)], {
    stdio: "inherit",
  });
  if (result.status === 0) {
    console.log(`ok   ${target}`);
  } else {
    failed = true;
    console.error(`FAIL ${target}`);
  }
}

process.exit(failed ? 1 : 0);
