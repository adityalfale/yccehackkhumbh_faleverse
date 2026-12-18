import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  type = "text",
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/75 focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}
