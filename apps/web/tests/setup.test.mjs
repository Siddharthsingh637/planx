import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("web package declares required workspace dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies["@planx/types"], "workspace:*");
  assert.equal(pkg.dependencies["@planx/ui"], "workspace:*");
  assert.ok(pkg.dependencies["@tanstack/react-query"]);
  assert.ok(pkg.dependencies.zustand);
});
