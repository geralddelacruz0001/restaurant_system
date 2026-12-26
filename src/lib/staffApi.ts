import { apiRequest } from "./api";

export type StaffMember = {
  id: string;
  fullName: string | null;
  role: "admin" | "co_worker" | "worker";
  branchId: string | null;
};

type RawStaffMember = {
  id: string;
  full_name: string | null;
  role: "admin" | "co_worker" | "worker";
  branch_id: number | string | null;
};

type RawStaffResponse = {
  success: boolean;
  staff: RawStaffMember[];
};

export async function getStaff(
  branchId?: string
): Promise<StaffMember[]> {
  const params = new URLSearchParams();

  if (branchId) {
    params.set("branchId", branchId);
  }

  const query = params.toString();
  const path = query ? `/api/staff?${query}` : "/api/staff";
  const response = await apiRequest<RawStaffResponse>(path);

  return (response.staff ?? []).map((person) => ({
    id: person.id,
    fullName: person.full_name,
    role: person.role,
    branchId:
      person.branch_id == null ? null : String(person.branch_id),
  }));
}