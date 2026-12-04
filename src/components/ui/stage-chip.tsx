"use client";

import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  Award,
  Ban,
  Briefcase,
  Calendar,
  CalendarX,
  CircleCheck,
  CircleDot,
  CircleX,
  FileSignature,
  GraduationCap,
  LogOut,
  PhoneCall,
  PhoneOff,
  Send,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { STAGE_META, type CandidateStage, type StageIconName } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";

const STAGE_ICONS: Record<StageIconName, LucideIcon> = {
  UserPlus,
  PhoneCall,
  Sparkles: CircleDot,
  Calendar,
  UserCheck,
  Send,
  CircleCheck,
  FileSignature,
  GraduationCap,
  Briefcase,
  Award,
  UserX,
  PhoneOff,
  AlertCircle,
  CalendarX,
  CircleX,
  Ban,
  LogOut,
};

export interface StageChipProps {
  /** Candidate pipeline stage key from STAGE_META. */
  stage: CandidateStage;
  /** Optional explicit text override; defaults to localized ui.stages.<stage>. */
  label?: string;
  /** Whether to render the stage's Lucide icon (true by default). */
  showIcon?: boolean;
  /** Additional class names. */
  className?: string;
}

/**
 * Renders any of the 18 candidate pipeline stages with both a localized label
 * and a decorative Lucide icon (never relying on color alone).
 */
export function StageChip({ stage, label, showIcon = true, className }: StageChipProps) {
  const t = useTranslations("ui");
  const meta = STAGE_META[stage];
  const Icon = STAGE_ICONS[meta.icon];
  const resolvedLabel = label ?? t(`stages.${stage}`);

  return (
    <Badge
      variant={meta.tone}
      data-slot="stage-chip"
      data-stage={stage}
      data-terminal={meta.terminal ? "true" : "false"}
      className={cn("min-w-0", className)}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span className="truncate">{resolvedLabel}</span>
    </Badge>
  );
}
