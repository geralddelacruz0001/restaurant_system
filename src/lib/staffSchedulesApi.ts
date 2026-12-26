import { apiRequest } from "./api";

import type {
  CreateStaffSchedulePayload,
  StaffSchedule,
  StaffScheduleDay,
  StaffScheduleFilters,
  StaffScheduleResponse,
  StaffSchedulesResponse,
} from "../types/staffSchedules";

type RawScheduleDay = {
  id?: number | string | null;
  day_of_week?: number;
  is_working_day?: boolean;
};

type RawSchedule = {
  id?: number | string;
  schedule_id?: number | string;
  profile_id?: string;
  branch_id?: number | string;
  shift_name?: string;
  start_time?: string;
  end_time?: string;
  unpaid_break_minutes?: number;
  effective_from?: string;
  effective_until?: string | null;
  timezone_name?: string;
  is_active?: boolean;
  status?: string;
  created_at?: string;
  change_reason?: string;
  deactivated_at?: string | null;
  deactivated_by?: string | null;
  deactivation_reason?: string | null;
  staff_schedule_days?: RawScheduleDay[];
  days?: RawScheduleDay[];
};

type RawSchedulesResponse = {
  success: boolean;
  schedules: RawSchedule[];
};

type RawScheduleResponse = {
  success: boolean;
  schedule: RawSchedule;
};

function normalizeScheduleDay(
  raw: RawScheduleDay
): StaffScheduleDay {
  return {
    id: raw.id == null ? null : String(raw.id),
    dayOfWeek: Number(raw.day_of_week),
    isWorkingDay: Boolean(raw.is_working_day),
  };
}

function normalizeSchedule(raw: RawSchedule): StaffSchedule {
  const rawDays = raw.staff_schedule_days ?? raw.days ?? [];

  return {
    id: String(raw.id ?? raw.schedule_id ?? ""),
    profileId: String(raw.profile_id ?? ""),
    branchId: String(raw.branch_id ?? ""),
    shiftName: raw.shift_name ?? "",
    startTime: raw.start_time ?? "",
    endTime: raw.end_time ?? "",
    unpaidBreakMinutes: Number(raw.unpaid_break_minutes ?? 0),
    effectiveFrom: raw.effective_from ?? "",
    effectiveUntil: raw.effective_until ?? null,
    timezoneName: raw.timezone_name ?? "Asia/Manila",
    isActive:
      raw.is_active ??
      (raw.status ? raw.status === "active" : false),
    createdAt: raw.created_at ?? "",
    changeReason: raw.change_reason ?? "",
    deactivatedAt: raw.deactivated_at ?? null,
    deactivatedBy: raw.deactivated_by ?? null,
    deactivationReason: raw.deactivation_reason ?? null,
    days: rawDays.map(normalizeScheduleDay),
  };
}

export async function getStaffSchedules(
  filters: StaffScheduleFilters = {}
): Promise<StaffSchedulesResponse> {
  const params = new URLSearchParams();

  if (filters.branchId) {
    params.set("branchId", filters.branchId);
  }

  if (filters.profileId) {
    params.set("profileId", filters.profileId);
  }

  if (filters.isActive !== undefined) {
    params.set("isActive", String(filters.isActive));
  }

  const query = params.toString();
  const path = query
    ? `/api/staff-schedules?${query}`
    : "/api/staff-schedules";

  const response = await apiRequest<RawSchedulesResponse>(path);

  return {
    success: response.success,
    schedules: (response.schedules ?? []).map(normalizeSchedule),
  };
}

export async function createStaffSchedule(
  payload: CreateStaffSchedulePayload
): Promise<StaffScheduleResponse> {
  const response = await apiRequest<RawScheduleResponse>(
    "/api/staff-schedules",
    {
      method: "POST",
      body: JSON.stringify({
        profileId: payload.profileId,
        shiftName: payload.shiftName,
        startTime: payload.startTime,
        endTime: payload.endTime,
        unpaidBreakMinutes: payload.unpaidBreakMinutes,
        effectiveFrom: payload.effectiveFrom,
        effectiveUntil: payload.effectiveUntil,
        changeReason: payload.changeReason,
        days: payload.days.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          isWorkingDay: day.isWorkingDay,
        })),
      }),
    }
  );

  return {
    success: response.success,
    schedule: normalizeSchedule(response.schedule),
  };
}

export async function deactivateStaffSchedule(
  scheduleId: string,
  reason: string
): Promise<StaffScheduleResponse> {
  if (!/^[1-9]\d*$/.test(scheduleId)) {
    throw new Error("Invalid schedule ID.");
  }

  const response = await apiRequest<RawScheduleResponse>(
    `/api/staff-schedules/${encodeURIComponent(scheduleId)}/deactivate`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    }
  );

  return {
    success: response.success,
    schedule: normalizeSchedule(response.schedule),
  };
}
