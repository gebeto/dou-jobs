import { test } from "node:test";
import assert from "node:assert/strict";
import { clean } from "../src/text.js";

test("clean turns non-breaking spaces into spaces", () => {
  assert.equal(clean("в\u00a0MilTech"), "в MilTech");
});

test("clean collapses whitespace runs, including newlines and tabs", () => {
  assert.equal(clean("a \t\n\n  b\u00a0\u00a0 c"), "a b c");
});

test("clean trims and tolerates missing values", () => {
  assert.equal(clean("  \n x \t"), "x");
  assert.equal(clean(undefined), "");
  assert.equal(clean(null), "");
});
