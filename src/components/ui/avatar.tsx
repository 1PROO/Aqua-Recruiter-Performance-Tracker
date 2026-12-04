"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Avatar as AvatarPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const avatarVariants = cva(
  "border-border bg-brand-100 text-brand-700 relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold select-none",
  {
    variants: {
      size: {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-12 w-12 text-base",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

/** Extracts crisp 1-2 character initials from Arabic or Latin names. */
export function getAvatarInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "؟";

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    const single = parts[0] ?? "";
    const first = Array.from(single)[0] ?? "";
    if (ARABIC_CHAR_REGEX.test(first)) {
      return first;
    }
    return Array.from(single).slice(0, 2).join("").toUpperCase();
  }

  const firstChar = Array.from(parts[0] ?? "")[0] ?? "";
  const lastChar = Array.from(parts[parts.length - 1] ?? "")[0] ?? "";
  if (ARABIC_CHAR_REGEX.test(firstChar) || ARABIC_CHAR_REGEX.test(lastChar)) {
    return `${firstChar} ${lastChar}`.trim();
  }
  return `${firstChar}${lastChar}`.toUpperCase();
}

export interface AvatarProps
  extends React.ComponentProps<typeof AvatarPrimitive.Root>, VariantProps<typeof avatarVariants> {
  /** Image source URL. */
  src?: string | null;
  /** Accessible alternative text for the avatar image. */
  alt: string;
  /** Optional display name used to generate fallback initials (defaults to alt). */
  name?: string;
  /** Explicit fallback content overriding auto-generated initials. */
  fallback?: React.ReactNode;
}

/** Radix Avatar with token-driven sizing and crisp Arabic/Latin initials fallback. */
export function Avatar({
  src,
  alt,
  name,
  fallback,
  size = "md",
  className,
  ...props
}: AvatarProps) {
  const initials = fallback ?? getAvatarInitials(name ?? alt);

  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(avatarVariants({ size }), className)}
      {...props}
    >
      {src ? (
        <AvatarPrimitive.Image
          data-slot="avatar-image"
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
        />
      ) : null}
      <AvatarPrimitive.Fallback
        data-slot="avatar-fallback"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center"
      >
        {initials}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

export { avatarVariants };
