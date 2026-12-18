import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide",
  {
    variants: {
      variant: {
        cyan: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
        teal: "border-teal-400/30 bg-teal-400/10 text-teal-200",
        amber: "border-amber-400/30 bg-amber-400/10 text-amber-200",
        slate: "border-slate-500/35 bg-slate-800/70 text-slate-200",
        destructive: "border-red-400/35 bg-red-500/10 text-red-200",
      },
    },
    defaultVariants: {
      variant: "cyan",
    },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
