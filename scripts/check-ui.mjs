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

const blank = (text) => text.replace(/[^\n]/g, " ");

/** The script with its comments (and strings) blanked, every offset kept. */
function strip(bs, strings = false) {
  return bs.replace(/"[^"\n]*"|'[^\n]*|^[ \t]*rem\b[^\n]*/gim, (text) =>
    text[0] === '"' ? (strings ? `"${blank(text.slice(1, -1))}"` : text) : blank(text),
  );
}

/** What is wrong with the icons `target` is given in `code`, or undefined. */
function assignedIconProblem(code, target, hasIcon) {
  const values = (name) =>
    [
      ...code.matchAll(
        new RegExp(`(?<![\\w.])${escaped(name)}[ \\t]*=(?!=)[ \\t]*([^\\n]*)`, "gi"),
      ),
    ].map((match) => match[1].trim());
  const icons = values(`${target}.icon`);
  if (!icons.length) return "has no icon";
  for (const value of icons) {
    // A variable counts for every value the script gives it.
    const given = /^\w+$/.test(value) ? values(value) : [value];
    if (!given.length) return `icon ${value} is never set to an icon name`;
    for (const each of given) {
      const icon = each.match(/^"([^"]*)"$/)?.[1];
      if (icon === undefined) return `icon ${each} is not an icon name the check can read`;
      if (!hasIcon(icon)) return `icon "${icon}" does not exist`;
    }
  }
  return undefined;
}

/** Buttons with no icon in one component: `[{ line, name, problem }]`. */
export function findIconless(xml, bs, hasIcon) {
  const code = strip(bs);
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
    if (selected) continue;
    const problem = holder ? assignedIconProblem(code, holder, hasIcon) : "has no icon";
    if (problem) found.push({ line, name: id, problem });
  }

  for (const match of code.matchAll(/(\w+)\s*=\s*[\w.]+\.createChild\("PrairieButton"\)/g)) {
    const end = code.slice(match.index).search(/^end (?:sub|function)/im);
    const body = code.slice(match.index, end < 0 ? undefined : match.index + end);
    const name = match[1];
    // Stored as { field: node } and later painted through .field.selected.
    const field = body.match(new RegExp(`(\\w+):\\s*${name}\\b`))?.[1];
    if (new RegExp(`(?<!\\w)${name}\\.selected\\s*=`).test(body)) continue;
    if (field && new RegExp(`\\.${field}\\.selected\\s*=`).test(code)) continue;
    const line = code.slice(0, match.index).split("\n").length;
    const problem = assignedIconProblem(body, name, hasIcon);
    if (problem) found.push({ line, name, problem, script: true });
  }
  return found;
}

// These return the code they are given, so they do not turn it into words.
const PASS_THROUGH = /^(?:ucase|lcase|trim|tostr|str|left|right|mid)$/i;

/** True when `text` ends inside a call that maps the code to words. */
function insideCall(text) {
  const open = [];
  for (const match of text.matchAll(/(\w*)\(|\)/g)) {
    if (match[0] === ")") open.pop();
    else open.push(match[1]);
  }
  return open.some((name) => name && !PASS_THROUGH.test(name));
}

/** Lines that show a status code as it is: `[{ line, code }]`. */
export function findRawStatus(bs) {
  const code = strip(bs, true);
  const found = [];
  for (const shown of code.matchAll(/\.text[ \t]*=([^\n]*)/gi)) {
    const value = shown[1];
    const reads =
      /(?<![\w.])(\w+(?:\.\w+)*\.(?:status|state|phase|role|\w+Status))\b(?!\s*(?:=|<>))(?:\s*\.\s*(\w+))?/gi;
    for (const read of value.matchAll(reads)) {
      if (read[2] && !PASS_THROUGH.test(read[2])) continue;
      if (insideCall(value.slice(0, read.index))) continue;
      found.push({ line: code.slice(0, shown.index).split("\n").length, code: read[1] });
    }
  }
  return found;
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
