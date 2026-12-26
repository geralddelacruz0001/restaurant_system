import type { NextFunction, Request, Response } from "express";
import assert from "node:assert/strict";
import { test } from "node:test";

import { listBranchesHandler } from "./branches";

const sampleBranches = [
  {
    id: 1,
    name: "GeraldZone Main Branch",
    address: "Pineda Subdivision, Dau, Mabalacat City, Pampanga",
    is_active: true,
    created_at: "2026-12-15T05:41:24.277Z"
  }
];

function createHarness(options?: {
  branches?: typeof sampleBranches | null;
  queryError?: { message: string } | null;
  authenticated?: boolean;
}) {
  let responseStatus = 0;
  let responseBody: unknown;
  let nextError: unknown;

  const query = {
    select() {
      return query;
    },

    async order() {
      return {
        data: options?.branches === undefined
          ? sampleBranches
          : options.branches,
        error: options?.queryError ?? null
      };
    }
  };

  const supabase = {
    from(table: string) {
      assert.equal(table, "branches");
      return query;
    }
  };

  const req = {
    supabase: options?.authenticated === false
      ? undefined
      : supabase,
    profile: options?.authenticated === false
      ? undefined
      : {
          id: "test-user",
          fullName: "Test User",
          role: "user",
          branchId: null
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
    getStatus: () => responseStatus,
    getBody: () => responseBody,
    getNextError: () => nextError
  };
}

test("returns branches successfully", async () => {
  const harness = createHarness();

  await listBranchesHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);

  assert.deepEqual(harness.getBody(), {
    success: true,
    branches: sampleBranches
  });

  assert.equal(harness.getNextError(), undefined);
});

test("returns an empty array when no branches are returned", async () => {
  const harness = createHarness({
    branches: []
  });

  await listBranchesHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 200);

  assert.deepEqual(harness.getBody(), {
    success: true,
    branches: []
  });
});

test("passes database errors to error middleware", async () => {
  const harness = createHarness({
    queryError: {
      message: "Database unavailable"
    }
  });

  await listBranchesHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.ok(harness.getNextError() instanceof Error);

  assert.equal(
    (harness.getNextError() as Error).message,
    "Unable to retrieve branches."
  );
});

test("rejects a request without authentication context", async () => {
  const harness = createHarness({
    authenticated: false
  });

  await listBranchesHandler(
    harness.req,
    harness.res,
    harness.next
  );

  assert.equal(harness.getStatus(), 401);

  assert.deepEqual(harness.getBody(), {
    success: false,
    message: "Authentication is required."
  });
});