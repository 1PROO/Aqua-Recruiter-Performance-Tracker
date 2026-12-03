# Graph Report - Aqua Recruiter Performance Tracker  (2026-12-04)

## Corpus Check
- 262 files · ~288,039 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: .csv 53, (none) 3, .example 1)

## Summary
- 3391 nodes · 6259 edges · 204 communities (158 shown, 46 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 120 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `679b2284`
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
- vitest
- candidates/actions.ts
- validate_data.py
- requests/actions.ts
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
- next-intl
- Logo Usage Rules
- Component Specifications
- html-token-validator.py
- shadcn/ui Accessibility Patterns
- requests-manager.tsx
- PRD — Aqua Recruiter Performance Tracker
- vitest
- TestTokenizer
- Asset Approval Checklist
- Logo AI Prompt Engineering
- read_rows
- Color Palette Management
- CIP Deliverable Guide
- States and Variants
- UI Styling Skill
- test_core_data_quality.py
- recruiters-manager.tsx
- theme.ts
- Workflow
- csv
- dependencies
- Design System
- Tailwind CSS Customization
- recruiters/actions.ts
- logo/search.py
- logo/core.py
- generate-slide.py
- spacing
- TestTailwindConfigGenerator
- audit-log-viewer.tsx
- test_design_system_mode.py
- steps
- Routing by Task Type
- shadcn/ui Theming & Customization
- devDependencies
- Card
- compilerOptions
- Asset Organization Guide
- Primary Color Meanings
- Core Logo Types
- fetch-background.py
- color
- TestThresholdGate
- 3. Logo Usage
- Brand Consistency Checklist
- CIP Mockup Prompt Engineering
- Color Semantics
- cip/generate.py
- TestWebStackFreshness
- candidates-browser.tsx
- Design Principles
- Design Principles
- fontSize
- DESIGN SYSTEM — Aqua Recruiter Tracker
- login/actions.ts
- extract-colors.cjs
- CIP Design Reference
- Icon Design Reference
- Copywriting Formulas
- Copywriting Formulas
- _palette_is_dark
- CatalogRefreshTest
- test_native_desktop_stack_freshness.py
- package.json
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
- _select_palette_for_mode
- TestDomainDetection
- TestSearchDomains
- test_style_taxonomy.py
- unittest
- AGENTS.md — Operating Rules for Aqua Recruiter Performance Tracker
- Primitive Tokens
- embed-tokens.cjs
- validate-tokens.cjs
- card
- GIT_WORKFLOW.md — Safe parallel work and easy rollback
- scripts
- candidates/actions.ts
- STACK — Aqua Recruiter Tracker
- Core Visual Elements
- inject-brand-context.cjs
- CIP Design Style Guide
- render-html.py
- main
- sync-brand-to-tokens.cjs
- Brand
- Slide Strategies
- Component Tokens
- generate-tokens.cjs
- button
- duration
- Slide Strategies
- parse_decision_rules
- PROGRESS.md — Living state (edited by the orchestrator only)
- input
- eslint.config.mjs
- open-requests-view.tsx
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
- @vitejs/plugin-react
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
- home-requests-helpers.ts
- call-schemas.ts
- @playwright/test
- slides-create.md
- create.md
- postcss.config.mjs
- pending-queue-view.tsx
- pending/actions.ts
- PendingQueueView
- candidates-browser.test.tsx
- .generate
- database.types.ts
- BM25
- BM25
- next-intl
- split_values
- TestBm25CoreBehavior
- pending-queue-view.test.tsx
- TestFixtureValidation
- server-only

## God Nodes (most connected - your core abstractions)
1. `cn()` - 80 edges
2. `TailwindConfigGenerator` - 58 edges
3. `RequestsManager()` - 48 edges
4. `react` - 47 edges
5. `next-intl` - 46 edges
6. `isSupabaseConfigured()` - 44 edges
7. `createClient()` - 43 edges
8. `RecruitersManager()` - 41 edges
9. `next` - 40 edges
10. `CandidateStage` - 37 edges

## Surprising Connections (you probably didn't know these)
- `SafePendingCandidateQueryRow` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/admin/pending/page.tsx → src/lib/theme/theme.ts
- `FollowupCandidateJoin` --references--> `CandidateStage`  [EXTRACTED]
  src/app/(app)/home/page.tsx → src/lib/theme/theme.ts
- `renderQueue()` --calls--> `PendingQueueView()`  [EXTRACTED]
  src/components/features/admin/pending/pending-queue-view.test.tsx → src/components/features/admin/pending/pending-queue-view.tsx
- `TestGeneratedConfigIsValidJs` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .agents/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .agents/skills/ui-styling/scripts/tailwind_config_gen.py
- `TestTailwindConfigGenerator` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .agents/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .agents/skills/ui-styling/scripts/tailwind_config_gen.py

## Import Cycles
- None detected.

## Communities (204 total, 46 thin omitted)

### Community 0 - "[id]/actions.ts"
Cohesion: 0.14
Nodes (36): CandidateMutationResult, fetchCandidateWithTrack(), getAuthorizedMutatingClient(), isRpcOk(), logCallAction(), recordInterviewAttendanceAction(), recordRecruiterDecisionAction(), scheduleInterviewAction() (+28 more)

### Community 1 - "scripts/core.py"
Cohesion: 0.06
Nodes (31): BM25, _contains_phrase(), detect_domain(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _exact_stack_identifier(), _file_signature() (+23 more)

### Community 2 - "ShadcnInstaller"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 3 - "index.ts"
Cohesion: 0.08
Nodes (25): class-variance-authority, radix-ui, react, BadgeProps, badgeVariants, Checkbox(), CheckboxProps, DialogContentProps (+17 more)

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
Cohesion: 0.09
Nodes (34): idx_jobs_family_id, idx_jobs_is_active, idx_profiles_is_active, idx_profiles_role, public.job_families, public.jobs, public.profiles, public.settings (+26 more)

### Community 8 - "vitest"
Cohesion: 0.08
Nodes (21): @testing-library/react@16.3.3, @testing-library/react, vitest, messages, renderManager(), sampleProfiles, messages, renderManager() (+13 more)

### Community 9 - "candidates/actions.ts"
Cohesion: 0.12
Nodes (29): formatAuthorizedPhone(), formatAuthorizedPhone(), buildCandidateSearchFilter(), CandidateListItem, CANDIDATES_DEFAULT_PAGE_SIZE, CANDIDATES_MAX_PAGE_SIZE, FULL_NAME_MAX_LENGTH, groupCandidatesForKanban() (+21 more)

### Community 10 - "validate_data.py"
Cohesion: 0.09
Nodes (33): TestGeneratedCatalogContract, _catalog_date(), _check_app_interface_contract(), _check_catalog_contract(), _check_catalog_summary(), _check_chart_contract(), _check_color_contract(), _check_core_data_contract() (+25 more)

### Community 11 - "requests/actions.ts"
Cohesion: 0.09
Nodes (34): AdminContext, createHiringRequestAction(), mapValidationIssues(), MutateRequestActionResult, REQUEST_SELECT, RequestFieldKey, RequestsTranslator, updateHiringRequestAction() (+26 more)

### Community 12 - "isSupabaseConfigured"
Cohesion: 0.12
Nodes (33): nextConfig, withNextIntl, next, AdminAuditPage(), dynamic, AdminPendingPage(), dynamic, JobJoin (+25 more)

### Community 13 - "Brand Guidelines v1.0"
Cohesion: 0.05
Nodes (37): 1. Color Palette, 2. Typography, 3. Logo Usage, 4. Voice & Tone, 5. Imagery Guidelines, 6. Design Components, Accessibility, AI Image Generation (+29 more)

### Community 14 - "[id]/page.tsx"
Cohesion: 0.06
Nodes (46): zod@4.6.7, zod, RawCandidateJoinRow, CallLogJoinRow, CandidateDetailRow, dynamic, EventJoinRow, JobFamilyJoin (+38 more)

### Community 15 - "Design"
Cohesion: 0.06
Nodes (35): Banner Design (Built-in), Banner: Design Rules, Banner: Quick Size Reference, Banner: Top Art Styles, Banner: Workflow, CIP Design (Built-in), CIP: Generate Brief, CIP: Generate Mockups (+27 more)

### Community 16 - "Canvas Design System"
Cohesion: 0.06
Nodes (35): 1. Visual Communication First, 2. Minimal Text Integration, 3. Expert Craftsmanship, 4. Systematic Patterns, Analog Meditation, Approach, Canvas Boundaries, Canvas Design System (+27 more)

### Community 18 - "Prerequisites"
Cohesion: 0.06
Nodes (34): Accessibility, Available Domains, Available Stacks, Common Rules for Professional UI, Common Sticking Points, Example Workflow, How to Use This Skill, Icons & Visual Elements (+26 more)

### Community 19 - "json"
Cohesion: 0.10
Nodes (6): test_sync_parses_bundled_starter_template(), main(), _run(), test_flags_hardcoded_hex_sharing_line_with_token(), test_token_only_line_reports_no_violation(), TestDiagnosticsContracts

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
Cohesion: 0.05
Nodes (16): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+8 more)

### Community 25 - "next-intl"
Cohesion: 0.14
Nodes (22): lucide-react, AppShell(), AppShellProps, getInitials(), getRoleBadgeVariant(), NAV_ICONS, ShellUser, LocaleSwitcher() (+14 more)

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

### Community 30 - "requests-manager.tsx"
Cohesion: 0.15
Nodes (17): changeHiringRequestStatusAction(), FormFieldKey, getFamilyName(), getJobTitle(), getPriorityBadgeVariant(), getStatusBadgeVariant(), RequestsManager(), handleStatusChange() (+9 more)

### Community 31 - "PRD — Aqua Recruiter Performance Tracker"
Cohesion: 0.07
Nodes (27): 10. Non-goals (v1), 11. Phases, 12. Assumptions to confirm with the client, 13. Success criteria, 1. Purpose, 2. Users and roles, 3. Language and branding, 4.1 Decision track (who interviews and decides) (+19 more)

### Community 32 - "vitest"
Cohesion: 0.14
Nodes (21): fetchAuditLogsAction(), FetchAuditLogsResult, AuditLogViewerProps, messages, renderViewer(), sampleActors, sampleEntries, AUDIT_ENTITY_FILTERS (+13 more)

### Community 34 - "Asset Approval Checklist"
Cohesion: 0.08
Nodes (25): Accessibility, Archival, Asset Approval Checklist, Automation Support, Color Compliance, Common Issues & Fixes, Content Accessibility, Content Quality (+17 more)

### Community 35 - "Logo AI Prompt Engineering"
Cohesion: 0.08
Nodes (25): Common Pitfalls, Core Prompt Structure, Detailed Brief, Eco/Sustainable, Effective Keywords by Style, Fashion Brand, Healthcare, Industry-Specific Prompts (+17 more)

### Community 36 - "read_rows"
Cohesion: 0.19
Nodes (3): read_rows(), TestLandingAndStackContract, TestReasoningContract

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

### Community 41 - "test_core_data_quality.py"
Cohesion: 0.15
Nodes (10): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _check_typography_contract(), _configured_font_names(), _declared_weights() (+2 more)

### Community 42 - "recruiters-manager.tsx"
Cohesion: 0.12
Nodes (23): resetUserPinAction(), toggleUserActiveAction(), CreateFieldKey, getInitials(), getRoleBadgeVariant(), RecruitersManager(), focusErrorSummary(), handleCreateOpenChange() (+15 more)

### Community 43 - "theme.ts"
Cohesion: 0.27
Nodes (9): BRAND, CANDIDATE_STAGES, HEATMAP_SCALE, HeatmapStep, STAGE_META, StageIconName, StageMeta, StageTone (+1 more)

### Community 44 - "Workflow"
Cohesion: 0.08
Nodes (23): Art Direction Styles (Reuse from Banner), Color & Contrast, Design Best Practices, HTML Design Rules, HTML Template Structure, Option A: Chrome Headless CLI (Recommended — zero dependencies), Option B: chrome-devtools skill, Option C: Playwright script (+15 more)

### Community 45 - "csv"
Cohesion: 0.20
Nodes (6): detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv()

### Community 46 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@0.7.1, clsx@2.1.1, date-fns@4.4.0, date-fns-tz@3.2.0, @hookform/resolvers@7.0.10, lucide-react@1.87.0, next@16.5.0 (+16 more)

### Community 47 - "Design System"
Cohesion: 0.09
Nodes (22): Best Practices, Chart.js Integration, Command, Component Spec Pattern, Contextual Decision Flow, Decision System CSVs, Design System, Integration (+14 more)

### Community 48 - "Tailwind CSS Customization"
Cohesion: 0.09
Nodes (22): @apply Directive, Best Practices, Color Customization, Complete Tailwind Config, Configuration Examples, Content Configuration, Custom Color Palette, Custom Font Sizes (+14 more)

### Community 49 - "recruiters/actions.ts"
Cohesion: 0.18
Nodes (14): RecruitersManagerProps, AdminUserProfile, ASSIGNABLE_ROLES, AssignableRole, CreateUserInput, createUserSchema, normalizePinDigits(), PIN_REGEX (+6 more)

### Community 51 - "logo/core.py"
Cohesion: 0.21
Nodes (5): detect_domain(), _load_csv(), search(), search_all(), _search_csv()

### Community 52 - "generate-slide.py"
Cohesion: 0.09
Nodes (14): format_brief(), format_results(), main(), _e(), generate_chart_slide(), generate_cta_slide(), generate_deck(), generate_metrics_slide() (+6 more)

### Community 53 - "spacing"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 55 - "audit-log-viewer.tsx"
Cohesion: 0.14
Nodes (26): AuditLogViewer(), getEntityBadgeVariant(), getRoleBadgeVariant(), CallResultDrawer(), CallResultForm(), FOLLOWUP_PRESETS, OUTCOME_ICONS, BannerAlertState (+18 more)

### Community 56 - "test_design_system_mode.py"
Cohesion: 0.14
Nodes (6): _filter_anti_patterns_for_mode(), _query_wants_dark(), _resolve_color_mode(), _style_is_dark_primary(), TestAntiPatternGating, TestModeResolution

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
Nodes (22): devDependencies, jsdom@31.0.1, prettier@3.10.2, prettier-plugin-tailwindcss@0.8.1, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, tw-animate-css@1.4.0, @types/node@26.6.11 (+14 more)

### Community 61 - "Card"
Cohesion: 0.27
Nodes (13): AdminAuditLoading(), AdminRecruitersLoading(), AdminRequestsLoading(), CandidateDetailLoading(), CandidatesLoading(), dynamic, LoginPage(), Card() (+5 more)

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

### Community 73 - "cip/generate.py"
Cohesion: 0.19
Nodes (7): build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main()

### Community 75 - "candidates-browser.tsx"
Cohesion: 0.14
Nodes (21): recruiterTransitionAction(), CandidateDetail(), handleQuickTransition(), CandidatesBrowser(), DEFAULT_FILTERS, QuickAddCandidateButton(), RecruiterHomeView(), Badge() (+13 more)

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

### Community 82 - "login/actions.ts"
Cohesion: 0.16
Nodes (19): AdminContext, AdminTranslator, createUserAccountAction(), CreateUserActionResult, isDuplicateAuthError(), requireActiveAdmin(), ResetUserPinActionResult, ToggleUserActiveActionResult (+11 more)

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

### Community 88 - "_palette_is_dark"
Cohesion: 0.18
Nodes (4): _palette_is_dark(), _relative_luminance(), TestEndToEndCoherence, TestLuminance

### Community 91 - "package.json"
Cohesion: 0.13
Nodes (14): libphonenumber-js@1.13.18, react-dom@19.3.1, react-hook-form@7.92.0, react-is@19.3.1, @tanstack/react-table@8.21.3, name, packageManager, private (+6 more)

### Community 92 - "request.ts"
Cohesion: 0.23
Nodes (10): localeSchema, DEFAULT_LOCALE, isValidLocale(), Locale, LOCALE_COOKIE, LOCALES, deepMerge(), isPlainObject() (+2 more)

### Community 93 - "seed_demo.mjs"
Cohesion: 0.24
Nodes (14): addDaysIso(), buildEventChain(), daysAgoIso(), DEMO_CANDIDATES, DEMO_REQUESTS, DEMO_USERS, ensureCatalogMaps(), ensureDemoUsers() (+6 more)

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

### Community 108 - "_select_palette_for_mode"
Cohesion: 0.22
Nodes (4): _contrast_ratio(), _derive_dark_palette(), _select_palette_for_mode(), TestPaletteSelection

### Community 112 - "unittest"
Cohesion: 0.10
Nodes (4): read_rows(), read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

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

### Community 120 - "candidates/actions.ts"
Cohesion: 0.13
Nodes (31): CandidateRelationJob, CandidateRelationOwner, CandidateRelationRequest, CandidateRelationSource, extractInput(), fetchCandidateFilterOptions(), fetchQuickAddOptions(), mapCandidateRow() (+23 more)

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

### Community 125 - "render-html.py"
Cohesion: 0.25
Nodes (4): generate_html(), get_deliverable_info(), get_image_base64(), main()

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

### Community 136 - "parse_decision_rules"
Cohesion: 0.21
Nodes (5): apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), _check_reasoning_contract()

### Community 137 - "PROGRESS.md — Living state (edited by the orchestrator only)"
Cohesion: 0.22
Nodes (8): Current phase, Decisions log, Known issues, Notes for next session, Open assumptions (see PRD §12), Pinned versions, PROGRESS.md — Living state (edited by the orchestrator only), Release tags

### Community 138 - "input"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 139 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (7): eslintConfig, eslint@9.39.5, eslint-config-next@16.5.0, eslint-config-prettier@10.1.9, eslint, eslint-config-next, eslint-config-prettier

### Community 140 - "open-requests-view.tsx"
Cohesion: 0.10
Nodes (22): QuickAddRequestOption, QuickAddSourceOption, computeRequestProgress(), filterHiringRequests(), OpenRequestItem, RequestCandidateItem, DEFAULT_FILTERS, getPriorityBadgeVariant() (+14 more)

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
Cohesion: 0.14
Nodes (23): ADMIN_PENDING_TARGET_STAGES, basePendingConfirmationObject, BULK_CONFIRM_MAX_COUNT, BulkConfirmPendingParsed, bulkConfirmPendingSchema, cairoDateToOccurredAtIso(), computeCairoDaysElapsed(), ConfirmPendingParsed (+15 more)

### Community 168 - "home-requests-helpers.ts"
Cohesion: 0.14
Nodes (19): dynamic, FollowupCandidateJoin, JobJoin, RequestJoin, ACTIVE_PIPELINE_CANDIDATE_STAGES, computeCairoDayBounds(), computeMonthlyInterviewAndConversionCounts(), CONVERSION_EVENT_STAGES (+11 more)

### Community 169 - "call-schemas.ts"
Cohesion: 0.14
Nodes (19): handleSubmit(), resolveNextFollowupIso(), cairoDateInputToIso(), CALL_NOTE_MAX_LENGTH, CALL_OUTCOMES, CANDIDATE_NAME_MAX_LENGTH, FollowupPreset, getCairoFollowupPresetIso() (+11 more)

### Community 185 - "pending-queue-view.tsx"
Cohesion: 0.12
Nodes (9): ACTION_ICONS, DrawerTargetState, PendingQueueViewProps, TAB_ICONS, GroupedPendingQueue, PENDING_QUEUE_TABS, PendingActionDefinition, PendingActionKey (+1 more)

### Community 186 - "pending/actions.ts"
Cohesion: 0.21
Nodes (15): AdminContext, bulkConfirmPendingAction(), BulkConfirmPendingActionResult, confirmPendingAction(), ConfirmPendingActionResult, isRpcSuccess(), mapValidationIssues(), PendingFieldKey (+7 more)

### Community 187 - "PendingQueueView"
Cohesion: 0.18
Nodes (7): getButtonVariantForAction(), getJobTitle(), PendingQueueView(), focusErrorSummary(), handleConfirmSubmit(), mapClientIssues(), removeConfirmedFromQueue()

### Community 188 - "candidates-browser.test.tsx"
Cohesion: 0.19
Nodes (12): CandidateFilterRequestOption, CandidateFilterSourceOption, SearchCandidatesResult, CandidatesBrowserProps, FILTER_REQUESTS, FILTER_SOURCES, makeResult(), { mockSearchCandidatesAction } (+4 more)

### Community 190 - "database.types.ts"
Cohesion: 0.20
Nodes (8): @supabase/ssr, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, TablesInsert, TablesUpdate

### Community 194 - "next-intl"
Cohesion: 0.33
Nodes (5): next-intl, ibmPlexSansArabic, metadata, RootLayout(), AppToaster()

### Community 195 - "split_values"
Cohesion: 0.47
Nodes (3): split_values(), style_identities(), TestStyleIdentityContract

### Community 197 - "pending-queue-view.test.tsx"
Cohesion: 0.40
Nodes (4): messages, mockRefresh, renderQueue(), sampleQueue

## Knowledge Gaps
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TailwindConfigGenerator` connect `TailwindConfigGenerator` to `._base_config`, `.test_node_check_parses_generated_config`, `.generate_config_string`, `.add_colors`, `.add_plugins`, `json`, `.recommend_plugins`, `TestTailwindConfigGenerator`, `main`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `TailwindConfigGenerator` (e.g. with `TestGeneratedConfigIsValidJs` and `TestTailwindConfigGenerator`) actually correct?**
  _`TailwindConfigGenerator` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `[id]/actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13846153846153847 - nodes in this community are weakly interconnected._
- **Why does `next-intl` connect `next-intl` to `[id]/actions.ts`, `index.ts`, `vitest`, `requests/actions.ts`, `isSupabaseConfigured`, `open-requests-view.tsx`, `[id]/page.tsx`, `next-intl`, `requests-manager.tsx`, `vitest`, `recruiters-manager.tsx`, `dependencies`, `audit-log-viewer.tsx`, `pending-queue-view.tsx`, `pending/actions.ts`, `candidates-browser.test.tsx`, `Card`, `pending-queue-view.test.tsx`, `candidates-browser.tsx`, `login/actions.ts`, `package.json`, `request.ts`, `candidates/actions.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `scripts/core.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05563093622795115 - nodes in this community are weakly interconnected._
- **Why does `ShadcnInstaller` connect `ShadcnInstaller` to `json`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `ShadcnInstaller` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._