# Graph Report - Aqua Recruiter Performance Tracker  (2026-12-04)

## Corpus Check
- 339 files · ~363,269 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: .csv 53, (none) 3, .example 1)

## Summary
- 4077 nodes · 8828 edges · 209 communities (162 shown, 47 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4b8cc738`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [id]/actions.ts
- scripts/core.py
- ShadcnInstaller
- ui/index.ts
- gray
- slide_search_core.py
- Tailwind CSS Utility Reference
- 20261203190000_core_tables_and_indexes.sql
- requests-manager.tsx
- candidates/actions.ts
- validate_data.py
- vitest
- isSupabaseConfigured
- Brand Guidelines v1.0
- [id]/page.tsx
- Design
- Canvas Design System
- DesignSystemGenerator
- Prerequisites
- json
- Form & Input Components
- Tailwind CSS Responsive Design
- icon/generate.py
- Typography Specifications
- design_system.py
- settings/actions.ts
- Logo Usage Rules
- Component Specifications
- html-token-validator.py
- shadcn/ui Accessibility Patterns
- route.ts
- PRD — Aqua Recruiter Performance Tracker
- vitest
- middleware.ts
- Asset Approval Checklist
- Logo AI Prompt Engineering
- settings/actions.ts
- Color Palette Management
- CIP Deliverable Guide
- States and Variants
- UI Styling Skill
- profile-helpers.ts
- PendingQueueView
- use-pwa-install.ts
- Workflow
- csv
- dependencies
- Design System
- Tailwind CSS Customization
- package.json
- pending/actions.ts
- test_native_desktop_stack_freshness.py
- generate-slide.py
- spacing
- TestTailwindConfigGenerator
- settings-manager.tsx
- Badge
- steps
- Routing by Task Type
- shadcn/ui Theming & Customization
- devDependencies
- Button
- compilerOptions
- Asset Organization Guide
- Primary Color Meanings
- Core Logo Types
- fetch-background.py
- color
- @vitejs/plugin-react
- 3. Logo Usage
- Brand Consistency Checklist
- CIP Mockup Prompt Engineering
- Color Semantics
- behavior-schemas.ts
- TestWebStackFreshness
- dates.ts
- Design Principles
- Design Principles
- fontSize
- DESIGN SYSTEM — Aqua Recruiter Tracker
- recruiters/actions.ts
- extract-colors.cjs
- CIP Design Reference
- Icon Design Reference
- Copywriting Formulas
- Copywriting Formulas
- test_design_system_mode.py
- CatalogRefreshTest
- scoring/index.ts
- MockResizeObserver
- admin-analytics-view.test.tsx
- seed_demo.mjs
- Banner Design - Multi-Format Creative Banner System
- Messaging Framework
- Brand Voice Framework
- validate-asset.cjs
- Layout Patterns
- Tailwind Integration
- radius
- Layout Patterns
- TailwindConfigGenerator
- update.md
- Logo Design Reference
- Token Architecture
- design-tokens-starter.json
- .test_node_check_parses_generated_config
- SettingsManager
- TestDomainDetection
- badges.ts
- recommendations.ts
- test_style_taxonomy.py
- AGENTS.md — Operating Rules for Aqua Recruiter Performance Tracker
- Primitive Tokens
- embed-tokens.cjs
- validate-tokens.cjs
- card
- GIT_WORKFLOW.md — Safe parallel work and easy rollback
- scripts
- zod
- STACK — Aqua Recruiter Tracker
- Core Visual Elements
- inject-brand-context.cjs
- CIP Design Style Guide
- main
- sync-brand-to-tokens.cjs
- Brand
- Slide Strategies
- Component Tokens
- generate-tokens.cjs
- button
- duration
- Slide Strategies
- analytics-helpers.ts
- PROGRESS.md — Living state (edited by the orchestrator only)
- pending/page.tsx
- eslint.config.mjs
- home-requests-helpers.ts
- Slides Reference
- HTML Slide Template
- HTML Slide Template
- TASKS.md — Backlog (edited by the orchestrator only)
- Slides
- recruiter-recommendation-card.test.tsx
- BM25
- input
- TestThresholdGate
- allowBuilds
- padding-y
- xl
- pending-queue-view.test.tsx
- $type
- radius
- lg
- sm
- none
- 16
- 1
- 3
- requireActiveAdmin
- 8
- destructive
- pending-schemas.ts
- behavior-ratings-manager.test.tsx
- app-shell.tsx
- destructive-foreground
- slides-create.md
- create.md
- postcss.config.mjs
- muted
- vitest
- primary-foreground
- TestSearchDomains
- logo/search.py
- permissions.ts
- Card
- settings-manager.test.tsx
- BM25
- ring
- secondary-foreground
- settings/page.tsx
- next.config.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 122 edges
2. `react` - 75 edges
3. `next-intl` - 70 edges
4. `Card()` - 69 edges
5. `CardContent()` - 69 edges
6. `SettingsManager()` - 64 edges
7. `isSupabaseConfigured()` - 60 edges
8. `next` - 59 edges
9. `createClient()` - 59 edges
10. `TailwindConfigGenerator` - 58 edges

## Surprising Connections (you probably didn't know these)
- `TestGeneratedConfigIsValidJs` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .agents/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .agents/skills/ui-styling/scripts/tailwind_config_gen.py
- `TestTailwindConfigGenerator` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .agents/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .agents/skills/ui-styling/scripts/tailwind_config_gen.py
- `TestEndToEndCoherence` --uses--> `DesignSystemGenerator`  [INFERRED]
  .agents/skills/ui-ux-pro-max/scripts/tests/test_design_system_mode.py → .agents/skills/ui-ux-pro-max/scripts/design_system.py
- `SafePendingCandidateQueryRow` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/admin/pending/page.tsx → src/lib/theme/theme.ts
- `FollowupCandidateJoin` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/theme/theme.ts

## Import Cycles
- None detected.

## Communities (209 total, 47 thin omitted)

### Community 0 - "[id]/actions.ts"
Cohesion: 0.08
Nodes (56): CandidateMutationResult, fetchCandidateWithTrack(), getAuthorizedMutatingClient(), isRpcOk(), logCallAction(), recordInterviewAttendanceAction(), recordRecruiterDecisionAction(), recruiterTransitionAction() (+48 more)

### Community 1 - "scripts/core.py"
Cohesion: 0.06
Nodes (31): BM25, _contains_phrase(), detect_domain(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _exact_stack_identifier(), _file_signature() (+23 more)

### Community 2 - "ShadcnInstaller"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 3 - "ui/index.ts"
Cohesion: 0.06
Nodes (59): class-variance-authority, radix-ui, react, Avatar(), AvatarProps, avatarVariants, getAvatarInitials(), BadgeProps (+51 more)

### Community 4 - "gray"
Cohesion: 0.05
Nodes (53): $type, $value, $type, $value, $type, $value, $type, $value (+45 more)

### Community 5 - "slide_search_core.py"
Cohesion: 0.08
Nodes (17): format_context(), format_result(), main(), BM25, calculate_pattern_break(), detect_domain(), get_background_config(), get_color_for_emotion() (+9 more)

### Community 6 - "Tailwind CSS Utility Reference"
Cohesion: 0.05
Nodes (43): Arbitrary Values, Aspect Ratio, Background Colors, Border Color, Border Radius, Border Style, Border Width, Borders (+35 more)

### Community 7 - "20261203190000_core_tables_and_indexes.sql"
Cohesion: 0.08
Nodes (41): idx_jobs_family_id, idx_jobs_is_active, idx_profiles_is_active, idx_profiles_role, public.job_families, public.jobs, public.profiles, public.settings (+33 more)

### Community 8 - "requests-manager.tsx"
Cohesion: 0.09
Nodes (32): AdminHiringRequestItem, AdminRequestJobOption, computeHeadcountProgress(), normalizeAsciiDigits(), FormFieldKey, getFamilyName(), getJobTitle(), getPriorityBadgeVariant() (+24 more)

### Community 9 - "candidates/actions.ts"
Cohesion: 0.07
Nodes (51): CandidateRelationJob, CandidateRelationOwner, CandidateRelationRequest, CandidateRelationSource, extractInput(), formatAuthorizedPhone(), mapCandidateRow(), registerCandidateAction() (+43 more)

### Community 10 - "validate_data.py"
Cohesion: 0.07
Nodes (43): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _catalog_date(), _check_app_interface_contract(), _check_catalog_contract() (+35 more)

### Community 11 - "vitest"
Cohesion: 0.11
Nodes (27): AdminContext, changeHiringRequestStatusAction(), createHiringRequestAction(), mapValidationIssues(), MutateRequestActionResult, REQUEST_SELECT, RequestFieldKey, RequestsTranslator (+19 more)

### Community 12 - "isSupabaseConfigured"
Cohesion: 0.09
Nodes (53): next, AdminAnalyticsPage(), AdminAnalyticsPageProps, dynamic, fetchServerBehaviorRatings(), AdminContext, BehaviorFieldKey, BehaviorTranslator (+45 more)

### Community 13 - "Brand Guidelines v1.0"
Cohesion: 0.05
Nodes (37): 1. Color Palette, 2. Typography, 3. Logo Usage, 4. Voice & Tone, 5. Imagery Guidelines, 6. Design Components, Accessibility, AI Image Generation (+29 more)

### Community 14 - "[id]/page.tsx"
Cohesion: 0.08
Nodes (33): RawCandidateJoinRow, CandidateDetailPage(), CandidateDetailRow, dynamic, EventJoinRow, formatAuthorizedPhone(), JobFamilyJoin, JobJoin (+25 more)

### Community 15 - "Design"
Cohesion: 0.06
Nodes (35): Banner Design (Built-in), Banner: Design Rules, Banner: Quick Size Reference, Banner: Top Art Styles, Banner: Workflow, CIP Design (Built-in), CIP: Generate Brief, CIP: Generate Mockups (+27 more)

### Community 16 - "Canvas Design System"
Cohesion: 0.06
Nodes (35): 1. Visual Communication First, 2. Minimal Text Integration, 3. Expert Craftsmanship, 4. Systematic Patterns, Analog Meditation, Approach, Canvas Boundaries, Canvas Design System (+27 more)

### Community 17 - "DesignSystemGenerator"
Cohesion: 0.05
Nodes (14): DesignSystemGenerator, _resolve_dial(), apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), TestReasoningMatch, read_rows() (+6 more)

### Community 18 - "Prerequisites"
Cohesion: 0.06
Nodes (34): Accessibility, Available Domains, Available Stacks, Common Rules for Professional UI, Common Sticking Points, Example Workflow, How to Use This Skill, Icons & Visual Elements (+26 more)

### Community 19 - "json"
Cohesion: 0.07
Nodes (16): test_sync_parses_bundled_starter_template(), build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main() (+8 more)

### Community 20 - "Form & Input Components"
Cohesion: 0.06
Nodes (32): Accordion, Alert, Alert Dialog, Avatar, Badge, Button, Card, Checkbox (+24 more)

### Community 21 - "Tailwind CSS Responsive Design"
Cohesion: 0.06
Nodes (32): 1. Mobile-First Design, 2. Consistent Breakpoint Usage, 3. Test at Breakpoint Boundaries, 4. Use Container for Content Width, 5. Progressive Enhancement, 6. Avoid Too Many Breakpoints, Best Practices, Breakpoint System (+24 more)

### Community 22 - "icon/generate.py"
Cohesion: 0.10
Nodes (13): apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch(), generate_icon(), generate_sizes(), load_env(), main() (+5 more)

### Community 23 - "Typography Specifications"
Cohesion: 0.06
Nodes (30): Accessibility, Base System, Best Practices, Clean & Modern, Common Font Pairings, Contrast Requirements, CSS Implementation, Editorial (+22 more)

### Community 24 - "design_system.py"
Cohesion: 0.04
Nodes (18): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+10 more)

### Community 25 - "settings/actions.ts"
Cohesion: 0.08
Nodes (34): BULK_WEIGHT_KEYS, BulkWeightKey, bulkWeightsSchema, createJobFamilySchema, DECISION_TRACKS, DecisionTrack, DEFAULT_BULK_WEIGHTS, DEFAULT_SCORE_TARGETS (+26 more)

### Community 26 - "Logo Usage Rules"
Cohesion: 0.07
Nodes (28): Absolute Don'ts, Approved Backgrounds, Before Using Logo, Clear Space, Co-branding, Color Rules, Color Usage, Color Variants (+20 more)

### Community 27 - "Component Specifications"
Cohesion: 0.07
Nodes (28): Alert, Anatomy, Anatomy, Anatomy, Anatomy, Anatomy, Badge, Button (+20 more)

### Community 28 - "html-token-validator.py"
Cohesion: 0.13
Nodes (12): get_context(), is_allowed_exception(), is_allowed_rgba(), is_inside_block(), load_css_variables(), main(), print_result(), print_summary() (+4 more)

### Community 29 - "shadcn/ui Accessibility Patterns"
Cohesion: 0.07
Nodes (28): Accordion, Alert, ARIA Labels, Checkbox and Radio, Color Contrast, Command Palette Navigation, Component-Specific Patterns, Dialog/Modal Navigation (+20 more)

### Community 30 - "route.ts"
Cohesion: 0.05
Nodes (56): RFC-4180, dynamic, ExportQuerySchema, formatExportPhone(), GET(), isWithinTimestampBounds(), optionalParam(), resolveExportLocale() (+48 more)

### Community 31 - "PRD — Aqua Recruiter Performance Tracker"
Cohesion: 0.07
Nodes (27): 10. Non-goals (v1), 11. Phases, 12. Assumptions to confirm with the client, 13. Success criteria, 1. Purpose, 2. Users and roles, 3. Language and branding, 4.1 Decision track (who interviews and decides) (+19 more)

### Community 32 - "vitest"
Cohesion: 0.14
Nodes (24): fetchAuditLogsAction(), FetchAuditLogsResult, AdminAuditPage(), dynamic, resolveNonDeveloperRedirect(), AuditLogViewerProps, messages, renderViewer() (+16 more)

### Community 33 - "middleware.ts"
Cohesion: 0.10
Nodes (21): @supabase/ssr, SafeCandidateQueryRow, AdminProfileRowInput, isApiRoute(), isPublicRoute(), isValidSupabaseConfig(), jsonErrorWithCookies(), PUBLIC_ROUTES (+13 more)

### Community 34 - "Asset Approval Checklist"
Cohesion: 0.08
Nodes (25): Accessibility, Archival, Asset Approval Checklist, Automation Support, Color Compliance, Common Issues & Fixes, Content Accessibility, Content Quality (+17 more)

### Community 35 - "Logo AI Prompt Engineering"
Cohesion: 0.08
Nodes (25): Common Pitfalls, Core Prompt Structure, Detailed Brief, Eco/Sustainable, Effective Keywords by Style, Fashion Brand, Healthcare, Industry-Specific Prompts (+17 more)

### Community 36 - "settings/actions.ts"
Cohesion: 0.11
Nodes (18): AdminContext, MutateJobFamilyResult, MutateJobResult, MutateSourceResult, SaveOperationalTargetsResult, SaveTargetsRulesResult, SaveWeightsResult, SettingsTranslator (+10 more)

### Community 37 - "Color Palette Management"
Cohesion: 0.08
Nodes (24): Accessibility Requirements, Brand Compliance Validation, Checking Contrast, Color Documentation Format, Color Extraction, Color Palette Examples, Color Palette Management, Color System Structure (+16 more)

### Community 38 - "CIP Deliverable Guide"
Cohesion: 0.08
Nodes (24): Apparel, Business Card, Car/Sedan, CIP Deliverable Guide, Core Identity, Digital Assets, Email Signature, Envelope (+16 more)

### Community 39 - "States and Variants"
Cohesion: 0.08
Nodes (24): Accessibility, Accessibility Requirements, ARIA States, Color Contrast, Color Variants, Disabled States, Error Messages, Error States (+16 more)

### Community 40 - "UI Styling Skill"
Cohesion: 0.08
Nodes (24): Accessibility Patterns, Alternative: Tailwind-Only Setup, Best Practices, Common Patterns, Component Layer: shadcn/ui, Component Library Guide, Component + Styling Setup, Core Stack (+16 more)

### Community 41 - "profile-helpers.ts"
Cohesion: 0.07
Nodes (44): date-fns-tz@3.2.0, date-fns-tz, buildLeaderboardData(), BuildLeaderboardResult, canLinkToRecruiterProfile(), countActiveMonths(), filterLeaderboardEntriesByMode(), getAverageBehaviorScore() (+36 more)

### Community 42 - "PendingQueueView"
Cohesion: 0.16
Nodes (12): getButtonVariantForAction(), getJobTitle(), PendingQueueView(), applyConfirmedTransition(), focusErrorSummary(), handleConfirmSubmit(), mapClientIssues(), cairoDateToOccurredAtIso() (+4 more)

### Community 43 - "use-pwa-install.ts"
Cohesion: 0.08
Nodes (33): dynamic, PreferencesPage(), ibmPlexSansArabic, metadata, RootLayout(), viewport, handleInstallClick(), PreferencesViewProps (+25 more)

### Community 44 - "Workflow"
Cohesion: 0.08
Nodes (23): Art Direction Styles (Reuse from Banner), Color & Contrast, Design Best Practices, HTML Design Rules, HTML Template Structure, Option A: Chrome Headless CLI (Recommended — zero dependencies), Option B: chrome-devtools skill, Option C: Playwright script (+15 more)

### Community 45 - "csv"
Cohesion: 0.07
Nodes (14): detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv(), detect_domain(), _load_csv() (+6 more)

### Community 46 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, class-variance-authority@0.7.1, libphonenumber-js@1.13.18, lucide-react@1.87.0, next@16.5.0, next-intl@4.16.3, radix-ui@1.8.1, react@19.3.1 (+15 more)

### Community 47 - "Design System"
Cohesion: 0.09
Nodes (22): Best Practices, Chart.js Integration, Command, Component Spec Pattern, Contextual Decision Flow, Decision System CSVs, Design System, Integration (+14 more)

### Community 48 - "Tailwind CSS Customization"
Cohesion: 0.09
Nodes (22): @apply Directive, Best Practices, Color Customization, Complete Tailwind Config, Configuration Examples, Content Configuration, Custom Color Palette, Custom Font Sizes (+14 more)

### Community 49 - "package.json"
Cohesion: 0.12
Nodes (16): clsx@2.1.1, @hookform/resolvers@7.0.10, react-dom@19.3.1, tailwind-merge@3.7.3, prettier@3.10.2, prettier-plugin-tailwindcss@0.8.1, name, packageManager (+8 more)

### Community 50 - "pending/actions.ts"
Cohesion: 0.21
Nodes (15): AdminContext, bulkConfirmPendingAction(), BulkConfirmPendingActionResult, confirmPendingAction(), ConfirmPendingActionResult, isRpcSuccess(), mapValidationIssues(), PendingFieldKey (+7 more)

### Community 51 - "test_native_desktop_stack_freshness.py"
Cohesion: 0.08
Nodes (4): _rows(), TestNativeDesktopStackFreshness, TestFixtureValidation, TestMetricMath

### Community 52 - "generate-slide.py"
Cohesion: 0.08
Nodes (14): generate_html(), get_deliverable_info(), get_image_base64(), main(), _e(), generate_chart_slide(), generate_cta_slide(), generate_deck() (+6 more)

### Community 53 - "spacing"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 55 - "settings-manager.tsx"
Cohesion: 0.07
Nodes (58): lucide-react, next-intl, upsertBehaviorRatingAction(), AppRole, AuditLogViewer(), getEntityBadgeVariant(), getRoleBadgeVariant(), ACTION_ICONS (+50 more)

### Community 56 - "Badge"
Cohesion: 0.13
Nodes (22): recharts, EmptyState(), EmptyStateProps, ComputedFunnelStep, computeFunnelMetrics(), emptySubscribe(), FunnelChart(), FunnelChartProps (+14 more)

### Community 57 - "steps"
Cohesion: 0.10
Nodes (20): NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SUPABASE_URL, jobs, verify, name, on, pull_request, push (+12 more)

### Community 58 - "Routing by Task Type"
Cohesion: 0.10
Nodes (19): Banner Design Tasks, Brand Identity Tasks, Component Creation, Corporate Identity Program Tasks, Design Routing Guide, Design System Migration, Icon Design Tasks, Implementation Tasks (+11 more)

### Community 59 - "shadcn/ui Theming & Customization"
Cohesion: 0.10
Nodes (19): Base Color Presets, Best Practices, Color Customization, Color Format, Component Customization, CSS Variable System, Customize Styles, Customize Variants (+11 more)

### Community 60 - "devDependencies"
Cohesion: 0.09
Nodes (21): devDependencies, jsdom@31.0.1, @playwright/test@1.65.2, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @testing-library/react@16.3.3, tw-animate-css@1.4.0, @types/node@26.6.11 (+13 more)

### Community 61 - "Button"
Cohesion: 0.11
Nodes (27): dynamic, LoginForm(), CandidateDetail(), buildCandidateTimeline(), CandidatesBrowser(), computeRequestProgress(), DEFAULT_FILTERS, getPriorityBadgeVariant() (+19 more)

### Community 62 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 63 - "Asset Organization Guide"
Cohesion: 0.11
Nodes (18): Asset Entry (manifest.json), Asset Organization Guide, By Campaign, By Status, By Type, Cleanup Workflow, Components, Directory Structure (+10 more)

### Community 64 - "Primary Color Meanings"
Cohesion: 0.11
Nodes (18): Accessibility Considerations, Analogous, Black, Blue, Color Combinations by Industry, Color Harmony Types, Complementary, Green (+10 more)

### Community 65 - "Core Logo Types"
Cohesion: 0.11
Nodes (18): 1. Wordmark (Logotype), 2. Lettermark (Monogram), 3. Pictorial Mark (Brand Mark), 4. Abstract Mark, 5. Mascot, 6. Emblem, 7. Combination Mark, Aesthetic Styles (+10 more)

### Community 66 - "fetch-background.py"
Cohesion: 0.16
Nodes (9): generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url(), load_backgrounds_config(), load_brand_colors(), main() (+1 more)

### Community 67 - "color"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 69 - "3. Logo Usage"
Cohesion: 0.11
Nodes (17): 3. Logo Usage, 4. Voice & Tone, 5. Imagery Guidelines, Brand Guidelines Template, Brand Personality, Clear Space, Document Structure, Don'ts (+9 more)

### Community 70 - "Brand Consistency Checklist"
Cohesion: 0.11
Nodes (17): Audit Frequency, Brand Consistency Checklist, Channel Audit, Collateral, Colors, Common Issues, Email, Imagery (+9 more)

### Community 71 - "CIP Mockup Prompt Engineering"
Cohesion: 0.11
Nodes (17): Apparel (Polo/T-Shirt), Base Prompt Structure, Business Card, CIP Mockup Prompt Engineering, Context Modifiers, Corporate Minimal, Deliverable-Specific Modifiers, Letterhead (+9 more)

### Community 72 - "Color Semantics"
Cohesion: 0.11
Nodes (17): Accent, Applying Semantic Tokens, Background & Foreground, Border & Ring, Color Semantics, Dark Mode Overrides, Destructive, Interactive States (+9 more)

### Community 73 - "behavior-schemas.ts"
Cohesion: 0.17
Nodes (19): BehaviorRatingsManagerProps, BEHAVIOR_NOTE_MAX_LENGTH, BEHAVIOR_SCORE_MAX, BEHAVIOR_SCORE_MIN, BehaviorRatingRecord, BehaviorSummaryStats, getCairoMonthKey(), getRecentCairoMonths() (+11 more)

### Community 75 - "dates.ts"
Cohesion: 0.21
Nodes (19): date-fns@4.4.0, date-fns, DATE_RANGE_PRESETS, handlePresetClick(), DateRangePickerProps, resolveDateRangePreset(), toCairoEndOfDayUtc(), APP_TIMEZONE (+11 more)

### Community 76 - "Design Principles"
Cohesion: 0.12
Nodes (15): 22 Art Direction Styles, Banner Sizes & Art Direction Styles Reference, Complete Banner Sizes, CTA Rules, Design Principles, Pinterest Research Queries, Print, Print Specs (+7 more)

### Community 77 - "Design Principles"
Cohesion: 0.12
Nodes (15): 22 Art Direction Styles, Banner Sizes & Art Direction Styles Reference, Complete Banner Sizes, CTA Rules, Design Principles, Pinterest Research Queries, Print, Print Specs (+7 more)

### Community 78 - "fontSize"
Cohesion: 0.12
Nodes (16): $type, $value, $type, $value, $type, $value, $type, $value (+8 more)

### Community 81 - "DESIGN SYSTEM — Aqua Recruiter Tracker"
Cohesion: 0.12
Nodes (15): 0. Rules for agents, 10. Pre-Delivery Quality Checklist (Mandatory for Every UI Task), 1. Brand Identity (Extracted from Official Logo), 2. Color Tokens (WCAG AA Verified), 3. Typography & Numeric Discipline, 4. Layout, RTL & Mobile Ergonomics, 5. Charts & Data Visualization Rules (`ui-ux-pro-max`), 6. Component Inventory (`src/components/ui/`) (+7 more)

### Community 82 - "recruiters/actions.ts"
Cohesion: 0.12
Nodes (21): handleEditSubmit(), RecruitersManagerProps, ADMIN_ASSIGNABLE_ROLES, AdminUserProfile, ASSIGNABLE_ROLES, AssignableRole, CreateUserInput, createUserSchema (+13 more)

### Community 83 - "extract-colors.cjs"
Cohesion: 0.20
Nodes (11): calculateCompliance(), colorDistance(), displayPalette(), extractHexColors(), findNearestBrandColor(), fs, generateImageMagickCommand(), hexToRgb() (+3 more)

### Community 84 - "CIP Design Reference"
Cohesion: 0.13
Nodes (14): CIP Brief (Start Here), CIP Design Reference, Commands, Deliverable Categories, Design Styles, Detailed References, Generate Mockups, HTML Presentation Features (+6 more)

### Community 85 - "Icon Design Reference"
Cohesion: 0.13
Nodes (14): Available Styles, CLI Options, Commands, Generate Batch Variations, Generate Multiple Sizes, Generate Single Icon, Icon Categories, Icon Design Reference (+6 more)

### Community 86 - "Copywriting Formulas"
Cohesion: 0.13
Nodes (14): AIDA (Attention-Interest-Desire-Action), Before-After-Bridge, Contrast Patterns, Copywriting Formulas, Core Formulas, Cost of Inaction, FAB (Features-Advantages-Benefits), Formula-to-Slide Mapping (+6 more)

### Community 87 - "Copywriting Formulas"
Cohesion: 0.13
Nodes (14): AIDA (Attention-Interest-Desire-Action), Before-After-Bridge, Contrast Patterns, Copywriting Formulas, Core Formulas, Cost of Inaction, FAB (Features-Advantages-Benefits), Formula-to-Slide Mapping (+6 more)

### Community 88 - "test_design_system_mode.py"
Cohesion: 0.07
Nodes (14): _contrast_ratio(), _derive_dark_palette(), _filter_anti_patterns_for_mode(), _palette_is_dark(), _query_wants_dark(), _relative_luminance(), _resolve_color_mode(), _select_palette_for_mode() (+6 more)

### Community 90 - "scoring/index.ts"
Cohesion: 0.11
Nodes (52): finalizeTrackScore(), scoreTrackFunnel(), WeightedEntry, clampScore(), computeAcceptanceMetric(), computeBehaviorMetric(), computeContractsMetric(), computePercentMetric() (+44 more)

### Community 92 - "admin-analytics-view.test.tsx"
Cohesion: 0.17
Nodes (13): buildSampleData(), FAMILIES, makeFunnelRow(), mockRefresh, mockReplace, PROFILES, BuildAdminAnalyticsInput, BuildRecruiterFamilyHeatmapInput (+5 more)

### Community 93 - "seed_demo.mjs"
Cohesion: 0.20
Nodes (17): addDaysIso(), buildEventChain(), cairoMonthStart(), daysAgoIso(), DEMO_BEHAVIOR_RATINGS, DEMO_CANDIDATES, DEMO_REQUESTS, DEMO_USERS (+9 more)

### Community 94 - "Banner Design - Multi-Format Creative Banner System"
Cohesion: 0.14
Nodes (13): Art Direction Styles (Top 10), Banner Design - Multi-Format Creative Banner System, Banner Size Quick Reference, Design Rules, Prerequisites, Security, Step 1: Gather Requirements (AskUserQuestion), Step 2: Research & Art Direction (+5 more)

### Community 95 - "Messaging Framework"
Cohesion: 0.14
Nodes (13): Core Statements, Elevator Pitches, Framework Structure, Message Architecture, Message by Audience, Message Testing, Messaging Framework, Mission Statement (+5 more)

### Community 96 - "Brand Voice Framework"
Cohesion: 0.14
Nodes (13): Brand Voice Framework, Character Spectrum, Emotion Spectrum, Language Spectrum, Step 1: Define Personality Traits, Step 2: Create Voice Chart, Step 3: Context Adaptation, Tone Spectrum (+5 more)

### Community 97 - "validate-asset.cjs"
Cohesion: 0.25
Nodes (13): checkManifest(), formatBytes(), formatOutput(), fs, main(), parseFilename(), path, RULES (+5 more)

### Community 98 - "Layout Patterns"
Cohesion: 0.14
Nodes (13): Card Styles, Component Variants, CSS Structures, Feature Grid (3 columns), Layout Decision Flow, Layout Patterns, Layout Selection by Use Case, Metric Styles (+5 more)

### Community 99 - "Tailwind Integration"
Cohesion: 0.14
Nodes (13): Animation Tokens, Base Layer, Button Example, Component Classes, CSS Variables Setup, Dark Mode Toggle, HSL Format Benefits, shadcn/ui Alignment (+5 more)

### Community 100 - "radius"
Cohesion: 0.19
Nodes (14): $type, $value, $type, $value, $type, $value, primitive, radius (+6 more)

### Community 101 - "Layout Patterns"
Cohesion: 0.14
Nodes (13): Card Styles, Component Variants, CSS Structures, Feature Grid (3 columns), Layout Decision Flow, Layout Patterns, Layout Selection by Use Case, Metric Styles (+5 more)

### Community 103 - "update.md"
Cohesion: 0.15
Nodes (12): Color Presets, Examples, Files Modified, Important, Overview, Skills Used, Step 1: Gather Brand Input, Step 2: Update Brand Guidelines (+4 more)

### Community 104 - "Logo Design Reference"
Cohesion: 0.15
Nodes (12): Available Styles, Color Psychology, Commands, Design Brief (Start Here), Detailed References, Generate Logo, Industry Defaults, Logo Design Reference (+4 more)

### Community 105 - "Token Architecture"
Cohesion: 0.15
Nodes (12): Categories, Dark Mode, File Organization, Layer 1: Primitive Tokens, Layer 2: Semantic Tokens, Layer 3: Component Tokens, Layer Overview, Migration from Flat Tokens (+4 more)

### Community 106 - "design-tokens-starter.json"
Cohesion: 0.15
Nodes (12): component, $type, $value, dark, semantic, $schema, $type, $value (+4 more)

### Community 108 - "SettingsManager"
Cohesion: 0.10
Nodes (27): toggleJobActiveAction(), getFamilyDisplayName(), getJobDisplayTitle(), sanitizeNumericText(), SettingsManager(), handleJobSubmit(), handleToggleJobActive(), AdminAnalyticsView() (+19 more)

### Community 110 - "badges.ts"
Cohesion: 0.26
Nodes (10): awardMaxMetric(), computeBestRetentionAwards(), computeMonthlyBadges(), getBadgesForRecruiter(), MONTHLY_BADGE_IDS, MonthlyBadgeInputEntry, normalizeMinSample(), sortByRecruiterId() (+2 more)

### Community 111 - "recommendations.ts"
Cohesion: 0.17
Nodes (16): buildRecommendationsByFamily(), BuildRecommendationsByFamilyInput, compareRecommendations(), computeRecommendationScore(), countDistinctActiveMonths(), DEFAULT_RECOMMENDATION_LIMIT, getTopRecruiterRecommendations(), normalizeBehaviorScore() (+8 more)

### Community 113 - "AGENTS.md — Operating Rules for Aqua Recruiter Performance Tracker"
Cohesion: 0.15
Nodes (12): 1. Read order (mandatory before touching anything), 2. Role split (quota-efficient ephemeral subagents), 3. Subagent brief template (orchestrator must use this), 4. Lanes and file ownership, 5. Engineering rules, 6. Definition of done (every task), 7. Git, Graphify & safety rules, 8. Final report format (max 10 lines per subagent) (+4 more)

### Community 114 - "Primitive Tokens"
Cohesion: 0.17
Nodes (11): Border Radius, Color Scales, Gray Scale, Motion / Duration, Primary Colors (Blue), Primitive Tokens, Shadows, Spacing Scale (+3 more)

### Community 115 - "embed-tokens.cjs"
Cohesion: 0.17
Nodes (8): args, fs, minimal, MINIMAL_TOKENS, path, projectRoot, tokensPath, wrapStyle

### Community 116 - "validate-tokens.cjs"
Cohesion: 0.24
Nodes (11): extensions, formatReport(), fs, getFiles(), main(), parseArgs(), path, patterns (+3 more)

### Community 117 - "card"
Cohesion: 0.20
Nodes (12): $type, $value, bg, bg, padding, shadow, card, bg (+4 more)

### Community 118 - "GIT_WORKFLOW.md — Safe parallel work and easy rollback"
Cohesion: 0.17
Nodes (11): 10. Conflict-avoidance checklist for the orchestrator, 1. One-time setup (human), 2. Branch model, 3. Worktrees (this is what keeps agents out of each other's way), 4. Commits, 5. Merge procedure (orchestrator), 6. Database migrations without collisions, 7. Releases and rollback (+3 more)

### Community 119 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, db:types, dev, format, format:check, lint, start (+4 more)

### Community 120 - "zod"
Cohesion: 0.27
Nodes (11): zod@4.6.7, zod, getLockoutWindowStartIso(), isLockoutExceeded(), LOCKOUT_MAX_FAILURES, LOCKOUT_WINDOW_MINUTES, LoginInput, loginSchema (+3 more)

### Community 121 - "STACK — Aqua Recruiter Tracker"
Cohesion: 0.17
Nodes (11): 1. Stack, 2. Repository layout, 3. Environment variables, 4. Authentication design, 5. Database schema (v1), 6. Performance and quality rules, 7. CI, RLS summary (+3 more)

### Community 122 - "Core Visual Elements"
Cohesion: 0.18
Nodes (10): Color Palette, Colors, Core Visual Elements, Logo, Logo, Quick Checks, Typography, Typography (+2 more)

### Community 123 - "inject-brand-context.cjs"
Cohesion: 0.31
Nodes (10): extractColorsFromTable(), extractCoreAttributes(), extractHexColors(), extractImageStyle(), extractTypography(), extractVoice(), fs, generatePromptAddition() (+2 more)

### Community 124 - "CIP Design Style Guide"
Cohesion: 0.18
Nodes (10): Bold Dynamic, CIP Design Style Guide, Classic Traditional, Color Psychology, Corporate Minimal, Fresh Modern, Luxury Premium, Modern Tech (+2 more)

### Community 127 - "sync-brand-to-tokens.cjs"
Cohesion: 0.29
Nodes (8): adjustBrightness(), { execFileSync }, extractColorsFromMarkdown(), fs, generateColorScale(), main(), path, updateDesignTokens()

### Community 128 - "Brand"
Cohesion: 0.20
Nodes (9): Brand, Brand Sync Workflow, Quick Start, References, Routing, Scripts, Subcommands, Templates (+1 more)

### Community 129 - "Slide Strategies"
Cohesion: 0.20
Nodes (9): Common Structures, Duarte Sparkline Pattern, Matching Strategy to Context, Product Demo (6 slides), Sales Pitch (9 slides), Search Commands, Slide Strategies, Strategy Selection (+1 more)

### Community 130 - "Component Tokens"
Cohesion: 0.20
Nodes (9): Alert Tokens, Badge Tokens, Button Tokens, Card Tokens, Component Tokens, Dialog/Modal Tokens, Input Tokens, Table Tokens (+1 more)

### Community 131 - "generate-tokens.cjs"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 132 - "button"
Cohesion: 0.20
Nodes (10): fg, font-size, hover-bg, button, $type, $value, $type, $value (+2 more)

### Community 133 - "duration"
Cohesion: 0.20
Nodes (10): fast, normal, slow, $type, $value, $type, $value, duration (+2 more)

### Community 134 - "Slide Strategies"
Cohesion: 0.20
Nodes (9): Common Structures, Duarte Sparkline Pattern, Matching Strategy to Context, Product Demo (6 slides), Sales Pitch (9 slides), Search Commands, Slide Strategies, Strategy Selection (+1 more)

### Community 136 - "analytics-helpers.ts"
Cohesion: 0.07
Nodes (52): ADMIN_ANALYTICS_PRESETS, ADMIN_ANALYTICS_TABS, AdminAnalyticsEventInput, AdminAnalyticsFilters, AdminAnalyticsTab, AdminEmploymentRowInput, AdminFamilyBreakdownRow, AdminFilterOption (+44 more)

### Community 137 - "PROGRESS.md — Living state (edited by the orchestrator only)"
Cohesion: 0.22
Nodes (8): Current phase, Decisions log, Known issues, Notes for next session, Open assumptions (see PRD §12), Pinned versions, PROGRESS.md — Living state (edited by the orchestrator only), Release tags

### Community 138 - "pending/page.tsx"
Cohesion: 0.25
Nodes (10): AdminPendingPage(), dynamic, JobJoin, ProfileJoin, RequestJoin, resolveNonAdminRedirect(), SafePendingCandidateQueryRow, unwrapSingle() (+2 more)

### Community 139 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@9.39.5, eslint-config-next@16.5.0, eslint-config-prettier@10.1.9, eslint, eslint-config-next, eslint-config-prettier

### Community 140 - "home-requests-helpers.ts"
Cohesion: 0.06
Nodes (59): CallLogJoinRow, dynamic, FollowupCandidateJoin, JobJoin, RawCallFollowupQueryRow, RequestJoin, dynamic, JobFamilyJoin (+51 more)

### Community 141 - "Slides Reference"
Cohesion: 0.29
Nodes (6): Key Features, Knowledge Base, Slides Reference, Usage, When to Use, Workflow

### Community 142 - "HTML Slide Template"
Cohesion: 0.29
Nodes (6): Animation Classes, Background Images, Base Structure, Chart.js Integration, CSS Variables Reference, HTML Slide Template

### Community 143 - "HTML Slide Template"
Cohesion: 0.29
Nodes (6): Animation Classes, Background Images, Base Structure, Chart.js Integration, CSS Variables Reference, HTML Slide Template

### Community 145 - "TASKS.md — Backlog (edited by the orchestrator only)"
Cohesion: 0.25
Nodes (7): Acceptance template (copy per task when briefing a sub-agent), Phase 0 — Foundation (mostly sequential), Phase 1 — MVP, Phase 2 — Scoring, profiles, leaderboard, Phase 3 — Analytics and polish, Phase 4 — v1.1 Polish, Developer Super-Admin, Dark Mode & Cloud Delivery, TASKS.md — Backlog (edited by the orchestrator only)

### Community 146 - "Slides"
Cohesion: 0.33
Nodes (5): References (Knowledge Base), Routing, Slides, Subcommands, When to Use

### Community 148 - "recruiter-recommendation-card.test.tsx"
Cohesion: 0.20
Nodes (5): renderCard(), SAMPLE_RECOMMENDATIONS, BRAND, CANDIDATE_STAGES, HEATMAP_SCALE

### Community 150 - "input"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 152 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, @parcel/watcher, @swc/core, minimumReleaseAgeExclude

### Community 153 - "padding-y"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 154 - "xl"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 155 - "pending-queue-view.test.tsx"
Cohesion: 0.29
Nodes (6): PendingQueueViewProps, messages, mockRefresh, renderQueue(), sampleQueue, GroupedPendingQueue

### Community 156 - "$type"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 157 - "radius"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 158 - "lg"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 159 - "sm"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 160 - "none"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 161 - "16"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 162 - "1"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 163 - "3"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 164 - "requireActiveAdmin"
Cohesion: 0.14
Nodes (24): buildFieldErrors(), createJobFamilyAction(), isUniqueViolation(), mapSettingsValidationMessage(), revalidateSettingsDependents(), saveOperationalTargetsAction(), saveTargetsRulesAction(), saveWeightsAction() (+16 more)

### Community 165 - "8"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 166 - "destructive"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 167 - "pending-schemas.ts"
Cohesion: 0.11
Nodes (23): ADMIN_PENDING_TARGET_STAGES, basePendingConfirmationObject, BULK_CONFIRM_MAX_COUNT, BulkConfirmPendingParsed, bulkConfirmPendingSchema, ConfirmPendingParsed, confirmPendingSchema, getActionsForItem() (+15 more)

### Community 168 - "behavior-ratings-manager.test.tsx"
Cohesion: 0.18
Nodes (7): renderPanel(), messages, mockPush, mockRefresh, renderManager(), sampleRatings, sampleRecruiters

### Community 169 - "app-shell.tsx"
Cohesion: 0.27
Nodes (8): ADMIN_BASE_NAV_ITEMS, AUDIT_NAV_ITEM, getMobilePrimaryTabs(), getNavItemsForRole(), isNavItemActive(), NavIconKey, NavItem, NavLabelKey

### Community 170 - "destructive-foreground"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 185 - "muted"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 186 - "vitest"
Cohesion: 0.09
Nodes (18): @testing-library/react, vitest, messages, renderManager(), sampleProfiles, {
  mockLogCallAction,
  mockRecruiterTransitionAction,
  mockUpdateCandidateNameAction,
  mockRouterRefresh,
  mockToastSuccess,
}, renderDetail(), SAMPLE_CANDIDATE (+10 more)

### Community 187 - "primary-foreground"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 190 - "permissions.ts"
Cohesion: 0.11
Nodes (29): AdminContext, AdminTranslator, createUserAccountAction(), CreateUserActionResult, isDuplicateAuthError(), requireActiveAdmin(), resetUserPinAction(), ResetUserPinActionResult (+21 more)

### Community 191 - "Card"
Cohesion: 0.10
Nodes (49): AdminAnalyticsLoading(), AdminAuditLoading(), AdminPendingLoading(), AdminBehaviorRatingsLoading(), AdminRecruitersLoading(), AdminRequestsLoading(), AdminSettingsLoading(), CandidateDetailLoading() (+41 more)

### Community 192 - "settings-manager.test.tsx"
Cohesion: 0.17
Nodes (7): messages, mockRefresh, renderSettings(), sampleFamilies, sampleJobs, sampleSources, DEFAULT_SYSTEM_SETTINGS

### Community 194 - "ring"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 195 - "secondary-foreground"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

### Community 212 - "settings/page.tsx"
Cohesion: 0.27
Nodes (10): AdminSettingsPage(), dynamic, resolveNonAdminRedirect(), SettingsManagerProps, JobCatalogItem, JobFamilyItem, parseSettingsRows(), sortJobFamilies() (+2 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1905 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **47 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next-intl` connect `settings-manager.tsx` to `[id]/actions.ts`, `ui/index.ts`, `requests-manager.tsx`, `candidates/actions.ts`, `vitest`, `isSupabaseConfigured`, `home-requests-helpers.ts`, `[id]/page.tsx`, `recruiter-recommendation-card.test.tsx`, `pending-queue-view.test.tsx`, `route.ts`, `vitest`, `settings/actions.ts`, `behavior-ratings-manager.test.tsx`, `profile-helpers.ts`, `use-pwa-install.ts`, `dependencies`, `package.json`, `pending/actions.ts`, `Badge`, `vitest`, `Button`, `permissions.ts`, `Card`, `settings-manager.test.tsx`, `dates.ts`, `admin-analytics-view.test.tsx`, `SettingsManager`, `next.config.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[id]/actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07826546800634585 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `[id]/actions.ts`, `requests-manager.tsx`, `analytics-helpers.ts`, `candidates/actions.ts`, `vitest`, `home-requests-helpers.ts`, `recruiter-recommendation-card.test.tsx`, `settings/actions.ts`, `pending-queue-view.test.tsx`, `route.ts`, `vitest`, `middleware.ts`, `pending-schemas.ts`, `behavior-ratings-manager.test.tsx`, `profile-helpers.ts`, `app-shell.tsx`, `package.json`, `devDependencies`, `permissions.ts`, `settings-manager.test.tsx`, `@vitejs/plugin-react`, `behavior-schemas.ts`, `dates.ts`, `recruiters/actions.ts`, `scoring/index.ts`, `admin-analytics-view.test.tsx`, `SettingsManager`, `badges.ts`, `recommendations.ts`, `zod`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `scripts/core.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05563093622795115 - nodes in this community are weakly interconnected._
- **Why does `RecruitersManager()` connect `settings-manager.tsx` to `ui/index.ts`, `isSupabaseConfigured`, `recruiters/actions.ts`, `Badge`, `vitest`, `Button`, `permissions.ts`, `Card`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `ShadcnInstaller` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._