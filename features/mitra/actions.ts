"use server";

import { revalidatePath } from "next/cache";
import { requirePortalRole } from "@/lib/rbac/guards";
import { canMoveAssignment } from "@/lib/bookings/assignment-machine";
import { getMitraAssignment, getMitraWorkspace, updateMitraAssignment } from "./repository";
import type { AssignmentStatus } from "@/types/domain";

export interface MitraActionState {
  error?: string;
  successMessage?: string;
}

const MITRA_ROLES = ["mitra", "field_admin", "super_admin"] as const;

async function requireOwnAssignment(assignmentId: string, bookingReference: string) {
  const ctx = await requirePortalRole([...MITRA_ROLES], "/mitra");
  const workspace = await getMitraWorkspace(ctx.userId);

  if (!workspace.mitraProfileId) {
    return { error: "Your Mitra profile is not set up yet." as const };
  }

  const assignment = await getMitraAssignment(workspace.mitraProfileId, bookingReference);
  if (!assignment || assignment.id !== assignmentId) {
    return { error: "That assignment is not yours." as const };
  }

  return { ctx, assignment };
}

/**
 * Moves an assignment through the Mitra's own workflow. The transition is
 * checked here for a clear message and again by the database, which owns the
 * decision: the RLS policy refuses other people's rows and the guard refuses
 * identity changes.
 */
export async function updateAssignmentStatusAction(
  _prevState: MitraActionState,
  formData: FormData
): Promise<MitraActionState> {
  const assignmentId = formData.get("assignmentId")?.toString();
  const bookingReference = formData.get("bookingReference")?.toString();
  const next = formData.get("status")?.toString() as AssignmentStatus | undefined;

  if (!assignmentId || !bookingReference || !next) {
    return { error: "Missing assignment details." };
  }

  const guard = await requireOwnAssignment(assignmentId, bookingReference);
  if ("error" in guard) return { error: guard.error };

  if (!canMoveAssignment(guard.assignment.status, next)) {
    return {
      error: `An assignment cannot move from ${guard.assignment.status} to ${next}.`,
    };
  }

  const result = await updateMitraAssignment(assignmentId, { status: next });
  if (!result.ok) return { error: result.error };

  revalidatePath("/mitra");
  revalidatePath("/mitra/assignments");
  revalidatePath(`/mitra/assignments/${bookingReference}`);
  return { successMessage: `Assignment marked ${next.replace(/_/g, " ")}.` };
}

export async function updateAssignmentCoordinationAction(
  _prevState: MitraActionState,
  formData: FormData
): Promise<MitraActionState> {
  const assignmentId = formData.get("assignmentId")?.toString();
  const bookingReference = formData.get("bookingReference")?.toString();
  const meetingPoint = formData.get("meetingPoint")?.toString() ?? "";
  const transportNotes = formData.get("transportNotes")?.toString() ?? "";

  if (!assignmentId || !bookingReference) {
    return { error: "Missing assignment details." };
  }

  if (meetingPoint.length > 200 || transportNotes.length > 400) {
    return { error: "Keep the meeting point under 200 and notes under 400 characters." };
  }

  const guard = await requireOwnAssignment(assignmentId, bookingReference);
  if ("error" in guard) return { error: guard.error };

  const result = await updateMitraAssignment(assignmentId, {
    meetingPoint: meetingPoint || null,
    transportNotes: transportNotes || null,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/mitra/assignments/${bookingReference}`);
  return { successMessage: "Coordination details saved." };
}
