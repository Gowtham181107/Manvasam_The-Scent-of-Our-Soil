import type { AssignmentStatus } from "@/types/domain";

/**
 * What a Mitra may do with their own assignment.
 *
 * The database is the authority: `assignments_mitra_or_admin_update` limits a
 * Mitra to their own row, and `guard_assignment_updates` stops them changing
 * who the assignment belongs to. This mirror exists so the UI can hide
 * impossible actions and so the rule is testable without a database.
 */
export const ASSIGNMENT_TRANSITIONS: Record<AssignmentStatus, readonly AssignmentStatus[]> = {
  pending: ["accepted", "rejected"],
  accepted: ["in_progress", "rejected"],
  in_progress: ["completed"],
  completed: [],
  rejected: [],
  reassigned: [],
};

export function canMoveAssignment(
  from: AssignmentStatus,
  to: AssignmentStatus
): boolean {
  return ASSIGNMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isAssignmentTerminal(status: AssignmentStatus): boolean {
  return ASSIGNMENT_TRANSITIONS[status]?.length === 0;
}

/** Actions a Mitra is offered for an assignment in this state. */
export function availableAssignmentActions(
  status: AssignmentStatus
): AssignmentStatus[] {
  return [...(ASSIGNMENT_TRANSITIONS[status] ?? [])];
}
