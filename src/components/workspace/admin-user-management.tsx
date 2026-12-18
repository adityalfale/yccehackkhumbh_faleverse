"use client";

import { useActionState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import {
  adminUpdateUserRoleAction,
  type WorkspaceActionState,
} from "@/app/actions/workspace";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, USER_ROLES } from "@/types/auth";
import type { ProfileRow } from "@/types/database";

const INITIAL_STATE: WorkspaceActionState = {
  status: "idle",
  message: "",
};

function AdminUserRow({
  userProfile,
  currentUserId,
}: {
  userProfile: ProfileRow;
  currentUserId: string;
}) {
  const [state, formAction, isPending] = useActionState(
    adminUpdateUserRoleAction,
    INITIAL_STATE,
  );
  const isSelf = userProfile.id === currentUserId;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <input type="hidden" name="targetUserId" value={userProfile.id} />

      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-slate-100">
            {userProfile.full_name || "Unnamed User"}
          </p>
          {isSelf ? <Badge variant="cyan">You</Badge> : null}
          <Badge variant={userProfile.is_active ? "teal" : "destructive"}>
            {userProfile.is_active ? "Active" : "Suspended"}
          </Badge>
        </div>
        <p className="truncate font-mono text-xs text-slate-400">
          {userProfile.email}
        </p>
        {state.status !== "idle" ? (
          <AuthFeedback status={state.status} message={state.message} />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`Role for ${userProfile.email}`}
          name="role"
          defaultValue={userProfile.role}
          disabled={isPending}
          className="h-9 rounded-lg border border-input bg-[#0c182e] px-2.5 text-xs text-slate-100 focus-visible:border-cyan-400 focus-visible:outline-none"
        >
          {USER_ROLES.map((roleOption) => (
            <option key={roleOption} value={roleOption}>
              {ROLE_LABELS[roleOption]}
            </option>
          ))}
        </select>

        <select
          aria-label={`Account status for ${userProfile.email}`}
          name="isActive"
          defaultValue={userProfile.is_active ? "true" : "false"}
          disabled={isPending}
          className="h-9 rounded-lg border border-input bg-[#0c182e] px-2.5 text-xs text-slate-100 focus-visible:border-cyan-400 focus-visible:outline-none"
        >
          <option value="true">Active</option>
          <option value="false">Suspended</option>
        </select>

        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="h-9 bg-cyan-400 text-slate-950 hover:bg-cyan-300"
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            "Apply"
          )}
        </Button>
      </div>
    </form>
  );
}

export function AdminUserManagement({
  users,
  currentUserId,
}: {
  users: ProfileRow[];
  currentUserId: string;
}) {
  if (users.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-cyan-400/15 bg-[#081224]/60 p-4 text-xs text-slate-300">
        <ShieldAlert className="size-4 text-cyan-300" aria-hidden="true" />
        <span>No user profiles found yet.</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {users.map((userProfile) => (
        <AdminUserRow
          key={userProfile.id}
          userProfile={userProfile}
          currentUserId={currentUserId}
        />
      ))}
    </div>
  );
}
