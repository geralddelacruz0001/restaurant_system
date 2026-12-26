import type { NextFunction, Request, Response } from "express";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AuthorizationError, ValidationError } from "../errors";
import { listStaffHandler } from "./staff";

const ADMIN_ID = "admin-test-id";
const WORKER_ID = "worker-test-id";

const sampleStaff = [
  {
    id: "worker-1",
    full_name: "Sample Worker",
    role: "worker",
    branch_id: 1
  }
];

type TestRole =
  | "user"
  | "admin"
  | "super_admin"
  | "co_worker"
  | "worker";

interface HarnessOptions {
  role?: TestRole;
  branchId?: number | null;
  profileId?: string;
  requestedBranchId?: string;
  staff?: typeof sampleStaff | null;
  queryError?: { message: string } | null;
  authenticated?: boolean;
}

function createHarness(options: HarnessOptions = {}) {
  let responseStatus = 0;
  let responseBody: unknown;
  let nextError: unknown;

  const calls: {
    table?: string;
    select?: string;
    inColumn?: string;
    inValues?: string[];
    filters: Array<{ column: string; value: unknown }>;
    orderColumn?: string;
    orderOptions?: unknown;
  } = {
    filters: []
  };

  const query = {
    select(columns: string) {
      calls.select = columns;
      return query;
    },

    in(column: string, values: string[]) {
      calls.inColumn = column;
      calls.inValues = values;
      return query;
    },

    eq(column: string, value: unknown) {
      calls.filters.push({ column, value });
      return query;
    },

    async order(column: string, orderOptions: unknown) {
      calls.orderColumn = column;
      calls.orderOptions = orderOptions;

      return {
        data: options.staff === undefined
          ? sampleStaff
          : options.staff,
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

  const profileId = options.profileId ?? ADMIN_ID;

  const req = {
    query: options.requestedBranchId === undefined
      ? {}
      : { branchId: options.requestedBranchId },

    supabase: options.authenticated === false
      ? undefined
      : supabase,

    profile: options.authenticated === false
      ? undefined
      : {
          id: profileId,
          fullName: "Test Profile",
          role: options.role ?? "admin",
          branchId: options.branchId === undefined
            ? 1
            : options.branchId
        }
  } as unknown as Request;

  const res = {
    status(code: number) {
      responseStatus = code;
      return res;
    },

    json(body: unknown) {
      responseBody = body;
      return res;
    }
  } as unknown as Response;

  const next: NextFunction = (error?: unknown) => {
    nextError = error;
  };

  return {
    req,
    res,
    next,
    calls,
    getStatus: () => responseStatus,
    getBody: () => responseBody,
    getNextError: () => nextError
  };
}

test("Branch Admin only queries staff from assigned branch", async () => {
  const harness = createHarness({
    role: "admin",
    branchId: 1
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(harness.getBody(), {
    success: true,
    staff: sampleStaff
  });

  assert.equal(harness.calls.table, "profiles");
  assert.deepEqual(
    harness.calls.filters,
    [{ column: "branch_id", value: 1 }]
  );
});

test("Branch Admin cannot request another branch", async () => {
  const harness = createHarness({
    role: "admin",
    branchId: 1,
    requestedBranchId: "2"
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof AuthorizationError);
  assert.equal(harness.getStatus(), 0);
});

test("Super Admin can filter staff by requested branch", async () => {
  const harness = createHarness({
    role: "super_admin",
    branchId: null,
    requestedBranchId: "2"
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(
    harness.calls.filters,
    [{ column: "branch_id", value: 2 }]
  );
});

test("Super Admin can list staff across all branches", async () => {
  const harness = createHarness({
    role: "super_admin",
    branchId: null
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(harness.calls.filters, []);
});

test("Worker can only query their own staff profile", async () => {
  const harness = createHarness({
    role: "worker",
    profileId: WORKER_ID,
    branchId: 1
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(
    harness.calls.filters,
    [{ column: "id", value: WORKER_ID }]
  );
});

test("Co-worker can only query their own staff profile", async () => {
  const harness = createHarness({
    role: "co_worker",
    profileId: "coworker-test-id",
    branchId: 1
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(
    harness.calls.filters,
    [{ column: "id", value: "coworker-test-id" }]
  );
});

test("Worker cannot request a branch filter", async () => {
  const harness = createHarness({
    role: "worker",
    profileId: WORKER_ID,
    branchId: 1,
    requestedBranchId: "1"
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof AuthorizationError);
});

test("Customer cannot access staff records", async () => {
  const harness = createHarness({
    role: "user",
    branchId: null
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof AuthorizationError);
});

test("Rejects malformed branch filter", async () => {
  const harness = createHarness({
    role: "super_admin",
    branchId: null,
    requestedBranchId: "1abc"
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof ValidationError);
});

test("Rejects unsafe integer branch filter", async () => {
  const harness = createHarness({
    role: "super_admin",
    branchId: null,
    requestedBranchId: "9007199254740992"
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof ValidationError);
});

test("Returns an empty staff array when no records exist", async () => {
  const harness = createHarness({
    role: "admin",
    branchId: 1,
    staff: []
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);
  assert.deepEqual(harness.getBody(), {
    success: true,
    staff: []
  });
});

test("Passes database errors to error middleware", async () => {
  const harness = createHarness({
    role: "admin",
    branchId: 1,
    queryError: {
      message: "Database unavailable"
    }
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof Error);
  assert.equal(
    (harness.getNextError() as Error).message,
    "Unable to retrieve staff records."
  );
});

test("Rejects missing authentication context", async () => {
  const harness = createHarness({
    authenticated: false
  });

  await listStaffHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof Error);
});
