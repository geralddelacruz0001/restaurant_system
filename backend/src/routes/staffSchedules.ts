import { AppError, AuthorizationError, NotFoundError, ValidationError } from "../errors";
import type { RequestHandler } from "express";
import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/auth";
import { loadProfileContext } from "../middleware/profileContext";

const router = Router();

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (value: string) => {
  if (!datePattern.test(value)) return false;

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
};

const daySchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7),
  isWorkingDay: z.boolean()
}).strict();

const createScheduleSchema = z.object({
  profileId: z.string().uuid(),
  shiftName: z.string().trim().min(1).max(100),
  startTime: z.string().regex(timePattern, "Time must use HH:mm format."),
  endTime: z.string().regex(timePattern, "Time must use HH:mm format."),
  unpaidBreakMinutes: z.number().int().min(0).max(1440),
  effectiveFrom: z.string().refine(isValidDate, "Invalid effective-from date."),
  effectiveUntil: z.string()
    .nullable()
    .refine((value) => value === null || isValidDate(value), "Invalid effective-until date."),
  changeReason: z.string().trim().min(1).max(1000),
  days: z.array(daySchema).length(7)
    .refine(
      (days) => new Set(days.map((day) => day.dayOfWeek)).size === 7,
      "Each weekday must appear exactly once."
    )
    .refine(
      (days) => days.filter((day) => day.isWorkingDay).length === 6,
      "A schedule must contain six working days and one day off."
    )
}).strict();

const listScheduleQuerySchema = z.object({
  branchId: z.string().regex(/^[1-9]\d*$/).optional(),
  profileId: z.string().uuid().optional(),
  isActive: z.enum(["true", "false"]).optional()
});

const deactivateSchema = z.object({
  reason: z.string().trim().min(1).max(1000)
}).strict();

function requireProfile(req: Parameters<RequestHandler>[0]) {
  if (!req.supabase || !req.profile || !req.auth) {
    throw new AppError("Authenticated profile context is unavailable.");
  }

  return {
    supabase: req.supabase,
    profile: req.profile
  };
}

function mapScheduleRpcError(message: string): AppError {
  if (message === "Schedule not found.") {
    return new NotFoundError("Schedule not found.");
  }

  if (
    message === "Schedule is already inactive." ||
    message === "Schedule overlaps an existing active schedule."
  ) {
    return new AppError(message, 409, "SCHEDULE_CONFLICT");
  }

  if (
    message.toLowerCase().includes("not authorized") ||
    message.toLowerCase().includes("not permitted")
  ) {
    return new AuthorizationError("You are not authorized to manage this schedule.");
  }

  const validationMessages = [
    "Authentication is required.",
    "Invalid schedule.",
    "Invalid schedule days.",
    "A schedule must contain exactly seven days.",
    "A schedule must contain six working days and one day off.",
    "Invalid shift time.",
    "Invalid unpaid break duration.",
    "Invalid effective date range.",
    "Schedule effective date is outside the permitted horizon.",
    "Branch is inactive.",
    "Branch timezone is not supported.",
    "Change reason is required.",
    "Deactivation reason is required."
  ];

  if (validationMessages.includes(message)) {
    return new ValidationError(message);
  }

  // Do not expose unknown PostgreSQL messages to API clients.
  return new AppError("Unable to process the schedule request.");
}

export const listStaffSchedulesHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const { supabase, profile } = requireProfile(req);

    const parsedQuery = listScheduleQuerySchema.safeParse(req.query);

    if (!parsedQuery.success) {
      throw new ValidationError("Invalid schedule filters.");
    }

    const filters = parsedQuery.data;
    const role = profile.role;

    if (role === "user") {
      throw new AuthorizationError("Customers cannot access staff schedules.");
    }

    if (!["admin", "super_admin", "co_worker", "worker"].includes(role)) {
      throw new AuthorizationError();
    }

    let branchFilter: number | undefined;
    let profileFilter: string | undefined;

    if (role === "super_admin") {
      if (filters.branchId) {
        branchFilter = Number(filters.branchId);

        if (!Number.isSafeInteger(branchFilter)) {
          throw new ValidationError("Invalid branch ID.");
        }
      }

      profileFilter = filters.profileId;
    } else if (role === "admin") {
      if (profile.branchId === null) {
        throw new AuthorizationError("Branch assignment is required.");
      }

      branchFilter = profile.branchId;

      if (filters.branchId && Number(filters.branchId) !== profile.branchId) {
        throw new AuthorizationError("You cannot view another branch.");
      }

      profileFilter = filters.profileId;
    } else {
      // Co-worker and Worker can only request their own schedules.
      if (filters.branchId || (filters.profileId && filters.profileId !== profile.id)) {
        throw new AuthorizationError("You can only view your own schedules.");
      }

      profileFilter = profile.id;
    }

    let query = supabase
      .from("staff_schedules")
      .select(
        "id, profile_id, branch_id, shift_name, start_time, end_time, unpaid_break_minutes, effective_from, effective_until, timezone_name, is_active, created_at, change_reason, deactivated_at, deactivated_by, deactivation_reason, staff_schedule_days(id, day_of_week, is_working_day)"
      )
      .order("effective_from", { ascending: false });

    if (branchFilter !== undefined) {
      query = query.eq("branch_id", branchFilter);
    }

    if (profileFilter) {
      query = query.eq("profile_id", profileFilter);
    }

    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive === "true");
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError("Unable to retrieve staff schedules.");
    }

    res.status(200).json({
      success: true,
      schedules: data ?? []
    });
  } catch (error) {
    next(error);
  }
};

export const createStaffScheduleHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const { supabase, profile } = requireProfile(req);

    if (profile.role !== "admin" && profile.role !== "super_admin") {
      throw new AuthorizationError("Only administrators can create staff schedules.");
    }

    const parsedBody = createScheduleSchema.safeParse(req.body);

    if (!parsedBody.success) {
      throw new ValidationError("Invalid staff schedule data.");
    }

    const body = parsedBody.data;

    const { data, error } = await supabase.rpc("create_staff_schedule", {
      p_profile_id: body.profileId,
      p_shift_name: body.shiftName,
      p_start_time: body.startTime,
      p_end_time: body.endTime,
      p_unpaid_break_minutes: body.unpaidBreakMinutes,
      p_effective_from: body.effectiveFrom,
      p_effective_until: body.effectiveUntil,
      p_change_reason: body.changeReason,
      p_days: body.days.map((day) => ({
        day_of_week: day.dayOfWeek,
        is_working_day: day.isWorkingDay
      }))
    });

    if (error) {
      throw mapScheduleRpcError(error.message);
    }

    res.status(201).json({
      success: true,
      schedule: data
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateStaffScheduleHandler: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const { supabase, profile } = requireProfile(req);

    if (profile.role !== "admin" && profile.role !== "super_admin") {
      throw new AuthorizationError("Only administrators can deactivate schedules.");
    }

    // Keep the ID as a string to avoid JavaScript BIGINT precision loss.
    const rawScheduleId = req.params.id;

    if (typeof rawScheduleId !== "string") {
      throw new ValidationError("Invalid schedule ID.");
    }

    const scheduleId = rawScheduleId;

    if (!/^[1-9]\d*$/.test(scheduleId)) {
      throw new ValidationError("Invalid schedule ID.");
    }

    const parsedBody = deactivateSchema.safeParse(req.body);

    if (!parsedBody.success) {
      throw new ValidationError("A valid deactivation reason is required.");
    }

    const { data, error } = await supabase.rpc("deactivate_staff_schedule", {
      p_schedule_id: scheduleId,
      p_reason: parsedBody.data.reason
    });

    if (error) {
      throw mapScheduleRpcError(error.message);
    }

    res.status(200).json({
      success: true,
      schedule: data
    });
  } catch (error) {
    next(error);
  }
};

router.get("/", requireAuth, loadProfileContext, listStaffSchedulesHandler);
router.post("/", requireAuth, loadProfileContext, createStaffScheduleHandler);
router.post(
  "/:id/deactivate",
  requireAuth,
  loadProfileContext,
  deactivateStaffScheduleHandler
);

export default router;

