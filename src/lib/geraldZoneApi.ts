import { apiRequest } from "./api";

export type UserRole =
  | "user"
  | "admin"
  | "super_admin"
  | "co_worker"
  | "worker";

export type CurrentUserResponse = {
  success: boolean;
  user: {
    id: string;
    email: string | null;
  };
  profile: {
    id: string;
    fullName: string;
    role: UserRole;
    branchId: number | null;
  };
};

export type Branch = {
  id: number;
  name: string;
  address: string | null;
  is_active: boolean;
  created_at: string;
};

export type BranchesResponse = {
  success: boolean;
  branches: Branch[];
};

export function getCurrentUser() {
  return apiRequest<CurrentUserResponse>("/api/me");
}

export function getBranches() {
  return apiRequest<BranchesResponse>("/api/branches");
}