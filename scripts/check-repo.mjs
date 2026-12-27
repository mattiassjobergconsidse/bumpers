/** Fails when package borders, purity rules or the ban on reference material are broken. */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const problems = [];
const files = (dir) =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir)).flatMap((name) => {
        const path = join(dir, name);
        if (name === "node_modules") return [];
        return statSync(join(root, path)).isDirectory() ? files(path) : [path];
      })
    : [];
const code = (dir) => files(dir).filter((f) => f.endsWith(".ts"));
const clean = (f) => relative(".", f).replaceAll("\\", "/");

const MAY_IMPORT = {
  "packages/format": [],
  "packages/sim": ["format"],
  "packages/rules": ["format"],
  "packages/game": ["format", "sim", "rules"],
  "packages/render": ["format"],
  "packages/audio": ["format"],
  // defineTable lives in game, so a table's index.ts needs it.
  tables: ["format", "rules", "game"],
};
for (const [dir, allowed] of Object.entries(MAY_IMPORT)) {
  for (const file of code(dir)) {
    if (file.endsWith(".test.ts")) continue;
    const text = readFileSync(join(root, file), "utf8");
    for (const [, name] of text.matchAll(/from "@bumpers\/([a-z]+)"/g)) {
      if (!allowed.includes(name)) problems.push(`${clean(file)} may not import @bumpers/${name}`);
    }
    if (dir !== "tables" && /tables\//.test(text.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ""))) {
      problems.push(`${clean(file)} mentions tables/: the engine must not know any table`);
    }
  }
}

const tableNames = readdirSync(join(root, "tables")).filter((n) => !n.startsWith("_"));
for (const file of code("packages")) {
  const text = readFileSync(join(root, file), "utf8");
  for (const name of tableNames) {
    if (text.includes(name)) problems.push(`${clean(file)} names the table "${name}"`);
  }
}

const IMPURE =
  /Math\.(random|sin|cos|tan|atan2?|pow|exp|log|hypot)\b|Date\.now|new Date|performance\.now|\b(window|document|localStorage|indexedDB)\b|\bfetch\(/;
for (const dir of [
  "packages/format",
  "packages/sim",
  "packages/rules",
  "packages/game",
  "tables",
]) {
  for (const file of code(dir)) {
    if (file.endsWith(".test.ts")) continue;
    readFileSync(join(root, file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
      .split("\n")
      .forEach((line, i) => {
        const hit = IMPURE.exec(line.replace(/\/\/.*/, ""));
        if (hit) problems.push(`${clean(file)}:${i + 1} uses ${hit[0]}`);
      });
  }
}

try {
  const tracked = execSync("git ls-files", { cwd: root, stdio: ["ignore", "pipe", "ignore"] })
    .toString()
    .split("\n");
  for (const f of tracked) {
    const hidden = /^docs\/(images|private)\//.test(f) && f !== "docs/images/README.md";
    if (hidden || /\.(rom|vpx|vpt|directb2s)$/i.test(f)) problems.push(`${f} must not be in git`);
  }
  // This list only exists on the owner's computer, since it holds the names we keep out of git.
  const list = join(root, "docs/private/banned-words.txt");
  const words = (existsSync(list) ? readFileSync(list, "utf8") : "")
    .split(/\r?\n/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w && !w.startsWith("#"));
  /** Short names can turn up inside other words, so they must stand at the start of one. */
  const holds = (text, low, w) => {
    if (w.length >= 8) return low.includes(w);
    for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) {
      const before = text[i - 1] ?? " ";
      // In "someName" the capital starts a new word.
      if (!/\p{L}/u.test(before) || /\p{Ll}\p{Lu}/u.test(before + text[i])) return true;
    }
    return false;
  };
  for (const f of tracked) {
    if (!f || !existsSync(join(root, f))) continue;
    const text = readFileSync(join(root, f), "utf8");
    // Lower case letter by letter keeps every position the same.
    const low = text.replace(/\p{Lu}/gu, (c) =>
      c.toLowerCase().length === 1 ? c.toLowerCase() : c,
    );
    // Pixels can spell a short word by chance, so pictures are only searched for longer names.
    const picture = /\.(webp|png|jpe?g|gif|ico|woff2?|glb|ktx2)$/i.test(f);
    for (const w of words)
      if (holds(f, f.toLowerCase(), w) || (!(picture && w.length < 8) && holds(text, low, w)))
        problems.push(`${f} contains the banned name "${w}"`);
  }
} catch {
  // Not a git repository yet.
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Repository rules OK");
