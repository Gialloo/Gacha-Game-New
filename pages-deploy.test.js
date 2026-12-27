import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("./.github/workflows/preview-deploy.yml", import.meta.url), "utf8");
const entry = readFileSync(new URL("./index.html", import.meta.url), "utf8");

test("published entry point has every local module it imports", () => {
  for (const moduleName of ["gacha-storage.js", "gacha-mechanics.js"]) {
    assert.ok(entry.includes('from "./' + moduleName + '"'), "entry page must import " + moduleName);
    assert.ok(workflow.includes("cp preview-source/" + moduleName + " site/" + moduleName),
      "Pages assembly must copy " + moduleName + " beside the root entry point");
    assert.ok(workflow.includes("test -s site/" + moduleName),
      "Pages assembly must fail if " + moduleName + " is missing");
  }
});
