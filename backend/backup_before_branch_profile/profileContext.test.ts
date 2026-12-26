import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response, NextFunction } from "express";

import {
  loadProfileContext
} from "./profileContext";

import {
  AuthenticationError,
  AuthorizationError
} from "../errors";

const USER_ID = "11111111-1111-4111-8111-111111111111";

interface MockProfile {
  id: string;
  full_name: string | null;
  role: string;
}

interface MockResult {
  data: MockProfile | null;
  error: { message: string } | null;
}

function createHarness(result: MockResult) {
  const calls: {
    table?: string;
    columns?: string;
    filterColumn?: string;
    filterValue?: string;
  } = {};

  const query = {
    select(columns: string) {
      calls.columns = columns;
      return query;
    },

    eq(column: string, value: string) {
      calls.filterColumn = column;
      calls.filterValue = value;
      return query;
    },

    async maybeSingle() {
      return result;
    }
  };

  const supabase = {
    from(table: string) {
      calls.table = table;
      return query;
    }
  };

  const req = {
    auth: {
      userId: USER_ID,
      email: "test@example.com"
    },
    supabase
  } as unknown as Request;

  let nextError: unknown;

  const next = ((error?: unknown) => {
    nextError = error;
  }) as NextFunction;

  return {
    req,
    calls,
    next,
    getNextError: () => nextError
  };
}

test("Customer profile role is accepted", async () => {
  const harness = createHarness({
    data: {
      id: USER_ID,
      full_name: "Test Customer",
      role: "user"
    },
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);

  assert.deepEqual(harness.req.profile, {
    id: USER_ID,
    fullName: "Test Customer",
    role: "user"
  });
});

test("Branch Admin database role is accepted", async () => {
  const harness = createHarness({
    data: {
      id: USER_ID,
      full_name: "Test Admin",
      role: "admin"
    },
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "admin");
});

test("Super Admin database role is accepted", async () => {
  const harness = createHarness({
    data: {
      id: USER_ID,
      full_name: "Test Owner",
      role: "super_admin"
    },
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.equal(harness.getNextError(), undefined);
  assert.equal(harness.req.profile?.role, "super_admin");
});

test("Missing profile is rejected", async () => {
  const harness = createHarness({
    data: null,
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.ok(
    harness.getNextError() instanceof AuthenticationError
  );
});

test("Unsupported role is rejected", async () => {
  const harness = createHarness({
    data: {
      id: USER_ID,
      full_name: "Unknown Role",
      role: "worker"
    },
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.ok(
    harness.getNextError() instanceof AuthorizationError
  );
});

test("Supabase query errors are forwarded to error handler", async () => {
  const harness = createHarness({
    data: null,
    error: {
      message: "Database unavailable"
    }
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof Error);

  assert.equal(
    (harness.getNextError() as Error).message,
    "Unable to load authenticated profile."
  );
});

test("Profile query uses authenticated user ID", async () => {
  const harness = createHarness({
    data: {
      id: USER_ID,
      full_name: "Test Customer",
      role: "user"
    },
    error: null
  });

  await loadProfileContext(
    harness.req,
    {} as Response,
    harness.next
  );

  assert.equal(harness.calls.table, "profiles");
  assert.equal(harness.calls.columns, "id, full_name, role");
  assert.equal(harness.calls.filterColumn, "id");
  assert.equal(harness.calls.filterValue, USER_ID);
});

test("Missing authentication context is rejected", async () => {
  const harness = createHarness({
    data: null,
    error: null
  });

  const reqWithoutAuth = {
    supabase: harness.req.supabase
  } as unknown as Request;

  await loadProfileContext(
    reqWithoutAuth,
    {} as Response,
    harness.next
  );

  assert.ok(
    harness.getNextError() instanceof AuthenticationError
  );
});