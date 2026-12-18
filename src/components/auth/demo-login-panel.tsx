"use client";

import { useActionState, useState } from "react";
import { FlaskConical, Loader2, Sparkles } from "lucide-react";
import { enterDemoModeAction, type AuthActionState } from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  SELF_REGISTER_ROLES,
  type SelfRegisterRole,
} from "@/types/auth";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface DemoLoginPanelProps {
  demoModeEnabled: boolean;
  redirectTo?: string;
}

export function DemoLoginPanel({
  demoModeEnabled,
  redirectTo = "/dashboard",
}: DemoLoginPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedRole, setSelectedRole] =
    useState<SelfRegisterRole>("researcher");
  const [state, formAction, isPending] = useActionState(
    enterDemoModeAction,
    INITIAL_STATE,
  );

  if (!demoModeEnabled) {
    return null;
  }

  const fullNameError = state.fieldErrors?.fullName?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const roleError = state.fieldErrors?.role?.[0];

  return (
    <div className="space-y-3 border-t border-cyan-400/15 pt-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
          Hackathon Evaluation
        </span>
        <Badge variant="amber" className="text-[10px]">
          <FlaskConical className="size-3" aria-hidden="true" />
          Demo Mode Ready
        </Badge>
      </div>

      {!expanded ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setExpanded(true)}
          className="h-10 w-full border-teal-400/35 bg-teal-400/8 text-teal-100 hover:bg-teal-400/15"
        >
          <Sparkles className="size-4 text-teal-300" aria-hidden="true" />
          Continue in Demo Mode
        </Button>
      ) : (
        <form
          action={formAction}
          noValidate
          className="space-y-3.5 rounded-xl border border-teal-400/25 bg-[#081224]/90 p-4"
        >
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-teal-200">
              Isolated Demo Session
            </p>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="text-[11px] text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            No password, OTP, or confirmation email required. The email you
            enter is treated as an unverified display value only, and demo
            projects are stored locally in your browser.
          </p>

          <AuthFeedback status={state.status} message={state.message} />

          <div className="space-y-1.5">
            <Label htmlFor="demo-full-name">Full Name</Label>
            <Input
              id="demo-full-name"
              name="fullName"
              type="text"
              placeholder="Dr. Ananya Rao"
              required
              disabled={isPending}
              aria-invalid={Boolean(fullNameError)}
            />
            {fullNameError ? (
              <p className="text-xs text-red-300">{fullNameError}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="demo-email">Email Address</Label>
            <Input
              id="demo-email"
              name="email"
              type="email"
              placeholder="demo.researcher@bioscope.local"
              required
              disabled={isPending}
              aria-invalid={Boolean(emailError)}
            />
            {emailError ? (
              <p className="text-xs text-red-300">{emailError}</p>
            ) : null}
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium tracking-wide text-slate-200">
              Demo Role
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {SELF_REGISTER_ROLES.map((roleOption) => {
                const active = selectedRole === roleOption;
                return (
                  <label
                    key={roleOption}
                    className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? "border-teal-400/60 bg-teal-400/12 text-slate-100"
                        : "border-cyan-400/15 bg-[#060d1b] text-slate-300 hover:border-cyan-400/35"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="radio"
                        name="role"
                        value={roleOption}
                        checked={active}
                        onChange={() => setSelectedRole(roleOption)}
                        disabled={isPending}
                        className="accent-teal-400"
                      />
                      {ROLE_LABELS[roleOption]}
                    </span>
                    <span className="text-[10px] leading-snug text-slate-400">
                      {ROLE_DESCRIPTIONS[roleOption]}
                    </span>
                  </label>
                );
              })}
            </div>
            {roleError ? (
              <p className="text-xs text-red-300">{roleError}</p>
            ) : null}
          </fieldset>

          <Button
            type="submit"
            disabled={isPending}
            className="h-10 w-full bg-teal-400 font-semibold text-slate-950 hover:bg-teal-300"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Starting demo session...
              </>
            ) : (
              "Launch Demo Workspace"
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
