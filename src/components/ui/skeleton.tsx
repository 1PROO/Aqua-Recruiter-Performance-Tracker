import * as React from "react";
import { cn } from "@/lib/utils";

/** Loading placeholder block preserving layout geometry to prevent CLS. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("bg-surface-subtle max-w-full min-w-0 animate-pulse rounded-md", className)}
      {...props}
    />
  );
}
