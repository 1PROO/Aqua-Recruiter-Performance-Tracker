export const BRAND = {
  nameAr: "أكوا تكنولوجي إنترناشيونال",
  nameEn: "Aqua Technology International",
  shortNameAr: "أكوا",
  shortNameEn: "Aqua",
  logoPath: "/brand/aqua-logo.png",
  iconPath: "/brand/aqua-icon.png",
  website: "https://aqua-waterfilter.com",
} as const;

export type AppThemeMode = "light" | "dark";

export const THEME_COOKIE = "aqua_theme";

export const THEME_COLORS = {
  brand700: "#0B50A2",
  brand600: "#0067B2",
  brand500: "#007AA8",
  brand400: "#27B3E7",
  brand100: "#DCEFF9",
  brand50: "#F0F8FD",

  accent700: "#1A3D0B",
  accent600: "#43801D",
  accent500: "#7BC247",
  accent100: "#E6F5D9",

  bg: "#F5FAFD",
  surface: "#FFFFFF",
  surfaceSubtle: "#EEF6FA",
  border: "#D5E6F0",
  borderStrong: "#B0CEDF",
  text: "#0E2A3B",
  textMuted: "#4B6778",

  success: "#16804B",
  successBg: "#DCFCE7",
  warning: "#B45309",
  warningBg: "#FEF3C7",
  danger: "#C82829",
  dangerBg: "#FEE2E2",
  info: "#0067B2",
  infoBg: "#E0F2FE",
} as const;

export const CANDIDATE_STAGES = [
  "new",
  "contacted",
  "interested",
  "interview_scheduled",
  "interview_attended",
  "sent_to_manager",
  "accepted",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
  "not_interested",
  "unreachable",
  "wrong_number",
  "no_show",
  "rejected",
  "did_not_start",
  "left_before_30d",
] as const;

export type CandidateStage = (typeof CANDIDATE_STAGES)[number];

export type StageTone = "neutral" | "info" | "brand" | "accent" | "success" | "danger";

export type StageIconName =
  | "UserPlus"
  | "PhoneCall"
  | "Sparkles"
  | "Calendar"
  | "UserCheck"
  | "Send"
  | "CircleCheck"
  | "FileSignature"
  | "GraduationCap"
  | "Briefcase"
  | "Award"
  | "UserX"
  | "PhoneOff"
  | "AlertCircle"
  | "CalendarX"
  | "CircleX"
  | "Ban"
  | "LogOut";

export interface StageMeta {
  tone: StageTone;
  /** True when the candidate lifecycle has reached a final state (matured success or negative exit). */
  terminal: boolean;
  icon: StageIconName;
  i18nKey: `ui.stages.${CandidateStage}`;
}

export const STAGE_META: Record<CandidateStage, StageMeta> = {
  new: {
    tone: "neutral",
    terminal: false,
    icon: "UserPlus",
    i18nKey: "ui.stages.new",
  },
  contacted: {
    tone: "neutral",
    terminal: false,
    icon: "PhoneCall",
    i18nKey: "ui.stages.contacted",
  },
  interested: {
    tone: "info",
    terminal: false,
    icon: "Sparkles",
    i18nKey: "ui.stages.interested",
  },
  interview_scheduled: {
    tone: "info",
    terminal: false,
    icon: "Calendar",
    i18nKey: "ui.stages.interview_scheduled",
  },
  interview_attended: {
    tone: "brand",
    terminal: false,
    icon: "UserCheck",
    i18nKey: "ui.stages.interview_attended",
  },
  sent_to_manager: {
    tone: "brand",
    terminal: false,
    icon: "Send",
    i18nKey: "ui.stages.sent_to_manager",
  },
  accepted: {
    tone: "accent",
    terminal: false,
    icon: "CircleCheck",
    i18nKey: "ui.stages.accepted",
  },
  contract_signed: {
    tone: "accent",
    terminal: false,
    icon: "FileSignature",
    i18nKey: "ui.stages.contract_signed",
  },
  training_attended: {
    tone: "accent",
    terminal: false,
    icon: "GraduationCap",
    i18nKey: "ui.stages.training_attended",
  },
  working: {
    tone: "accent",
    terminal: false,
    icon: "Briefcase",
    i18nKey: "ui.stages.working",
  },
  retained_30d: {
    tone: "success",
    terminal: true,
    icon: "Award",
    i18nKey: "ui.stages.retained_30d",
  },
  not_interested: {
    tone: "danger",
    terminal: true,
    icon: "UserX",
    i18nKey: "ui.stages.not_interested",
  },
  unreachable: {
    tone: "danger",
    terminal: true,
    icon: "PhoneOff",
    i18nKey: "ui.stages.unreachable",
  },
  wrong_number: {
    tone: "danger",
    terminal: true,
    icon: "AlertCircle",
    i18nKey: "ui.stages.wrong_number",
  },
  no_show: {
    tone: "danger",
    terminal: true,
    icon: "CalendarX",
    i18nKey: "ui.stages.no_show",
  },
  rejected: {
    tone: "danger",
    terminal: true,
    icon: "CircleX",
    i18nKey: "ui.stages.rejected",
  },
  did_not_start: {
    tone: "danger",
    terminal: true,
    icon: "Ban",
    i18nKey: "ui.stages.did_not_start",
  },
  left_before_30d: {
    tone: "danger",
    terminal: true,
    icon: "LogOut",
    i18nKey: "ui.stages.left_before_30d",
  },
};

export interface HeatmapStep {
  id: "danger" | "warning" | "neutral" | "mint" | "success";
  minScore: number;
  maxScore: number;
  bgColor: string;
  textColor: string;
  bgClass: string;
  textClass: string;
}

export const HEATMAP_SCALE = {
  steps: [
    {
      id: "danger",
      minScore: 0,
      maxScore: 39,
      bgColor: THEME_COLORS.dangerBg,
      textColor: THEME_COLORS.danger,
      bgClass: "bg-danger-bg",
      textClass: "text-danger",
    },
    {
      id: "warning",
      minScore: 40,
      maxScore: 54,
      bgColor: THEME_COLORS.warningBg,
      textColor: THEME_COLORS.warning,
      bgClass: "bg-warning-bg",
      textClass: "text-warning",
    },
    {
      id: "neutral",
      minScore: 55,
      maxScore: 69,
      bgColor: THEME_COLORS.surfaceSubtle,
      textColor: THEME_COLORS.text,
      bgClass: "bg-surface-subtle",
      textClass: "text-text",
    },
    {
      id: "mint",
      minScore: 70,
      maxScore: 84,
      bgColor: THEME_COLORS.accent100,
      textColor: THEME_COLORS.accent700,
      bgClass: "bg-accent-100",
      textClass: "text-accent-700",
    },
    {
      id: "success",
      minScore: 85,
      maxScore: 100,
      bgColor: THEME_COLORS.successBg,
      textColor: THEME_COLORS.success,
      bgClass: "bg-success-bg",
      textClass: "text-success",
    },
  ] satisfies readonly HeatmapStep[],
  insufficientData: {
    defaultMinSample: 5,
    className: "heatmap-insufficient",
    labelKey: "ui.insufficientData",
  },
} as const;
