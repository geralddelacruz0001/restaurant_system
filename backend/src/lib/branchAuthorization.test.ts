import assert from "node:assert/strict";
import { test } from "node:test";

import {
  assertBranchAccess,
  assertStaffAssignment,
  canAccessBranch,
  type BranchActor
} from "./branchAuthorization";

import { AuthorizationError } from "../errors";

function actor(
  role: BranchActor["role"],
  branchId: number | null
): BranchActor {
  return {
    userId: "test-user",
    role,
    branchId
  };
}

test("Super Admin can access any valid branch", () => {
  assert.equal(canAccessBranch(actor("super_admin", null), 1), true);
  assert.equal(canAccessBranch(actor("super_admin", null), 999), true);
});

test("Branch Admin can access only the assigned branch", () => {
  assert.equal(canAccessBranch(actor("admin", 10), 10), true);
  assert.equal(canAccessBranch(actor("admin", 10), 20), false);
});

test("Co-worker can access only the assigned branch", () => {
  assert.equal(canAccessBranch(actor("co_worker", 10), 10), true);
  assert.equal(canAccessBranch(actor("co_worker", 10), 20), false);
});

test("Worker can access only the assigned branch", () => {
  assert.equal(canAccessBranch(actor("worker", 10), 10), true);
  assert.equal(canAccessBranch(actor("worker", 10), 20), false);
});

test("Customer cannot access staff branch management", () => {
  assert.equal(canAccessBranch(actor("user", null), 10), false);
});

test("Invalid branch IDs are rejected", () => {
  const owner = actor("super_admin", null);

  assert.equal(canAccessBranch(owner, 0), false);
  assert.equal(canAccessBranch(owner, -1), false);
  assert.equal(canAccessBranch(owner, 1.5), false);
  assert.equal(canAccessBranch(owner, Number.NaN), false);
});

test("Unauthorized branch access throws AuthorizationError", () => {
  assert.throws(
    () => assertBranchAccess(actor("admin", 10), 20),
    AuthorizationError
  );
});

test("Staff without a valid branch assignment is rejected", () => {
  assert.throws(
    () => assertStaffAssignment(actor("admin", null)),
    AuthorizationError
  );

  assert.throws(
    () => assertStaffAssignment(actor("worker", 0)),
    AuthorizationError
  );
});

test("Assigned staff, Super Admin, and customers pass assignment validation", () => {
  assert.doesNotThrow(() => assertStaffAssignment(actor("admin", 10)));
  assert.doesNotThrow(() => assertStaffAssignment(actor("co_worker", 10)));
  assert.doesNotThrow(() => assertStaffAssignment(actor("worker", 10)));
  assert.doesNotThrow(() => assertStaffAssignment(actor("super_admin", null)));
  assert.doesNotThrow(() => assertStaffAssignment(actor("user", null)));
});
