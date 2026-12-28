import test from "node:test";
import assert from "node:assert/strict";
import { readingProgress } from "../src/lib/reading-progress.js";

test("reading progress runs from the page top to the end of the article", () => {
  const at = (scrollY) => readingProgress({ scrollY, viewportHeight: 800, articleBottom: 2800 });
  assert.equal(at(0), 0);
  assert.equal(at(1000), 0.5);
  assert.equal(at(2000), 1);
  assert.equal(at(2600), 1, "stays full below the article");
  assert.equal(at(-80), 0, "ignores overscroll");
  assert.equal(readingProgress({ scrollY: 0, viewportHeight: 800, articleBottom: 700 }), null);
});
