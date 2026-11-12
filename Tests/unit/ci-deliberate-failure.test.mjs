// TEMPORARY CI EXPERIMENT — DO NOT MERGE.
//
// Purpose: prove that the "Engineering checks" workflow detects a failing
// unit test. This assertion fails on purpose so that the "Unit and reference
// tests" job and the combined "Engineering gate" both turn red. The next commit
// on the ci/prove-failure-detection branch removes this file to show that the
// checks recover. It does not test any application behaviour.

import test from "node:test";
import assert from "node:assert/strict";

test("CI experiment: deliberate failure (temporary, DO NOT MERGE)", () => {
  assert.equal(1 + 1, 3, "Deliberate failure: proves CI detects a failing unit test");
});
