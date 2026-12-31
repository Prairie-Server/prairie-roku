import assert from "node:assert/strict";
import { test } from "node:test";
import { findIconless, findRawStatus } from "./check-ui.mjs";

const hasIcon = (name) => name === "play";
const names = (xml, bs = "") => findIconless(xml, bs, hasIcon).map((button) => button.name);

test("a button needs an icon that exists", () => {
  assert.deepEqual(names('<PrairieButton id="a" icon="play" />'), []);
  assert.deepEqual(names('<PrairieButton id="a" text="Play" />'), ["a"]);
  assert.deepEqual(names('<PrairieButton id="a" icon="missing" />'), ["a"]);
});

test("an icon or a selected state set in the script counts", () => {
  const xml = '<PrairieButton id="a" />';
  const find = 'm.a = m.top.findNode("a")\n';
  assert.deepEqual(names(xml, `${find}m.a.icon = "play"`), []);
  assert.deepEqual(names(xml, `${find}m.a.selected = true`), []);
  assert.deepEqual(names(xml, `${find}m.a.text = "Play"`), ["a"]);
});

test("a button made in the script needs an icon", () => {
  const make = (extra) => `sub build()\n  b = row.createChild("PrairieButton")\n${extra}end sub\n`;
  assert.deepEqual(names("", make("")), ["b"]);
  assert.deepEqual(names("", make('  b.icon = "play"\n')), []);
});

test("an icon set in the script has to exist", () => {
  const xml = '<PrairieButton id="a" />';
  const find = 'm.a = m.top.findNode("a")\n';
  assert.deepEqual(names(xml, `${find}m.a.icon = ""`), ["a"]);
  assert.deepEqual(names(xml, `${find}m.a.icon = "missing"`), ["a"]);
  assert.deepEqual(names(xml, `${find}icon = "play"\nm.a.icon = icon`), []);
  assert.deepEqual(names(xml, `${find}icon = "missing"\nm.a.icon = icon`), ["a"]);
  assert.deepEqual(names(xml, `${find}m.a.icon = icon`), ["a"]);
  assert.deepEqual(names("", 'b = row.createChild("PrairieButton")\nb.icon = "missing"'), ["b"]);
  assert.deepEqual(names("", '\' b = row.createChild("PrairieButton")'), []);
});

test("only code counts as reading a status, however it is written", () => {
  const codes = (bs) => findRawStatus(bs).map((found) => found.code);
  assert.deepEqual(codes('label.text = "Ready" \' run.status is not shown'), []);
  assert.deepEqual(codes('label.text = "The run.status field is missing"'), []);
  assert.deepEqual(codes("label.text = (run.status)"), ["run.status"]);
  assert.deepEqual(codes("label.text = UCase(run.status)"), ["run.status"]);
  assert.deepEqual(codes("label.text = run.status.trim()"), ["run.status"]);
  assert.deepEqual(codes("label.text = m.run.status"), ["m.run.status"]);
  assert.deepEqual(codes("label.text = statusLabel((run.status))"), []);
});

test("a status code is not text", () => {
  const codes = (bs) => findRawStatus(bs).map((found) => found.code);
  assert.deepEqual(codes("label.text = run.status"), ["run.status"]);
  assert.deepEqual(codes('label.text = "Status: " + run.status'), ["run.status"]);
  assert.deepEqual(codes("label.text = statusLabel(run.status)"), []);
  assert.deepEqual(codes('if run.status = "done" then label.text = "Done"'), []);
  assert.deepEqual(codes("' label.text = run.status"), []);
});
