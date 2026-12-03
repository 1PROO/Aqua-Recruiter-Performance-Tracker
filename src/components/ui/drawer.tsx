"use client";

import * as React from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Drawer = DialogPrimitive.Root;
const DrawerTrigger = DialogPrimitive.Trigger;
const DrawerPortal = DialogPrimitive.Portal;
const DrawerClose = DialogPrimitive.Close;

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        "bg-text/45 fixed inset-0 z-50 backdrop-blur-[1px]",
        "data-[state=open]:animate-in data-[state=closed]:animate-out",
        "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        "data-[state=closed]:duration-150 data-[state=open]:duration-200",
        className,
      )}
      {...props}
    />
  );
}

export interface DrawerContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  /** Optional override for the close button's accessible label (defaults to ui.close). */
  closeLabel?: string;
  /** Hide the top-end close icon button. */
  hideCloseButton?: boolean;
}

/**
 * Responsive sheet primitive: bottom sheet on mobile (<640px) and centered
 * dialog on desktop (>=640px), built on Radix Dialog.
 */
function DrawerContent({
  className,
  children,
  closeLabel,
  hideCloseButton = false,
  ...props
}: DrawerContentProps) {
  const t = useTranslations("ui");

  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DialogPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          "fixed start-0 end-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full flex-col gap-4 overflow-y-auto",
          "border-border bg-surface text-text shadow-popover rounded-t-lg border-t p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]",
          "sm:top-1/2 sm:bottom-auto sm:w-[calc(100%-2rem)] sm:max-w-lg sm:-translate-y-1/2 sm:rounded-lg sm:border sm:p-6",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:slide-out-to-bottom-6 data-[state=open]:slide-in-from-bottom-6",
          "sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=open]:slide-in-from-bottom-0",
          "sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95",
          "data-[state=closed]:duration-150 data-[state=open]:duration-200",
          className,
        )}
        {...props}
      >
        <div
          className="rounded-pill bg-border-strong mx-auto h-1.5 w-10 shrink-0 sm:hidden"
          aria-hidden="true"
        />
        {children}
        {!hideCloseButton && (
          <DialogPrimitive.Close
            aria-label={closeLabel ?? t("close")}
            className={cn(
              "text-text-muted absolute end-3 top-3 inline-flex h-11 min-h-11 w-11 min-w-11 cursor-pointer items-center justify-center rounded-md",
              "hover:bg-surface-subtle hover:text-text transition-colors duration-150",
              "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
            )}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("flex min-w-0 flex-col gap-1.5 pe-10 text-start", className)}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn(
        "flex min-w-0 flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="drawer-title"
      className={cn("text-text min-w-0 text-lg leading-snug font-semibold", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-text-muted min-w-0 text-sm leading-relaxed", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerTrigger,
  DrawerPortal,
  DrawerOverlay,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
