// Two checks on the screens, both without an allow list on purpose: fix the screen.
//
// 1. A status, state, phase or role is a code ("in_progress"). It may not be set
//    as a label's text as it is: map it to words first.
// 2. A <PrairieButton> needs an icon. A button's icon is its `icon` field:
// in the XML, or set on the node in the screen's .bs file. Selection chips (their
// `selected` field is set in the .bs) are not action buttons, so they are left out.
// The icon has to exist in src/images/icons (npm run icons builds them).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Buttons with no icon in one component: `[{ line, name, problem }]`. */
export function findIconless(xml, bs, hasIcon) {
  const code = bs.replace(/^\s*'.*$/gm, "");
  const found = [];
  const sets = (name, field) =>
    new RegExp(`(?<![\\w])${escaped(name)}\\.${field}\\s*=(?!=)`, "i").test(code);

  const markup = xml.replace(/<!--[\s\S]*?-->/g, (text) => text.replace(/[^\n]/g, " "));
  for (const match of markup.matchAll(/<PrairieButton\b[^>]*>/g)) {
    const attribute = (name) => match[0].match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    const id = attribute("id") ?? "";
    const icon = attribute("icon");
    const line = markup.slice(0, match.index).split("\n").length;
    if (icon) {
      if (!hasIcon(icon)) found.push({ line, name: id, problem: `icon "${icon}" does not exist` });
      continue;
    }
    // m.saveButton = m.top.findNode("saveButton"), or chips in an array.
    const lookup = new RegExp(`(?:([\\w.]+)\\s*=\\s*)?[^\\n]*findNode\\("${escaped(id)}"\\)`, "i");
    const holder = code.match(lookup)?.[1];
    const array = code.match(
      new RegExp(`([\\w.]+)\\s*=\\s*\\[[^\\]]*"?${escaped(id)}"?[^\\]]*\\]`),
    )?.[1];
    const selected =
      (holder && sets(holder, "selected")) ||
      (array && new RegExp(`(?<!\\w)${escaped(array)}\\[\\w+\\]\\.selected\\s*=`, "i").test(code));
    if (selected || (holder && sets(holder, "icon"))) continue;
    found.push({ line, name: id, problem: "has no icon" });
  }

  for (const match of bs.matchAll(/(\w+)\s*=\s*[\w.]+\.createChild\("PrairieButton"\)/g)) {
    const end = bs.slice(match.index).search(/^end (?:sub|function)/im);
    const body = bs.slice(match.index, end < 0 ? undefined : match.index + end);
    const name = match[1];
    if (new RegExp(`(?<!\\w)${name}\\.icon\\s*=`).test(body)) continue;
    // Stored as { field: node } and later painted through .field.selected.
    const field = body.match(new RegExp(`(\\w+):\\s*${name}\\b`))?.[1];
    if (new RegExp(`(?<!\\w)${name}\\.selected\\s*=`).test(body)) continue;
    if (field && new RegExp(`\\.${field}\\.selected\\s*=`).test(code)) continue;
    const line = bs.slice(0, match.index).split("\n").length;
    found.push({ line, name, problem: "has no icon", script: true });
  }
  return found;
}

/** Lines that show a status code as it is: `[{ line, code }]`. */
export function findRawStatus(bs) {
  const shown =
    /^[^'\n]*\.text\s*=[^\n]*?(?<![\w(.])((?!m\.)\w+(?:\.\w+)*\.(?:status|state|phase|role|\w+Status))\b(?!\s*(?:[=.(]|<>))/gim;
  return [...bs.matchAll(shown)].map((match) => ({
    line: bs.slice(0, match.index).split("\n").length,
    code: match[1],
  }));
}

function main() {
  const components = path.join(root, "src/components");
  const hasIcon = (name) => existsSync(path.join(root, "src/images/icons", `${name}.png`));
  const files = readdirSync(components, { recursive: true }).map(String);
  const stems = new Set(
    files.filter((f) => /\.(xml|bs)$/.test(f)).map((f) => f.replace(/\.\w+$/, "")),
  );
  let failures = 0;
  for (const stem of [...stems].sort()) {
    const read = (extension) => {
      const file = path.join(components, stem + extension);
      return existsSync(file) ? readFileSync(file, "utf8") : "";
    };
    for (const { line, name, problem, script } of findIconless(
      read(".xml"),
      read(".bs"),
      hasIcon,
    )) {
      const file =
        path.posix.join("src/components", stem.replaceAll("\\", "/")) + (script ? ".bs" : ".xml");
      const prefix = process.env.GITHUB_ACTIONS ? `::error file=${file},line=${line}::` : "";
      console.log(`${prefix}${file}:${line}: PrairieButton ${name} ${problem}`);
      failures += 1;
    }
    for (const { line, code } of findRawStatus(read(".bs"))) {
      const file = path.posix.join("src/components", stem.replaceAll("\\", "/")) + ".bs";
      const prefix = process.env.GITHUB_ACTIONS ? `::error file=${file},line=${line}::` : "";
      console.log(`${prefix}${file}:${line}: ${code} is a code, show words for it`);
      failures += 1;
    }
  }
  if (failures) process.exit(1);
  console.log("Every PrairieButton has an icon, and no status code is shown as it is.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
