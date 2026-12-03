# DESIGN SYSTEM — Aqua Recruiter Tracker

## 0. Rules for agents

- All colors, radii, spacing, elevation, and typography come from tokens in `src/app/globals.css` and `src/lib/theme/theme.ts`. **Zero raw hex values, zero arbitrary pixel values (`w-[137px]`), and zero physical `left`/`right` properties** in components.
- Brand identity lives exclusively in `src/lib/theme/theme.ts` and `src/app/globals.css`. Changing the brand means editing only those two files.
- Every UI component is built from `src/components/ui/*` primitives (`Radix UI` + Tailwind v4 `@theme inline`). Never hand-build one-off duplicates inside feature folders.
- Before creating or modifying any UI primitive or screen, consult `.agents/skills/ui-ux-pro-max/SKILL.md` (`python3 .agents/skills/ui-ux-pro-max/scripts/search.py ...`) and verify the Pre-Delivery Checklist in §10 below.

---

## 1. Brand Identity (Extracted from Official Logo)

- **Company:** Aqua Technology International (`https://aqua-waterfilter.com`)
- **Logo asset:** `public/brand/aqua-logo.png` (copied from `Aqua-logo-1-1.png`)
- **Sampled logo colors (measured directly from `Aqua-logo-1-1.png`):**
  - Deep Royal Blue (droplet circle & `TECHNOLOGY INTERNATIONAL` wordmark): `#0B50A2`, `#0067B2`
  - Ocean Aqua (3D bevel): `#0081B0` (WCAG-AA adjusted to `#007AA8` for normal text on white/canvas)
  - Sky Aqua (`AQUA` letters & water droplet): `#27B3E7`, `#33BDEE`
  - Fresh Leaf Green (`Q` ring & `A` accents): `#7BC247`, `#83C44A`
- **Visual Direction (`ui-ux-pro-max` Synthesis):**
  - **Style:** Clean, high-clarity **Data-Dense Operational Dashboard** blended with **Minimalism & Swiss Grid** discipline — lots of clean water-tinted breathing room, restrained palette, crisp tabular numbers, and a single dominant primary CTA blue with fresh leaf-green accent reserved for progress & achievement.
  - **Tone:** Trustworthy, calm, daily work tool. Clarity and speed over ornament.

---

## 2. Color Tokens (WCAG AA Verified)

Light mode is the v1 baseline. All tokens live in `:root` and `@theme inline` inside `src/app/globals.css` and are mirrored as typed constants in `src/lib/theme/theme.ts`.

```css
/* Brand Blues (from Aqua Technology International droplet & wordmark) */
--brand-700: #0B50A2;   /* Hover/active primary CTA, deep emphasis (7.83:1 on white) */
--brand-600: #0067B2;   /* Primary CTA, active nav, links, focus ring (5.86:1 on white, 5.58:1 on --bg) */
--brand-500: #007AA8;   /* Ocean aqua mid — secondary brand text/icons (4.83:1 on white, 4.59:1 on --bg) */
--brand-400: #27B3E7;   /* Logo sky aqua — decorative droplet icons, chart accents, borders; NEVER small text on white; pair with --text (#0E2A3B = 6.15:1) */
--brand-100: #DCEFF9;   /* Soft aqua chip/highlight fill (use --brand-600 or --brand-700 text) */
--brand-50:  #F0F8FD;   /* Subtle aqua tint surface */

/* Brand Leaf-Green Accent (from Aqua Q-ring & A-triangles) */
--accent-700: #1A3D0B;  /* High-contrast dark green text on --accent-500 (5.62:1) & --accent-100 (10.74:1) */
--accent-600: #43801D;  /* Accessible leaf green text/icons on white (4.83:1) & --bg (4.60:1) */
--accent-500: #7BC247;  /* Logo fresh leaf green — progress bar fills, positive momentum badges (pair with --accent-700 text) */
--accent-100: #E6F5D9;  /* Soft leaf-green tint surface */

/* Surfaces & Neutrals */
--bg:             #F5FAFD; /* App canvas */
--surface:        #FFFFFF; /* Primary cards, sheets, tables */
--surface-subtle: #EEF6FA; /* Table headers, nested wells, striped fallback base */
--border:         #D5E6F0; /* Hairline borders & dividers */
--border-strong:  #B0CEDF; /* Input borders & hover separators */
--text:           #0E2A3B; /* Deep marine ink (14.86:1 on white, 14.14:1 on --bg) */
--text-muted:     #4B6778; /* Secondary labels & metadata (5.98:1 on white, 5.69:1 on --bg) */

/* Semantic Status Pairs (every text/bg pair >= 4.5:1 WCAG AA) */
--success:    #16804B;  --success-bg: #DCFCE7;  /* 4.53:1 paired; 4.97:1 on white */
--warning:    #B45309;  --warning-bg: #FEF3C7;  /* 4.51:1 paired; 5.02:1 on white */
--danger:     #C82829;  --danger-bg:  #FEE2E2;  /* 4.53:1 paired; 5.54:1 on white */
--info:       #0067B2;  --info-bg:    #E0F2FE;  /* 5.11:1 paired */
```

### Usage Guardrails
- **Never** use `--brand-400` (`#27B3E7`) or `--accent-500` (`#7BC247`) as small text color on white (`#FFFFFF`) or `--bg` (`#F5FAFD`). Use `--brand-600`/`--brand-500` and `--accent-600` for readable text, and pair filled `--brand-400` / `--accent-500` badges with `--text` (`#0E2A3B`) or `--accent-700` (`#1A3D0B`).
- **Dark mode:** Deferred out of v1 (`PRD.md` / `DESIGN_SYSTEM.md`), but all components consume CSS variables so dark tokens can be layered cleanly later.

### Funnel & Stage Colors (18 Stages)
Use a calm, monotonic progression from neutral → info → brand → accent → success, reserving `--danger` **strictly** for negative terminal outcomes. Every stage badge (`StageChip`) MUST display a localized text label (and optional Lucide icon) — **never color alone**.
- **Initial / Screening (`new`, `contacted`):** `--surface-subtle` / `--text-muted`
- **Active Pipeline (`interested`, `interview_scheduled`, `interview_attended`, `sent_to_manager`):** `--info-bg` / `--info` and `--brand-100` / `--brand-700`
- **Accepted / Onboarding (`accepted`, `contract_signed`, `training_attended`, `working`):** `--accent-100` / `--accent-700`
- **Matured Success (`retained_30d`):** `--success-bg` / `--success`
- **Negative Terminals (`not_interested`, `unreachable`, `wrong_number`, `no_show`, `rejected`, `did_not_start`, `left_before_30d`):** `--danger-bg` / `--danger`

### Score & Heatmap 5-Step Scale
Five accessible steps: `danger` (<40) → `warning` (40–54) → `neutral` (`--surface-subtle`, 55–69) → `mint` (`--accent-100`, 70–84) → `success` (`--success-bg`, 85–100).
- Every heatmap cell **always** renders both the score and sample size (`78 · n=9`).
- Cells below `min_sample` (default `5`) use the diagonal striped neutral pattern (`.heatmap-insufficient`) and an explicit `"بيانات غير كافية"` / `"Insufficient data"` label — never a false percentage verdict.

---

## 3. Typography & Numeric Discipline

- **Primary Font:** `IBM Plex Sans Arabic` via `next/font/google` (`--font-ibm-plex-arabic`, weights `400`, `500`, `600`, `700`), fallback `Tahoma, system-ui, sans-serif`.
- **Digits:** Western Arabic numerals (`0–9`) enforced throughout (`font-variant-numeric: tabular-nums` on all KPI numbers, funnel counts, percentages, phone inputs, dates, and table columns).
- **Scale & Line Height:**
  - `12px` (`text-xs`): helper text, table meta, sample denominators (`80% · 8 من 10`)
  - `14px` (`text-sm`): UI labels, form controls, compact table cells (line-height `1.5`)
  - `16px` (`text-base`): primary body copy (line-height `1.65` for Arabic legibility)
  - `18px` (`text-lg`): card headers, section titles (line-height `1.45`)
  - `20px` (`text-xl`): screen subtitles
  - `24px` (`text-2xl`): page titles (line-height `1.35`)
  - `30px` (`text-3xl`): hero KPI figures
- **Weights:** `400` body, `500` labels/buttons, `600` card/page headings, `700` KPI numbers only. Avoid ultra-light weights (`<400`).

---

## 4. Layout, RTL & Mobile Ergonomics

- **RTL Default:** `<html lang="ar" dir="rtl">` by default (and `<html lang="en" dir="ltr">` when switched).
- **Logical CSS Only:** `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `rounded-s-*`, `rounded-e-*`, `border-s`, `border-e`. Directional Lucide icons (arrows, chevrons, back/forward) must use `rtl:rotate-180` or directional variants where appropriate.
- **Spacing Scale (`ui-ux-pro-max` Dashboard Rhythm):** `4px` (`1`), `8px` (`2`), `12px` (`3`), `16px` (`4`), `24px` (`6`), `32px` (`8`), `48px` (`12`). Maintain ≥ `8px` (`gap-2`) between adjacent touch targets.
- **Radii:** `8px` (`rounded-md`, inputs & buttons), `12px` (`rounded-lg`, cards & sheets), `9999px` (`rounded-full`, chips, avatars, pills).
- **Elevation:** Flat border-first surfaces (`1px solid var(--border)`). One subtle card shadow (`0 1px 2px 0 rgb(14 42 59 / 0.05)`) and one popover/sheet shadow (`0 8px 24px -4px rgb(14 42 59 / 0.12)`). No heavy shadows or decorative gradients.
- **Breakpoints & Shell:**
  - Mobile (`< 768px`, tested down to `375px`): single-column flow, no horizontal page overflow, sticky bottom tab bar (≤ 5 tabs, safe-area inset aware `pb-[env(safe-area-inset-bottom)]`), bottom padding compensation (`pb-24`) so fixed navigation never obscures cards or CTAs.
  - Desktop (`>= 768px` / `1024px` / `1440px`): fixed RTL start sidebar (`w-64`), main content container `max-w-[1200px] mx-auto`.
- **Touch Targets & Thumb Zone:** Minimum `44×44px` (`min-h-11 min-w-11`) on all mobile interactive elements (buttons, tabs, sheet actions, call/WhatsApp buttons, checkboxes). Primary recruiter actions (Add candidate, Call, WhatsApp, Log outcome) sit in the bottom thumb zone or inside bottom sheets.

---

## 5. Charts & Data Visualization Rules (`ui-ux-pro-max`)

- **Library:** `recharts` for Funnel, Trend, and Source charts; CSS Grid + semantic `<table role="grid">` fallback for the Recruiter × Family Heatmap.
- **Sequential Funnel (3–8 stages):** Show stage label, raw count, and step-to-step conversion % visibly — never rely on color gradients alone. Highlight the sharpest drop-off visually with text badge.
- **Rate Denominator Rule:** Every percentage prints its numerator/denominator alongside it (e.g., `80% · 8 من 10` or `80% · 8 of 10`).
- **Accessibility:** Interactive tooltips on hover/focus (`Tab`-focusable data summaries or companion accessible table/list fallback), legend always labeled in text, `dir="ltr"` wrapper only on SVG coordinate axes where Recharts needs geometric stability while preserving RTL tooltips and Arabic labels.

---

## 6. Component Inventory (`src/components/ui/`)

- **Batch 1 (`F-02`):** `Button` (primary, secondary, ghost, danger, icon; min 44px touch target), `Input`, `PhoneInput` (Egypt `+20` prefix badge, normalizes Arabic/Latin digits on blur), `PinInput` (6-digit numeric keypad `inputMode="numeric"`, supports paste), `Select`, `Textarea`, `Checkbox`, `Switch`, `Label`, `Card`, `Badge`, `StageChip` (all 18 stages), `Dialog`, `Drawer` (mobile bottom sheet / desktop dialog), `Toast` (Sonner RTL), `Skeleton`, `EmptyState`.
- **Batch 2 (`F-03`):** `Stat`, `Tabs`, `Table` (responsive: becomes stacked cards on `<640px`), `Avatar`, `DateRangePicker` (`Africa/Cairo`, week starts Saturday), `ProgressBar`, `RankRow`, `FunnelChart`, `TrendChart`, `Heatmap`, `Combobox`, `Tooltip`, `Pagination`, `Timeline`, `Kanban`.
- Every component must gracefully handle: `loading`, `empty`, `error`, `disabled`, `cursor-pointer` on interactive controls, and long Arabic strings (`min-w-0`, wrapping/truncation without breaking layout).

---

## 7. Interaction Patterns

- **Quick-add candidate (<20s mobile flow):** Bottom sheet with `PhoneInput`, `source` select, open `request` select, optional `full_name`. Single thumb submit. Inline validation on blur; duplicate claim-window collision shows friendly conflict message without leaking the other recruiter's notes.
- **Call flow:** Tap `Call` (`tel:`) or `WhatsApp` (`wa.me`) → return to app → call result bottom sheet with large (`min-h-12`) outcome buttons → optional note → quick next follow-up pills (`اليوم` / `غداً` / `بعد 3 أيام` / `تاريخ مخصص`).
- **Admin Pending queue:** 4 grouped actionable lists (`بانتظار قرار المدير` / `بانتظار توقيع العقد` / `بانتظار التدريب وبدء العمل` / `استحقاق متابعة 30 يوم`) with one-tap confirm/reject, event date defaulting to today (`Africa/Cairo`), and optional `paper_ref`.
- **Leaderboard:** Current user's row pinned and subtly highlighted in `--brand-50`; top 3 get calm crown/medal icon accents; encouraging tone with **zero** red/shaming last-place styling.
- **Empty states:** One crisp Arabic/English sentence explaining the next action + one primary CTA button.

---

## 8. Motion & Transitions

- **Subtle & Fast:** `150ms cubic-bezier(0.2, 0, 0, 1)` for hover/focus/press opacity/color transitions (no layout-shifting scale/padding jumps); `200ms` enter / `150ms` exit for sheets and dialogs.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables non-essential animations and collapses transition durations to `0.01ms`.

---

## 9. Anti-Patterns to Avoid

1. **No emojis as UI icons** (use `lucide-react` vector icons exclusively, `aria-hidden="true"` beside text, explicit `aria-label` for icon-only buttons).
2. **No raw hex colors** (`#...`) or `rgb(...)` literals inside `src/components/**` or `src/app/**` pages — tokens only.
3. **No horizontal scrolling** on `375px` mobile viewports (`overflow-x-hidden` on shell + responsive card fallback for tables).
4. **No placeholder-only inputs** — every input has a visible `<Label>` and error text tied via `aria-describedby`.
5. **No silent loading states** — every mutation shows spinner + disabled submit button (preventing double submits); every async list renders matching `Skeleton` geometry (`CLS < 0.1`).
6. **No exposed phone numbers** in URLs, logs, analytics views, or the `viewer` role UI.

---

## 10. Pre-Delivery Quality Checklist (Mandatory for Every UI Task)

- [ ] Icons are `lucide-react` SVGs (`aria-hidden="true"` when decorative, `aria-label` when standalone) — zero structural emojis.
- [ ] Interactive elements have `cursor-pointer`, visible `2px` `--brand-600` focus-visible rings, and ≥ `44×44px` tap targets with ≥ `8px` spacing.
- [ ] All text/background pairs meet WCAG AA (`>= 4.5:1` normal text, `>= 3.0:1` large/UI).
- [ ] Zero raw hex values or physical `left`/`right` CSS classes; pure RTL logical utilities verified.
- [ ] Works cleanly at `375px` (mobile), `768px`, `1024px`, and `1440px` without clipping or horizontal overflow.
- [ ] `loading`, `empty`, `error`, `disabled`, and `prefers-reduced-motion` states verified.
- [ ] All user-facing copy resides in `messages/<lane>.ar.json` and `.en.json`; Arabic-first copy with Western digits (`tabular-nums`).
