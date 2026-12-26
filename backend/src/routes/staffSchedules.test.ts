import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response, NextFunction } from "express";

import {
  createStaffScheduleHandler,
  deactivateStaffScheduleHandler,
  listStaffSchedulesHandler
} from "./staffSchedules";

type TestProfile = {
  id: string;
  fullName: string | null;
  role: "user" | "admin" | "super_admin" | "co_worker" | "worker";
  branchId: number | null;
};

const workerId = "a65f8af0-9faf-4ad6-9d40-0ad6fb68ad4b";
const adminId = "d646460c-bcf7-43cd-ba9a-9ea401db888c";

const validScheduleBody = {
  profileId: workerId,
  shiftName: "Morning Shift",
  startTime: "08:00",
  endTime: "17:00",
  unpaidBreakMinutes: 60,
  effectiveFrom: "2026-12-25",
  effectiveUntil: null,
  changeReason: "Initial schedule",
  days: [
    { dayOfWeek: 1, isWorkingDay: true },
    { dayOfWeek: 2, isWorkingDay: true },
    { dayOfWeek: 3, isWorkingDay: true },
    { dayOfWeek: 4, isWorkingDay: true },
    { dayOfWeek: 5, isWorkingDay: true },
    { dayOfWeek: 6, isWorkingDay: true },
    { dayOfWeek: 7, isWorkingDay: false }
  ]
};

function createHarness(options?: {
  profile?: TestProfile;
  rpcResult?: { data: unknown; error: { message: string } | null };
  queryResult?: { data: unknown; error: { message: string } | null };
}) {
  const profile = options?.profile ?? {
    id: adminId,
    fullName: "Branch Admin",
    role: "admin" as const,
    branchId: 1
  };

  const rpcCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const filters: Array<{ column: string; value: unknown }> = [];

  const rpcResult = options?.rpcResult ?? {
    data: { schedule_id: 10, status: "active" },
    error: null
  };

  const queryResult = options?.queryResult ?? {
    data: [],
    error: null
  };

  const query: any = {
    select() {
      return this;
    },
    order() {
      return this;
    },
    eq(column: string, value: unknown) {
      filters.push({ column, value });
      return this;
    },
    then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
      return Promise.resolve(queryResult).then(resolve, reject);
    }
  };

  const supabase = {
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push({ name, args });
      return rpcResult;
    },
    from: () => query
  };

  const req = {
    auth: { userId: profile.id, email: "test@example.com" },
    profile,
    supabase,
    body: {},
    query: {},
    params: {}
  } as unknown as Request;

  let statusCode = 200;
  let responseBody: unknown;
  let nextError: unknown;

  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      responseBody = body;
      return this;
    }
  } as unknown as Response;

  const next: NextFunction = (error?: unknown) => {
    nextError = error;
  };

  return {
    req,
    res,
    next,
    profile,
    rpcCalls,
    filters,
    get statusCode() {
      return statusCode;
    },
    get responseBody() {
      return responseBody;
    },
    get nextError() {
      return nextError;
    }
  };
}

test("customer cannot list staff schedules", async () => {
  const h = createHarness({
    profile: {
      id: "cec95e4b-a26e-400d-a494-708f75c57c4e",
      fullName: "Customer",
      role: "user",
      branchId: null
    }
  });

  await listStaffSchedulesHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 403);
});

test("worker list is restricted to their own profile", async () => {
  const h = createHarness({
    profile: {
      id: workerId,
      fullName: "Worker",
      role: "worker",
      branchId: 1
    }
  });

  h.req.query = {};

  await listStaffSchedulesHandler(h.req, h.res, h.next);

  assert.equal(h.nextError, undefined);
  assert.deepEqual(h.filters, [
    { column: "profile_id", value: workerId }
  ]);
  assert.equal(h.statusCode, 200);
});

test("worker cannot request another profile schedule", async () => {
  const h = createHarness({
    profile: {
      id: workerId,
      fullName: "Worker",
      role: "worker",
      branchId: 1
    }
  });

  h.req.query = {
    profileId: adminId
  };

  await listStaffSchedulesHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 403);
});

test("co-worker cannot create a staff schedule", async () => {
  const h = createHarness({
    profile: {
      id: workerId,
      fullName: "Co-worker",
      role: "co_worker",
      branchId: 1
    }
  });

  h.req.body = validScheduleBody;

  await createStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 403);
  assert.equal(h.rpcCalls.length, 0);
});

test("admin creates schedule using the expected RPC parameter mapping", async () => {
  const h = createHarness();

  h.req.body = validScheduleBody;

  await createStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal(h.nextError, undefined);
  assert.equal(h.statusCode, 201);
  assert.equal(h.rpcCalls.length, 1);
  assert.equal(h.rpcCalls[0].name, "create_staff_schedule");

  assert.deepEqual(h.rpcCalls[0].args, {
    p_profile_id: workerId,
    p_shift_name: "Morning Shift",
    p_start_time: "08:00",
    p_end_time: "17:00",
    p_unpaid_break_minutes: 60,
    p_effective_from: "2026-12-25",
    p_effective_until: null,
    p_change_reason: "Initial schedule",
    p_days: [
      { day_of_week: 1, is_working_day: true },
      { day_of_week: 2, is_working_day: true },
      { day_of_week: 3, is_working_day: true },
      { day_of_week: 4, is_working_day: true },
      { day_of_week: 5, is_working_day: true },
      { day_of_week: 6, is_working_day: true },
      { day_of_week: 7, is_working_day: false }
    ]
  });
});

test("invalid schedule weekdays are rejected before RPC", async () => {
  const h = createHarness();

  h.req.body = {
    ...validScheduleBody,
    days: [
      { dayOfWeek: 1, isWorkingDay: true },
      { dayOfWeek: 1, isWorkingDay: true },
      { dayOfWeek: 3, isWorkingDay: true },
      { dayOfWeek: 4, isWorkingDay: true },
      { dayOfWeek: 5, isWorkingDay: true },
      { dayOfWeek: 6, isWorkingDay: true },
      { dayOfWeek: 7, isWorkingDay: false }
    ]
  };

  await createStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 422);
  assert.equal(h.rpcCalls.length, 0);
});

test("database overlap error is mapped to HTTP conflict", async () => {
  const h = createHarness({
    rpcResult: {
      data: null,
      error: { message: "Schedule overlaps an existing active schedule." }
    }
  });

  h.req.body = validScheduleBody;

  await createStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 409);
  assert.equal((h.nextError as any)?.code, "SCHEDULE_CONFLICT");
});

test("deactivation preserves BIGINT schedule ID as a string", async () => {
  const h = createHarness();

  const largeId = "9007199254740993";

  h.req.params = { id: largeId };
  h.req.body = { reason: "Schedule replaced" };

  await deactivateStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal(h.nextError, undefined);
  assert.equal(h.statusCode, 200);
  assert.equal(h.rpcCalls.length, 1);
  assert.equal(h.rpcCalls[0].name, "deactivate_staff_schedule");
  assert.deepEqual(h.rpcCalls[0].args, {
    p_schedule_id: largeId,
    p_reason: "Schedule replaced"
  });
});

test("invalid deactivation ID is rejected before RPC", async () => {
  const h = createHarness();

  h.req.params = { id: "0" };
  h.req.body = { reason: "Invalid ID test" };

  await deactivateStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 422);
  assert.equal(h.rpcCalls.length, 0);
});

test("unknown RPC error does not expose database details", async () => {
  const h = createHarness({
    rpcResult: {
      data: null,
      error: { message: "Sensitive internal database detail" }
    }
  });

  h.req.body = validScheduleBody;

  await createStaffScheduleHandler(h.req, h.res, h.next);

  assert.equal((h.nextError as any)?.statusCode, 500);
  assert.equal(
    (h.nextError as any)?.message,
    "Unable to process the schedule request."
  );
  assert.notEqual(
    (h.nextError as any)?.message,
    "Sensitive internal database detail"
  );
});
