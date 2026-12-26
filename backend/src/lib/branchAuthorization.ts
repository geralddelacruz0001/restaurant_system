import { AuthorizationError } from "../errors";

export type BranchRole =
  | "super_admin"
  | "admin"
  | "co_worker"
  | "worker"
  | "user";

export type BranchId = number;

export interface BranchActor {
  userId: string;
  role: BranchRole;
  branchId: BranchId | null;
}

export function isStaffRole(role: BranchRole): boolean {
  return (
    role === "admin" ||
    role === "co_worker" ||
    role === "worker"
  );
}

export function canAccessBranch(
  actor: BranchActor,
  targetBranchId: BranchId
): boolean {
  if (!Number.isSafeInteger(targetBranchId) || targetBranchId <= 0) {
    return false;
  }

  // Owner can access every valid branch.
  if (actor.role === "super_admin") {
    return true;
  }

  // Staff can access only their assigned branch.
  if (isStaffRole(actor.role)) {
    return (
      actor.branchId !== null &&
      actor.branchId === targetBranchId
    );
  }

  // Customers cannot use staff branch-management access.
  return false;
}

export function assertBranchAccess(
  actor: BranchActor,
  targetBranchId: BranchId
): void {
  if (!canAccessBranch(actor, targetBranchId)) {
    throw new AuthorizationError(
      "You are not authorized to access this branch."
    );
  }
}

export function assertStaffAssignment(actor: BranchActor): void {
  if (actor.role === "super_admin" || actor.role === "user") {
    return;
  }

  if (
    actor.branchId === null ||
    !Number.isSafeInteger(actor.branchId) ||
    actor.branchId <= 0
  ) {
    throw new AuthorizationError(
      "Staff account has no valid branch assignment."
    );
  }
}
