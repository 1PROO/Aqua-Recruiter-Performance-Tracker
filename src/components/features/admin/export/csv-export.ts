import { formatCairoDate, type DateInput, type DateLocale } from "@/lib/dates";
import type { CandidateStage } from "@/lib/theme/theme";

export type ExportReportType = "funnel" | "sources" | "candidates";
export type CsvLocale = DateLocale;
export type CsvCellValue = string | number | boolean | null | undefined;

export const CSV_UTF8_BOM = "\uFEFF";

const FORMULA_INJECTION_RAW_RE = /^[=+\-@\t\r]/;
const FORMULA_INJECTION_TRIMMED_RE = /^[=+\-@]/;
const RFC4180_NEEDS_QUOTING_RE = /[",\r\n]/;

const STAGE_LABELS: Record<CandidateStage, { ar: string; en: string }> = {
  new: { ar: "جديد", en: "New" },
  contacted: { ar: "تم التواصل", en: "Contacted" },
  interested: { ar: "مهتم", en: "Interested" },
  interview_scheduled: { ar: "مقابلة محددة", en: "Interview Scheduled" },
  interview_attended: { ar: "حضر المقابلة", en: "Interview Attended" },
  sent_to_manager: { ar: "مُرسل للمدير", en: "Sent to Manager" },
  accepted: { ar: "مقبول", en: "Accepted" },
  contract_signed: { ar: "وقّع العقد", en: "Contract Signed" },
  training_attended: { ar: "حضر التدريب", en: "Training Attended" },
  working: { ar: "بدأ العمل", en: "Working" },
  retained_30d: { ar: "مستمر 30 يوم", en: "Retained 30d" },
  not_interested: { ar: "غير مهتم", en: "Not Interested" },
  unreachable: { ar: "لا يمكن الوصول", en: "Unreachable" },
  wrong_number: { ar: "رقم خاطئ", en: "Wrong Number" },
  no_show: { ar: "لم يحضر", en: "No Show" },
  rejected: { ar: "مرفوض", en: "Rejected" },
  did_not_start: { ar: "لم يبدأ العمل", en: "Did Not Start" },
  left_before_30d: { ar: "ترك قبل 30 يوم", en: "Left Before 30d" },
};

const FUNNEL_HEADERS: Record<CsvLocale, readonly string[]> = {
  ar: [
    "أخصائي التوظيف",
    "النتيجة",
    "حالة التقييم",
    "حجم العينة",
    "المسجلون",
    "المكالمات",
    "المكالمات المجابة",
    "نسبة الوصول (%)",
    "المقابلات المجدولة",
    "المقابلات الحاضرة",
    "نسبة الحضور (%)",
    "العقود الموقعة",
    "المستمرون 30 يوماً",
    "استحقاق 30 يوماً",
    "من تاريخ",
    "إلى تاريخ",
  ],
  en: [
    "Recruiter",
    "Score",
    "Score Status",
    "Sample Size",
    "Registered",
    "Calls",
    "Answered Calls",
    "Reach Rate (%)",
    "Interviews Scheduled",
    "Interviews Attended",
    "Show Rate (%)",
    "Contracts Signed",
    "Retained 30d",
    "Retention Matured",
    "Period From",
    "Period To",
  ],
};

const SOURCES_HEADERS: Record<CsvLocale, readonly string[]> = {
  ar: [
    "المصدر",
    "الحالة",
    "المسجلون",
    "المكالمات",
    "المكالمات المجابة",
    "نسبة الوصول (%)",
    "المقابلات المجدولة",
    "المقابلات الحاضرة",
    "نسبة الحضور (%)",
    "المقبولون",
    "العقود الموقعة",
    "نسبة التعاقد (%)",
    "بدء العمل",
    "المستمرون 30 يوماً",
    "استحقاق 30 يوماً",
    "نسبة الاستبقاء (%)",
    "آخر نشاط",
  ],
  en: [
    "Source",
    "Status",
    "Registered",
    "Calls",
    "Answered Calls",
    "Reach Rate (%)",
    "Interviews Scheduled",
    "Interviews Attended",
    "Show Rate (%)",
    "Accepted",
    "Contracts Signed",
    "Contract Rate (%)",
    "Work Started",
    "Retained 30d",
    "Retention Matured",
    "Retention Rate (%)",
    "Last Activity",
  ],
};

const CANDIDATES_HEADERS_BEFORE_PHONE: Record<CsvLocale, readonly string[]> = {
  ar: ["المعرّف", "الاسم الكامل"],
  en: ["ID", "Full Name"],
};

const CANDIDATES_PHONE_HEADER: Record<CsvLocale, string> = {
  ar: "رقم الهاتف",
  en: "Phone",
};

const CANDIDATES_HEADERS_AFTER_PHONE: Record<CsvLocale, readonly string[]> = {
  ar: [
    "المرحلة",
    "الوظيفة",
    "عائلة الوظائف",
    "المصدر",
    "أخصائي التوظيف",
    "القسم",
    "تاريخ التسجيل",
    "تاريخ آخر تحديث للمرحلة",
  ],
  en: [
    "Stage",
    "Job",
    "Job Family",
    "Source",
    "Recruiter",
    "Department",
    "Created At",
    "Stage Changed At",
  ],
};

export interface FunnelCsvRow {
  recruiterName: string;
  score: number | null;
  isProvisional: boolean;
  hasSufficientSample: boolean;
  sampleCount: number;
  registeredCount: number;
  callsCount: number;
  answeredCallsCount: number;
  reachRatePct: number | null;
  interviewsScheduledCount: number;
  interviewsAttendedCount: number;
  showRatePct: number | null;
  contractsSignedCount: number;
  retained30dCount: number;
  retentionMaturedCount: number;
  periodStart?: DateInput | null;
  periodEnd?: DateInput | null;
}

export interface SourcesCsvRow {
  sourceName: string;
  isActive: boolean;
  registeredCount: number;
  callsCount: number;
  answeredCallsCount: number;
  reachRatePct: number | null;
  interviewsScheduledCount: number;
  interviewsAttendedCount: number;
  showRatePct: number | null;
  acceptedCount: number;
  contractsSignedCount: number;
  contractRatePct: number | null;
  workStartedCount: number;
  retained30dCount: number;
  retentionMaturedCount: number;
  retentionRatePct: number | null;
  lastActivityAt?: DateInput | null;
}

export interface CandidatesCsvRow {
  id: string;
  fullName: string | null;
  phone?: string | null;
  stage: CandidateStage | string;
  jobTitle: string;
  familyName: string;
  sourceName: string;
  recruiterName: string;
  department: string;
  createdAt: DateInput | null;
  stageChangedAt: DateInput | null;
}

export interface BuildFunnelCsvOptions {
  rows: readonly FunnelCsvRow[];
  locale?: CsvLocale;
}

export interface BuildSourcesCsvOptions {
  rows: readonly SourcesCsvRow[];
  locale?: CsvLocale;
}

export interface BuildCandidatesCsvOptions {
  rows: readonly CandidatesCsvRow[];
  includePhone: boolean;
  locale?: CsvLocale;
}

/**
 * Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`
 * in raw or leading-whitespace-trimmed form) and applies RFC 4180 CSV quoting.
 */
export function sanitizeCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) {
    return "";
  }

  let raw: string;
  if (typeof value === "number") {
    raw = Number.isFinite(value) ? String(value) : "";
  } else if (typeof value === "boolean") {
    raw = value ? "true" : "false";
  } else {
    raw = value;
  }

  if (raw.length === 0) {
    return "";
  }

  const neutralized =
    FORMULA_INJECTION_RAW_RE.test(raw) || FORMULA_INJECTION_TRIMMED_RE.test(raw.trimStart())
      ? `'${raw}`
      : raw;

  if (RFC4180_NEEDS_QUOTING_RE.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }

  return neutralized;
}

/**
 * Serializes headers and data rows into an RFC 4180 CSV string with UTF-8 BOM.
 */
export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly CsvCellValue[])[],
): string {
  const headerLine = headers.map((cell) => sanitizeCsvCell(cell)).join(",");
  const dataLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return `${CSV_UTF8_BOM}${[headerLine, ...dataLines].join("\r\n")}`;
}

function safeFormatCairoDate(value: DateInput | null | undefined, locale: CsvLocale): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  try {
    return formatCairoDate(value, locale);
  } catch {
    return "";
  }
}

function formatScoreStatus(row: FunnelCsvRow, locale: CsvLocale): string {
  if (!row.hasSufficientSample || row.score === null) {
    return locale === "en" ? "Insufficient data" : "بيانات غير كافية";
  }
  if (row.isProvisional) {
    return locale === "en" ? "Provisional" : "مؤقت";
  }
  return locale === "en" ? "Final" : "مكتمل";
}

function formatActiveStatus(isActive: boolean, locale: CsvLocale): string {
  if (locale === "en") {
    return isActive ? "Active" : "Inactive";
  }
  return isActive ? "مفعّل" : "معطّل";
}

function formatStageLabel(stage: string, locale: CsvLocale): string {
  const entry = STAGE_LABELS[stage as CandidateStage];
  return entry ? entry[locale] : stage;
}

/**
 * Builds the UTF-8 BOM CSV string for the recruiter funnel report.
 * Contains zero candidate phone numbers.
 */
export function buildFunnelCsv({ rows, locale = "ar" }: BuildFunnelCsvOptions): string {
  const headers = FUNNEL_HEADERS[locale];
  const serializedRows = rows.map((row) => [
    row.recruiterName,
    row.score ?? "",
    formatScoreStatus(row, locale),
    row.sampleCount,
    row.registeredCount,
    row.callsCount,
    row.answeredCallsCount,
    row.reachRatePct ?? "",
    row.interviewsScheduledCount,
    row.interviewsAttendedCount,
    row.showRatePct ?? "",
    row.contractsSignedCount,
    row.retained30dCount,
    row.retentionMaturedCount,
    safeFormatCairoDate(row.periodStart, locale),
    safeFormatCairoDate(row.periodEnd, locale),
  ]);

  return serializeCsv(headers, serializedRows);
}

/**
 * Builds the UTF-8 BOM CSV string for the sources/platforms report.
 * Contains zero candidate phone numbers.
 */
export function buildSourcesCsv({ rows, locale = "ar" }: BuildSourcesCsvOptions): string {
  const headers = SOURCES_HEADERS[locale];
  const serializedRows = rows.map((row) => [
    row.sourceName,
    formatActiveStatus(row.isActive, locale),
    row.registeredCount,
    row.callsCount,
    row.answeredCallsCount,
    row.reachRatePct ?? "",
    row.interviewsScheduledCount,
    row.interviewsAttendedCount,
    row.showRatePct ?? "",
    row.acceptedCount,
    row.contractsSignedCount,
    row.contractRatePct ?? "",
    row.workStartedCount,
    row.retained30dCount,
    row.retentionMaturedCount,
    row.retentionRatePct ?? "",
    safeFormatCairoDate(row.lastActivityAt, locale),
  ]);

  return serializeCsv(headers, serializedRows);
}

/**
 * Builds the UTF-8 BOM CSV string for the candidates report.
 * When `includePhone` is false (e.g. viewer role), the phone column is
 * strictly omitted from both headers and row cells.
 */
export function buildCandidatesCsv({
  rows,
  includePhone,
  locale = "ar",
}: BuildCandidatesCsvOptions): string {
  const before = CANDIDATES_HEADERS_BEFORE_PHONE[locale];
  const after = CANDIDATES_HEADERS_AFTER_PHONE[locale];
  const headers = includePhone
    ? [...before, CANDIDATES_PHONE_HEADER[locale], ...after]
    : [...before, ...after];

  const unnamed = locale === "en" ? "Unnamed" : "بدون اسم";

  const serializedRows = rows.map((row) => {
    const startCells: CsvCellValue[] = [row.id, row.fullName?.trim() || unnamed];
    const endCells: CsvCellValue[] = [
      formatStageLabel(row.stage, locale),
      row.jobTitle,
      row.familyName,
      row.sourceName,
      row.recruiterName,
      row.department,
      safeFormatCairoDate(row.createdAt, locale),
      safeFormatCairoDate(row.stageChangedAt, locale),
    ];

    if (includePhone) {
      return [...startCells, row.phone ?? "", ...endCells];
    }

    return [...startCells, ...endCells];
  });

  return serializeCsv(headers, serializedRows);
}
