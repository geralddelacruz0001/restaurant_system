
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response, NextFunction } from "express";
import { loadProfileContext } from "./profileContext";

const USER_ID = "test-user-id";

interface MockProfile {
  id: string;
  full_name: string | null;
  role: string;
  branch_id: number | null;
}

interface HarnessOptions {
  profile?: MockProfile | null;
  queryError?: { message: string } | null;
  authenticated?: boolean;
}

function createHarness(options: HarnessOptions = {}) {
  const calls: {
    table?: string;
    select?: string;
    eqColumn?: string;
    eqValue?: string;
  } = {};

  let nextError: unknown;

  const query = {
    select(columns: string) {
      calls.select = columns;
      return query;
    },

    eq(column: string, value: string) {
      calls.eqColumn = column;
      calls.eqValue = value;
      return query;
    },

    async maybeSingle() {
      return {
        data: options.profile ?? null,
        error: options.queryError ?? null
      };
    }
  };

  const supabase = {
    from(table: string) {
      calls.table = table;
      return query;
    }
  };

  const req = {
    auth: options.authenticated === false
      ? undefined
      : {
          userId: USER_ID,
          email: "test@example.com"
        },
    supabase
  } as unknown as Request;

  const res = {} as Response;

  const next: NextFunction = (error?: unknown) => {
    nextError = error;
  };

  return {
    req,
    res,
    next,
    calls,
    getNextError: () => nextError
  };
}

test("allows customer profile without a branch assignment", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Customer",
      role: "user",
      branch_id: null
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "user");
  assert.equal(harness.req.profile?.branchId, null);
});

test("allows Branch Admin with a valid branch assignment", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Branch Admin",
      role: "admin",
      branch_id: 1
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "admin");
  assert.equal(harness.req.profile?.branchId, 1);
});

test("allows Super Admin without a branch assignment", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Super Admin",
      role: "super_admin",
      branch_id: null
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "super_admin");
  assert.equal(harness.req.profile?.branchId, null);
});

test("rejects a missing profile", async () => {
  const harness = createHarness({
    profile: null
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError());
});

test("rejects an unsupported role", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Unknown",
      role: "owner",
      branch_id: null
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError());
});

test("passes database query errors to next middleware", async () => {
  const harness = createHarness({
    queryError: {
      message: "Database query failed"
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof Error);
  assert.equal(
    (harness.getNextError() as Error).message,
    "Unable to load authenticated profile."
  );
});

test("queries using the authenticated user ID and branch_id", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Test User",
      role: "admin",
      branch_id: 1
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.calls.table, "profiles");
  assert.equal(
    harness.calls.select,
    "id, full_name, role, branch_id"
  );
  assert.equal(harness.calls.eqColumn, "id");
  assert.equal(harness.calls.eqValue, USER_ID);
});

test("rejects a request without authentication", async () => {
  const harness = createHarness({
    authenticated: false
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError());
});

test("allows Co-worker with a valid branch assignment", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Co-worker",
      role: "co_worker",
      branch_id: 1
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "co_worker");
  assert.equal(harness.req.profile?.branchId, 1);
});

test("allows Worker with a valid branch assignment", async () => {
  const harness = createHarness({
    profile: {
      id: USER_ID,
      full_name: "Worker",
      role: "worker",
      branch_id: 1
    }
  });

  await loadProfileContext(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "worker");
  assert.equal(harness.req.profile?.branchId, 1);
});

test("rejects staff without a branch assignment", async () => {
  const roles = ["admin", "co_worker", "worker"];

  for (const role of roles) {
    const harness = createHarness({
      profile: {
        id: USER_ID,
        full_name: "Unassigned Staff",
        role,
        branch_id: null
      }
    });

    await loadProfileContext(
      harness.req,
      harness.res,
      harness.next
    );

    assert.ok(
      harness.getNextError(),
      `${role} without branch assignment should be rejected`
    );
  }
});

test("rejects an invalid branch assignment", async () => {
  const invalidBranchIds = [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1];

  for (const branchId of invalidBranchIds) {
    const harness = createHarness({
      profile: {
        id: USER_ID,
        full_name: "Invalid Branch",
        role: "admin",
        branch_id: branchId
      }
    });

    await loadProfileContext(
      harness.req,
      harness.res,
      harness.next
    );

    assert.ok(
      harness.getNextError(),
      `Branch ID ${branchId} should be rejected`
    );
  }
});
