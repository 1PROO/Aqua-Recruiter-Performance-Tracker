# Graph Report - Aqua Recruiter Performance Tracker  (2026-12-04)

## Corpus Check
- 326 files · ~352,883 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: .csv 53, (none) 3, .example 1)

## Summary
- 4039 nodes · 8383 edges · 207 communities (166 shown, 41 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 131 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5bfc184a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [id]/actions.ts
- scripts/core.py
- ShadcnInstaller
- index.ts
- gray
- slide_search_core.py
- Tailwind CSS Utility Reference
- 20261203190000_core_tables_and_indexes.sql
- cn
- candidates/actions.ts
- validate_data.py
- request-schemas.ts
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
- test_style_taxonomy.py
- Asset Approval Checklist
- Logo AI Prompt Engineering
- settings/actions.ts
- Color Palette Management
- CIP Deliverable Guide
- States and Variants
- UI Styling Skill
- profile-helpers.ts
- permissions.ts
- theme.ts
- Workflow
- csv
- dependencies
- Design System
- Tailwind CSS Customization
- react
- call-result-drawer.tsx
- csv
- generate-slide.py
- spacing
- TestTailwindConfigGenerator
- audit-log-viewer.tsx
- recruiter-profile-view.tsx
- steps
- Routing by Task Type
- shadcn/ui Theming & Customization
- devDependencies
- candidate-detail.tsx
- compilerOptions
- Asset Organization Guide
- Primary Color Meanings
- Core Logo Types
- fetch-background.py
- color
- admin-analytics-view.test.tsx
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
- user-schemas.ts
- extract-colors.cjs
- CIP Design Reference
- Icon Design Reference
- Copywriting Formulas
- Copywriting Formulas
- test_design_system_mode.py
- CatalogRefreshTest
- scoring/index.ts
- MockResizeObserver
- request.ts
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
- leaderboard-view.tsx
- recommendations.ts
- test_relevance_evaluator.py
- AGENTS.md — Operating Rules for Aqua Recruiter Performance Tracker
- Primitive Tokens
- embed-tokens.cjs
- validate-tokens.cjs
- card
- GIT_WORKFLOW.md — Safe parallel work and easy rollback
- scripts
- isSupabaseConfigured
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
- input
- eslint.config.mjs
- home-requests-helpers.ts
- Slides Reference
- HTML Slide Template
- HTML Slide Template
- TASKS.md — Backlog (edited by the orchestrator only)
- Slides
- $type
- radius
- lg
- sm
- allowBuilds
- padding-y
- xl
- none
- search
- 16
- 1
- 3
- 8
- destructive
- destructive-foreground
- muted
- primary-foreground
- ring
- secondary-foreground
- pending-schemas.ts
- admin-analytics-view.tsx
- app-shell.tsx
- requests/actions.ts
- slides-create.md
- create.md
- postcss.config.mjs
- recruiters-manager.tsx
- vitest
- login/actions.ts
- TestSearchDomains
- argparse
- middleware.ts
- settings-manager.test.tsx
- BM25
- logo/core.py
- BM25
- _normalize
- _row_identities
- @playwright/test

## God Nodes (most connected - your core abstractions)
1. `cn()` - 120 edges
2. `react` - 71 edges
3. `next-intl` - 68 edges
4. `isSupabaseConfigured()` - 60 edges
5. `createClient()` - 59 edges
6. `TailwindConfigGenerator` - 58 edges
7. `next` - 56 edges
8. `vitest` - 46 edges
9. `CandidateStage` - 44 edges
10. `lucide-react` - 41 edges

## Surprising Connections (you probably didn't know these)
- `renderManager()` --calls--> `RequestsManager()`  [EXTRACTED]
  src/components/features/admin/requests/requests-manager.test.tsx → src/components/features/admin/requests/requests-manager.tsx
- `TestGeneratedConfigIsValidJs` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .agents/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .agents/skills/ui-styling/scripts/tailwind_config_gen.py
- `SafePendingCandidateQueryRow` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/admin/pending/page.tsx → src/lib/theme/theme.ts
- `RawRequestCandidateRow` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/requests/[id]/page.tsx → src/lib/theme/theme.ts
- `FollowupCandidateJoin` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/theme/theme.ts

## Import Cycles
- None detected.

## Communities (207 total, 41 thin omitted)

### Community 0 - "[id]/actions.ts"
Cohesion: 0.15
Nodes (32): CandidateMutationResult, fetchCandidateWithTrack(), getAuthorizedMutatingClient(), isRpcOk(), recordInterviewAttendanceAction(), recordRecruiterDecisionAction(), scheduleInterviewAction(), sendToManagerAction() (+24 more)

### Community 1 - "scripts/core.py"
Cohesion: 0.14
Nodes (13): _contains_phrase(), detect_domain(), _domain_keywords(), _file_signature(), _get_bm25(), _load_csv(), _load_csv_snapshot(), _load_product_keywords() (+5 more)

### Community 2 - "ShadcnInstaller"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 3 - "index.ts"
Cohesion: 0.06
Nodes (38): class-variance-authority, radix-ui, ibmPlexSansArabic, metadata, RootLayout(), Avatar(), AvatarProps, avatarVariants (+30 more)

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
Nodes (39): idx_jobs_family_id, idx_jobs_is_active, idx_profiles_is_active, idx_profiles_role, public.job_families, public.jobs, public.profiles, public.settings (+31 more)

### Community 8 - "cn"
Cohesion: 0.12
Nodes (31): lucide-react, recharts, LocaleSwitcher(), handleToggle(), LocaleSwitcherProps, Button(), ButtonProps, buttonVariants (+23 more)

### Community 9 - "candidates/actions.ts"
Cohesion: 0.07
Nodes (52): CandidateRelationJob, CandidateRelationOwner, CandidateRelationRequest, CandidateRelationSource, extractInput(), formatAuthorizedPhone(), mapCandidateRow(), registerCandidateAction() (+44 more)

### Community 10 - "validate_data.py"
Cohesion: 0.06
Nodes (44): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, TestGeneratedCatalogContract, _catalog_date(), _check_app_interface_contract() (+36 more)

### Community 11 - "request-schemas.ts"
Cohesion: 0.08
Nodes (29): ACTIVE_PIPELINE_CANDIDATE_STAGES, AdminHiringRequestItem, AdminRequestJobOption, CandidateStage, ChangeHiringRequestStatusInput, changeHiringRequestStatusSchema, computeHeadcountProgress(), CreateHiringRequestInput (+21 more)

### Community 12 - "isSupabaseConfigured"
Cohesion: 0.07
Nodes (38): nextConfig, withNextIntl, next, @supabase/ssr, AdminAnalyticsPage(), AdminAnalyticsPageProps, dynamic, fetchServerBehaviorRatings() (+30 more)

### Community 13 - "Brand Guidelines v1.0"
Cohesion: 0.05
Nodes (37): 1. Color Palette, 2. Typography, 3. Logo Usage, 4. Voice & Tone, 5. Imagery Guidelines, 6. Design Components, Accessibility, AI Image Generation (+29 more)

### Community 14 - "[id]/page.tsx"
Cohesion: 0.09
Nodes (32): RawCandidateJoinRow, CallLogJoinRow, CandidateDetailRow, dynamic, EventJoinRow, JobFamilyJoin, JobJoin, ProfileJoin (+24 more)

### Community 15 - "Design"
Cohesion: 0.06
Nodes (35): Banner Design (Built-in), Banner: Design Rules, Banner: Quick Size Reference, Banner: Top Art Styles, Banner: Workflow, CIP Design (Built-in), CIP: Generate Brief, CIP: Generate Mockups (+27 more)

### Community 16 - "Canvas Design System"
Cohesion: 0.06
Nodes (35): 1. Visual Communication First, 2. Minimal Text Integration, 3. Expert Craftsmanship, 4. Systematic Patterns, Analog Meditation, Approach, Canvas Boundaries, Canvas Design System (+27 more)

### Community 17 - "DesignSystemGenerator"
Cohesion: 0.06
Nodes (12): DesignSystemGenerator, apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), TestReasoningMatch, read_rows(), split_values() (+4 more)

### Community 18 - "Prerequisites"
Cohesion: 0.06
Nodes (34): Accessibility, Available Domains, Available Stacks, Common Rules for Professional UI, Common Sticking Points, Example Workflow, How to Use This Skill, Icons & Visual Elements (+26 more)

### Community 19 - "json"
Cohesion: 0.12
Nodes (5): test_sync_parses_bundled_starter_template(), main(), _run(), test_flags_hardcoded_hex_sharing_line_with_token(), test_token_only_line_reports_no_violation()

### Community 20 - "Form & Input Components"
Cohesion: 0.06
Nodes (32): Accordion, Alert, Alert Dialog, Avatar, Badge, Button, Card, Checkbox (+24 more)

### Community 21 - "Tailwind CSS Responsive Design"
Cohesion: 0.06
Nodes (32): 1. Mobile-First Design, 2. Consistent Breakpoint Usage, 3. Test at Breakpoint Boundaries, 4. Use Container for Content Width, 5. Progressive Enhancement, 6. Avoid Too Many Breakpoints, Best Practices, Breakpoint System (+24 more)

### Community 22 - "icon/generate.py"
Cohesion: 0.11
Nodes (13): apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch(), generate_icon(), generate_sizes(), load_env(), main() (+5 more)

### Community 23 - "Typography Specifications"
Cohesion: 0.06
Nodes (30): Accessibility, Base System, Best Practices, Clean & Modern, Common Font Pairings, Contrast Requirements, CSS Implementation, Editorial (+22 more)

### Community 24 - "design_system.py"
Cohesion: 0.04
Nodes (19): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+11 more)

### Community 25 - "settings/actions.ts"
Cohesion: 0.10
Nodes (19): AdminContext, MutateJobFamilyResult, MutateJobResult, MutateSourceResult, SaveTargetsRulesResult, SaveWeightsResult, SettingsTranslator, BulkWeights (+11 more)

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
Cohesion: 0.07
Nodes (38): RFC-4180, dynamic, ExportQuerySchema, formatExportPhone(), GET(), isWithinTimestampBounds(), optionalParam(), resolveExportLocale() (+30 more)

### Community 31 - "PRD — Aqua Recruiter Performance Tracker"
Cohesion: 0.07
Nodes (27): 10. Non-goals (v1), 11. Phases, 12. Assumptions to confirm with the client, 13. Success criteria, 1. Purpose, 2. Users and roles, 3. Language and branding, 4.1 Decision track (who interviews and decides) (+19 more)

### Community 32 - "vitest"
Cohesion: 0.19
Nodes (18): fetchAuditLogsAction(), FetchAuditLogsResult, AdminAuditPage(), dynamic, AuditLogViewerProps, AUDIT_ENTITY_FILTERS, AUDIT_PAGE_SIZE, AuditActorOption (+10 more)

### Community 33 - "test_style_taxonomy.py"
Cohesion: 0.10
Nodes (6): _query_wants_dark(), _resolve_color_mode(), _style_is_dark_primary(), TestModeResolution, read_rows(), TestStyleTaxonomy

### Community 34 - "Asset Approval Checklist"
Cohesion: 0.08
Nodes (25): Accessibility, Archival, Asset Approval Checklist, Automation Support, Color Compliance, Common Issues & Fixes, Content Accessibility, Content Quality (+17 more)

### Community 35 - "Logo AI Prompt Engineering"
Cohesion: 0.08
Nodes (25): Common Pitfalls, Core Prompt Structure, Detailed Brief, Eco/Sustainable, Effective Keywords by Style, Fashion Brand, Healthcare, Industry-Specific Prompts (+17 more)

### Community 36 - "settings/actions.ts"
Cohesion: 0.12
Nodes (34): SettingsTabKey, BULK_WEIGHT_KEYS, BulkWeightKey, bulkWeightsSchema, createJobFamilySchema, DECISION_TRACKS, DecisionTrack, DEFAULT_BULK_WEIGHTS (+26 more)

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
Cohesion: 0.12
Nodes (35): countDistinctActiveMonths(), buildLeaderboardData(), canLinkToRecruiterProfile(), countActiveMonths(), filterLeaderboardEntriesByMode(), getAverageBehaviorScore(), getBehaviorScoreForMonth(), LeaderboardCountsSummary (+27 more)

### Community 42 - "permissions.ts"
Cohesion: 0.14
Nodes (19): AdminContext, AdminTranslator, createUserAccountAction(), CreateUserActionResult, isDuplicateAuthError(), requireActiveAdmin(), resetUserPinAction(), ResetUserPinActionResult (+11 more)

### Community 43 - "theme.ts"
Cohesion: 0.08
Nodes (28): CandidatesBrowser(), Badge(), BadgeProps, badgeVariants, ComputedFunnelStep, computeFunnelMetrics(), FunnelChart(), FunnelChartProps (+20 more)

### Community 44 - "Workflow"
Cohesion: 0.08
Nodes (23): Art Direction Styles (Reuse from Banner), Color & Contrast, Design Best Practices, HTML Design Rules, HTML Template Structure, Option A: Chrome Headless CLI (Recommended — zero dependencies), Option B: chrome-devtools skill, Option C: Playwright script (+15 more)

### Community 45 - "csv"
Cohesion: 0.12
Nodes (7): BM25, detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv()

### Community 46 - "dependencies"
Cohesion: 0.06
Nodes (31): dependencies, class-variance-authority@0.7.1, clsx@2.1.1, date-fns@4.4.0, date-fns-tz@3.2.0, @hookform/resolvers@7.0.10, libphonenumber-js@1.13.18, lucide-react@1.87.0 (+23 more)

### Community 47 - "Design System"
Cohesion: 0.09
Nodes (22): Best Practices, Chart.js Integration, Command, Component Spec Pattern, Contextual Decision Flow, Decision System CSVs, Design System, Integration (+14 more)

### Community 48 - "Tailwind CSS Customization"
Cohesion: 0.09
Nodes (22): @apply Directive, Best Practices, Color Customization, Complete Tailwind Config, Configuration Examples, Content Configuration, Custom Color Palette, Custom Font Sizes (+14 more)

### Community 49 - "react"
Cohesion: 0.16
Nodes (19): react, LoginForm(), Input(), InputProps, Label(), LabelProps, normalizeArabicDigits(), normalizeEgyptianPhoneInput() (+11 more)

### Community 50 - "call-result-drawer.tsx"
Cohesion: 0.16
Nodes (22): logCallAction(), CallResultForm(), handleSubmit(), resolveNextFollowupIso(), FOLLOWUP_PRESETS, OUTCOME_ICONS, cairoDateInputToIso(), CALL_NOTE_MAX_LENGTH (+14 more)

### Community 51 - "csv"
Cohesion: 0.08
Nodes (5): _rows(), TestNativeDesktopStackFreshness, read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

### Community 52 - "generate-slide.py"
Cohesion: 0.13
Nodes (11): _e(), generate_chart_slide(), generate_cta_slide(), generate_deck(), generate_metrics_slide(), generate_problem_slide(), generate_solution_slide(), generate_testimonial_slide() (+3 more)

### Community 53 - "spacing"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 55 - "audit-log-viewer.tsx"
Cohesion: 0.10
Nodes (26): next-intl, AuditLogViewer(), getEntityBadgeVariant(), getRoleBadgeVariant(), CallResultDrawer(), DEFAULT_FILTERS, BannerAlertState, QuickAddCandidateDrawer() (+18 more)

### Community 56 - "recruiter-profile-view.tsx"
Cohesion: 0.11
Nodes (15): formatCairoMonthLabel(), BADGE_ICON_MAP, BADGE_TONE_CLASSES, formatBadgeMetric(), ProfileIdentityBlock(), RecruiterProfileView(), resolveScoreProgressTone(), ROLE_BADGE_VARIANT (+7 more)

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
Nodes (29): devDependencies, jsdom@31.0.1, prettier@3.10.2, prettier-plugin-tailwindcss@0.8.1, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @testing-library/react@16.3.3, tw-animate-css@1.4.0 (+21 more)

### Community 61 - "candidate-detail.tsx"
Cohesion: 0.14
Nodes (26): AdminAuditLoading(), AdminRecruitersLoading(), AdminRequestsLoading(), recruiterTransitionAction(), updateCandidateNameAction(), CandidateDetailLoading(), CandidatesLoading(), dynamic (+18 more)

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
Cohesion: 0.11
Nodes (12): format_brief(), format_results(), main(), generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url() (+4 more)

### Community 67 - "color"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 68 - "admin-analytics-view.test.tsx"
Cohesion: 0.10
Nodes (14): buildSampleData(), FAMILIES, makeFunnelRow(), mockRefresh, mockReplace, PROFILES, LeaderboardRowInput, FIXED_NOW (+6 more)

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
Cohesion: 0.09
Nodes (32): BehaviorRatingsManager(), focusErrorSummary(), handleSubmit(), BehaviorRatingsManagerProps, getScoreProgressTone(), messages, mockPush, mockRefresh (+24 more)

### Community 75 - "dates.ts"
Cohesion: 0.23
Nodes (17): date-fns, date-fns-tz, resolveCairoPresetDateStrings(), DATE_RANGE_PRESETS, handlePresetClick(), DateRangePickerProps, resolveDateRangePreset(), toCairoEndOfDayUtc() (+9 more)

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

### Community 82 - "user-schemas.ts"
Cohesion: 0.10
Nodes (26): toggleUserActiveAction(), getInitials(), getRoleBadgeVariant(), RecruitersManager(), focusErrorSummary(), handleCreateOpenChange(), handleCreateSubmit(), handleResetOpenChange() (+18 more)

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
Cohesion: 0.09
Nodes (10): _contrast_ratio(), _derive_dark_palette(), _filter_anti_patterns_for_mode(), _palette_is_dark(), _relative_luminance(), _select_palette_for_mode(), TestAntiPatternGating, TestEndToEndCoherence (+2 more)

### Community 90 - "scoring/index.ts"
Cohesion: 0.10
Nodes (52): MonthlyBadgeInputEntry, finalizeTrackScore(), scoreTrackFunnel(), WeightedEntry, clampScore(), computeAcceptanceMetric(), computeBehaviorMetric(), computeContractsMetric() (+44 more)

### Community 92 - "request.ts"
Cohesion: 0.16
Nodes (13): flattenKeys(), getAuditSourceFiles(), REPO_ROOT, walkDir(), localeSchema, DEFAULT_LOCALE, Locale, LOCALE_COOKIE (+5 more)

### Community 93 - "seed_demo.mjs"
Cohesion: 0.17
Nodes (19): @supabase/supabase-js@2.120.0, @supabase/supabase-js, addDaysIso(), buildEventChain(), cairoMonthStart(), daysAgoIso(), DEMO_BEHAVIOR_RATINGS, DEMO_CANDIDATES (+11 more)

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
Cohesion: 0.12
Nodes (31): buildFieldErrors(), createJobFamilyAction(), isUniqueViolation(), mapSettingsValidationMessage(), requireActiveAdmin(), revalidateSettingsDependents(), saveTargetsRulesAction(), saveWeightsAction() (+23 more)

### Community 110 - "leaderboard-view.tsx"
Cohesion: 0.13
Nodes (21): BuildLeaderboardResult, LEADERBOARD_PERIODS, LeaderboardEntry, LeaderboardTeamSummary, BADGE_ICON_MAP, BADGE_TONE_CLASSES, formatBadgeMetric(), LeaderboardRankItem() (+13 more)

### Community 111 - "recommendations.ts"
Cohesion: 0.16
Nodes (15): buildRecommendationsByFamily(), BuildRecommendationsByFamilyInput, compareRecommendations(), computeRecommendationScore(), DEFAULT_RECOMMENDATION_LIMIT, getTopRecruiterRecommendations(), normalizeBehaviorScore(), normalizeWorkloadCount() (+7 more)

### Community 112 - "test_relevance_evaluator.py"
Cohesion: 0.12
Nodes (3): TestFixtureValidation, TestMetricMath, TestThresholdGate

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

### Community 120 - "isSupabaseConfigured"
Cohesion: 0.13
Nodes (34): fetchCandidateFilterOptions(), fetchQuickAddOptions(), searchCandidatesAction(), CandidateDetailPage(), CandidatesPage(), dynamic, dynamic, FollowupCandidateJoin (+26 more)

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
Cohesion: 0.06
Nodes (52): ADMIN_ANALYTICS_PRESETS, ADMIN_ANALYTICS_TABS, AdminAnalyticsEventInput, AdminAnalyticsFilters, AdminEmploymentRowInput, AdminFilterOption, AdminFunnelKpis, AdminFunnelStepCounts (+44 more)

### Community 137 - "PROGRESS.md — Living state (edited by the orchestrator only)"
Cohesion: 0.22
Nodes (8): Current phase, Decisions log, Known issues, Notes for next session, Open assumptions (see PRD §12), Pinned versions, PROGRESS.md — Living state (edited by the orchestrator only), Release tags

### Community 138 - "input"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 139 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@9.39.5, eslint-config-next@16.5.0, eslint-config-prettier@10.1.9, eslint, eslint-config-next, eslint-config-prettier

### Community 140 - "home-requests-helpers.ts"
Cohesion: 0.08
Nodes (41): QuickAddRequestOption, QuickAddSourceOption, ACTIVE_PIPELINE_CANDIDATE_STAGES, computeCairoDayBounds(), computeMonthlyInterviewAndConversionCounts(), computeRequestProgress(), CONVERSION_EVENT_STAGES, DueFollowupItem (+33 more)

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
Cohesion: 0.29
Nodes (6): Acceptance template (copy per task when briefing a sub-agent), Phase 0 — Foundation (mostly sequential), Phase 1 — MVP, Phase 2 — Scoring, profiles, leaderboard, Phase 3 — Analytics and polish, TASKS.md — Backlog (edited by the orchestrator only)

### Community 146 - "Slides"
Cohesion: 0.33
Nodes (5): References (Knowledge Base), Routing, Slides, Subcommands, When to Use

### Community 148 - "$type"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 149 - "radius"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 150 - "lg"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 151 - "sm"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 152 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, @parcel/watcher, @swc/core, minimumReleaseAgeExclude

### Community 153 - "padding-y"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 154 - "xl"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 155 - "none"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 156 - "search"
Cohesion: 0.17
Nodes (9): _exact_match_diagnostic(), _exact_stack_identifier(), _load_rows_or_empty(), _project_row(), search(), search_stack(), _style_search_destination(), _suggest_terms() (+1 more)

### Community 157 - "16"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 158 - "1"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 159 - "3"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 160 - "8"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 161 - "destructive"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 162 - "destructive-foreground"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 163 - "muted"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 164 - "primary-foreground"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 165 - "ring"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 166 - "secondary-foreground"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

### Community 167 - "pending-schemas.ts"
Cohesion: 0.06
Nodes (48): AdminContext, bulkConfirmPendingAction(), BulkConfirmPendingActionResult, confirmPendingAction(), ConfirmPendingActionResult, isRpcSuccess(), mapValidationIssues(), PendingFieldKey (+40 more)

### Community 168 - "admin-analytics-view.tsx"
Cohesion: 0.08
Nodes (22): CsvLocale, ExportReportType, buildReportExportHref(), BuildReportExportHrefOptions, ExportReportFilters, ExportReportsPanel(), ExportReportsPanelProps, REPORT_TYPES (+14 more)

### Community 169 - "app-shell.tsx"
Cohesion: 0.27
Nodes (11): AppShell(), AppShellProps, getInitials(), getRoleBadgeVariant(), NAV_ICONS, getMobilePrimaryTabs(), getNavItemsForRole(), isNavItemActive() (+3 more)

### Community 170 - "requests/actions.ts"
Cohesion: 0.09
Nodes (33): AdminContext, BehaviorFieldKey, BehaviorTranslator, requireActiveAdmin(), upsertBehaviorRatingAction(), UpsertBehaviorRatingActionResult, AdminContext, changeHiringRequestStatusAction() (+25 more)

### Community 185 - "recruiters-manager.tsx"
Cohesion: 0.09
Nodes (14): ACTION_ICONS, DrawerTargetState, PendingQueueViewProps, TAB_ICONS, GroupedPendingQueue, RatingFieldKey, CreateFieldKey, RoleFilter (+6 more)

### Community 186 - "vitest"
Cohesion: 0.08
Nodes (24): @testing-library/react, vitest, messages, renderViewer(), sampleActors, sampleEntries, messages, mockRefresh (+16 more)

### Community 187 - "login/actions.ts"
Cohesion: 0.24
Nodes (12): zod@4.6.7, zod, signInAction(), SignInState, signOutAction(), getLockoutWindowStartIso(), isLockoutExceeded(), LOCKOUT_MAX_FAILURES (+4 more)

### Community 189 - "argparse"
Cohesion: 0.08
Nodes (13): build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main(), generate_html() (+5 more)

### Community 190 - "middleware.ts"
Cohesion: 0.22
Nodes (11): isApiRoute(), isPublicRoute(), isValidSupabaseConfig(), jsonErrorWithCookies(), PUBLIC_ROUTES, redirectWithCookies(), CookieSetter, { createServerClientMock, getUserMock, signOutMock, maybeSingleMock, eqMock, selectMock } (+3 more)

### Community 192 - "settings-manager.test.tsx"
Cohesion: 0.14
Nodes (11): SettingsManagerProps, messages, mockRefresh, renderSettings(), sampleFamilies, sampleJobs, sampleSources, JobCatalogItem (+3 more)

### Community 194 - "logo/core.py"
Cohesion: 0.21
Nodes (5): detect_domain(), _load_csv(), search(), search_all(), _search_csv()

### Community 196 - "_normalize"
Cohesion: 0.25
Nodes (4): _legacy_successor_guidance(), _normalize(), _stack_query_requests_legacy(), _stack_row_filter()

### Community 197 - "_row_identities"
Cohesion: 0.25
Nodes (4): _exact_row_identity(), _row_identities(), _style_identity(), _suggest_identities()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1908 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `[id]/actions.ts`, `index.ts`, `analytics-helpers.ts`, `candidates/actions.ts`, `cn`, `request-schemas.ts`, `home-requests-helpers.ts`, `route.ts`, `vitest`, `settings/actions.ts`, `pending-schemas.ts`, `admin-analytics-view.tsx`, `app-shell.tsx`, `permissions.ts`, `theme.ts`, `call-result-drawer.tsx`, `audit-log-viewer.tsx`, `login/actions.ts`, `devDependencies`, `candidate-detail.tsx`, `middleware.ts`, `settings-manager.test.tsx`, `admin-analytics-view.test.tsx`, `behavior-schemas.ts`, `dates.ts`, `user-schemas.ts`, `scoring/index.ts`, `request.ts`, `recommendations.ts`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `scripts/core.py` be split into smaller, more focused modules?**
  _Cohesion score 0.14130434782608695 - nodes in this community are weakly interconnected._
- **Why does `next-intl` connect `audit-log-viewer.tsx` to `[id]/actions.ts`, `index.ts`, `cn`, `candidates/actions.ts`, `isSupabaseConfigured`, `home-requests-helpers.ts`, `settings/actions.ts`, `vitest`, `settings/actions.ts`, `pending-schemas.ts`, `admin-analytics-view.tsx`, `app-shell.tsx`, `permissions.ts`, `requests/actions.ts`, `theme.ts`, `dependencies`, `react`, `call-result-drawer.tsx`, `recruiter-profile-view.tsx`, `recruiters-manager.tsx`, `vitest`, `login/actions.ts`, `devDependencies`, `candidate-detail.tsx`, `settings-manager.test.tsx`, `admin-analytics-view.test.tsx`, `behavior-schemas.ts`, `dates.ts`, `request.ts`, `leaderboard-view.tsx`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `ShadcnInstaller` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `index.ts`, `settings/actions.ts`, `pending-schemas.ts`, `admin-analytics-view.tsx`, `app-shell.tsx`, `request-schemas.ts`, `SettingsManager`, `theme.ts`, `leaderboard-view.tsx`, `home-requests-helpers.ts`, `dates.ts`, `react`, `user-schemas.ts`, `call-result-drawer.tsx`, `audit-log-viewer.tsx`, `recruiter-profile-view.tsx`, `recruiters-manager.tsx`, `candidate-detail.tsx`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05658381808566896 - nodes in this community are weakly interconnected._