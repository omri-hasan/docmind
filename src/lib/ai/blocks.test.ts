// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { citableBlocks } from "./blocks.ts";

test("a deadline paragraph deep in the text gets its own small block", () => {
  const intro = "פוליסת ביטוח רכב מקיף. ".repeat(30);
  const text = `${intro}\n\nהודעה על אי-חידוש יש למסור עד 30.01.2027.\n\nסוף.`;
  const blocks = citableBlocks(text);
  assert.ok(blocks.every((b) => b.length <= 400), "blocks stay small");
  const hit = blocks.find((b) => b.includes("30.01.2027"));
  assert.ok(hit, "deadline is in a block");
  assert.ok(hit.length < 320, "the block holding the deadline is short");
});

test("no text is lost", () => {
  const text = "שורה ראשונה.\nשורה שנייה! ועוד משפט?\n\nשורה שלישית";
  const joined = citableBlocks(text).join(" ").replace(/\s+/g, "");
  assert.equal(joined, text.replace(/\s+/g, ""));
});
