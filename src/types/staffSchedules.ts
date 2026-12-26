export type StaffScheduleDay = {
  id: string | null;
  dayOfWeek: number;
  isWorkingDay: boolean;
};

export type StaffSchedule = {
  id: string;
  profileId: string;
  branchId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  unpaidBreakMinutes: number;
  effectiveFrom: string;
  effectiveUntil: string | null;
  timezoneName: string;
  isActive: boolean;
  createdAt: string;
  changeReason: string;
  deactivatedAt: string | null;
  deactivatedBy: string | null;
  deactivationReason: string | null;
  days: StaffScheduleDay[];
};

export type StaffScheduleFilters = {
  branchId?: string;
  profileId?: string;
  isActive?: boolean;
};

export type CreateStaffScheduleDay = {
  dayOfWeek: number;
  isWorkingDay: boolean;
};

export type CreateStaffSchedulePayload = {
  profileId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  unpaidBreakMinutes: number;
  effectiveFrom: string;
  effectiveUntil: string | null;
  changeReason: string;
  days: CreateStaffScheduleDay[];
};

export type StaffSchedulesResponse = {
  success: boolean;
  schedules: StaffSchedule[];
};

export type StaffScheduleResponse = {
  success: boolean;
  schedule: StaffSchedule;
};
