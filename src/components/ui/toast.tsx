"use client";

import * as React from "react";
import { Toaster, toast } from "sonner";

export type AppToasterProps = React.ComponentProps<typeof Toaster>;

/** Application-wide RTL-compatible Sonner toaster styled with design tokens. */
export function AppToaster(props: AppToasterProps) {
  return (
    <Toaster
      dir="auto"
      position="top-center"
      toastOptions={{
        style: {
          background: "var(--surface)",
          color: "var(--text)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-popover)",
          fontFamily: "var(--font-sans)",
        },
        classNames: {
          toast: "text-sm",
          title: "font-medium text-text",
          description: "text-text-muted text-xs",
          success: "border-success bg-success-bg text-success",
          error: "border-danger bg-danger-bg text-danger",
          warning: "border-warning bg-warning-bg text-warning",
          info: "border-info bg-info-bg text-info",
        },
      }}
      {...props}
    />
  );
}

export { toast };
