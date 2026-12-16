"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { updateSecurityAlertsPreferenceAction } from "@/actions/common/settings-action";

export function SecurityAlertsToggle({ enabled }: { enabled: boolean }) {
  const [checked, setChecked] = useState(enabled);
  const [pending, startTransition] = useTransition();

  return (
    <input
      type="checkbox"
      className="h-4 w-4"
      checked={checked}
      disabled={pending}
      onChange={(event) => {
        const next = event.target.checked;
        setChecked(next);
        startTransition(async () => {
          try {
            await updateSecurityAlertsPreferenceAction(next);
          } catch {
            setChecked(!next);
            toast.error("Failed to update notification preference.");
          }
        });
      }}
    />
  );
}
