-- Idempotent seed data for Aqua Recruiter Performance Tracker
-- Covers: 7 job families, 25 jobs, 9 candidate sources, and 7 default settings.
-- Profiles and demo data are seeded separately in A-05.

-- 1. Job families (7 defaults from PRD.md §4.3)
insert into public.job_families (name_ar, name_en, sort_order)
values
  ('الصيانة والتركيبات', 'Maintenance & Installation', 1),
  ('التحصيل والمالية', 'Collection & Finance', 2),
  ('الكول سنتر والمبيعات', 'Call Center & Sales', 3),
  ('التشغيل واللوجستيات', 'Operations & Logistics', 4),
  ('الإدارة والسكرتارية', 'Admin & Secretarial', 5),
  ('تكنولوجيا المعلومات', 'Technology', 6),
  ('الموارد البشرية والقانونية والتدريب', 'HR, Legal & Training', 7)
on conflict (name_en) do update
set
  name_ar = excluded.name_ar,
  sort_order = excluded.sort_order;

-- 2. Jobs (25 exact titles from PRD.md §4)
insert into public.jobs (
  title_ar,
  title_en,
  family_id,
  level,
  decision_track,
  volume_type
)
select
  v.title_ar,
  v.title_en,
  jf.id,
  v.level::public.job_level,
  v.decision_track::public.decision_track,
  v.volume_type::public.volume_type
from (
  values
    -- Maintenance & Installation (4)
    ('فني صيانة', 'Maintenance Technician', 'Maintenance & Installation', 'employee', 'recruiter', 'bulk'),
    ('مشرف تركيبات', 'Installation Supervisor', 'Maintenance & Installation', 'team_lead', 'recruiter', 'single'),
    ('تيم ليدر فنيين صيانة', 'Maintenance Technicians Team Lead', 'Maintenance & Installation', 'team_lead', 'manager', 'single'),
    ('مدرب الفنيين', 'Technicians Trainer', 'Maintenance & Installation', 'employee', 'manager', 'single'),

    -- Collection & Finance (4)
    ('مندوب تحصيل', 'Collection Representative', 'Collection & Finance', 'employee', 'recruiter', 'bulk'),
    ('محاسب', 'Accountant', 'Collection & Finance', 'employee', 'manager', 'single'),
    ('محاسب أوراق قبض', 'Notes Receivable Accountant', 'Collection & Finance', 'employee', 'manager', 'single'),
    ('رئيس قسم أوراق القبض', 'Notes Receivable Section Head', 'Collection & Finance', 'manager', 'manager', 'single'),

    -- Call Center & Sales (4)
    ('كول سنتر', 'Call Center Agent', 'Call Center & Sales', 'employee', 'manager', 'single'),
    ('كول سنتر متابعة', 'Follow-up Call Center Agent', 'Call Center & Sales', 'employee', 'manager', 'single'),
    ('تلي سيلز', 'Telesales Agent', 'Call Center & Sales', 'employee', 'manager', 'bulk'),
    ('تيم ليدر كول سنتر', 'Call Center Team Lead', 'Call Center & Sales', 'team_lead', 'manager', 'single'),

    -- Operations & Logistics (3)
    ('منسق خطوط السير', 'Route Coordinator', 'Operations & Logistics', 'employee', 'manager', 'single'),
    ('تيم ليدر منسق خطوط السير', 'Route Coordination Team Lead', 'Operations & Logistics', 'team_lead', 'manager', 'single'),
    ('سائقين', 'Driver', 'Operations & Logistics', 'employee', 'manager', 'single'),

    -- Admin & Secretarial (3)
    ('سكرتارية تنفيذية', 'Executive Secretary', 'Admin & Secretarial', 'employee', 'manager', 'single'),
    ('سكرتارية', 'Secretary', 'Admin & Secretarial', 'employee', 'manager', 'single'),
    ('مشرفة السكرتارية', 'Secretarial Supervisor', 'Admin & Secretarial', 'team_lead', 'manager', 'single'),

    -- Technology (2)
    ('IT', 'IT Specialist', 'Technology', 'employee', 'manager', 'single'),
    ('IT Manager', 'IT Manager', 'Technology', 'manager', 'manager', 'single'),

    -- HR, Legal & Training (5)
    ('أخصائي توظيف', 'Recruitment Specialist', 'HR, Legal & Training', 'employee', 'manager', 'single'),
    ('أخصائي شئون عاملين', 'Personnel Specialist', 'HR, Legal & Training', 'employee', 'manager', 'single'),
    ('شئون قانونية', 'Legal Affairs Specialist', 'HR, Legal & Training', 'employee', 'manager', 'single'),
    ('مدير شئون قانونية', 'Legal Affairs Manager', 'HR, Legal & Training', 'manager', 'manager', 'single'),
    ('مدرب تطوير الموظفين', 'Employee Development Trainer', 'HR, Legal & Training', 'employee', 'manager', 'single')
) as v (title_ar, title_en, family_en, level, decision_track, volume_type)
join public.job_families jf on jf.name_en = v.family_en
on conflict (title_ar) do update
set
  title_en = excluded.title_en,
  family_id = excluded.family_id,
  level = excluded.level,
  decision_track = excluded.decision_track,
  volume_type = excluded.volume_type;

-- 3. Candidate sources (9 defaults from PRD.md §5.3)
insert into public.sources (name_ar, name_en)
values
  ('لينكدإن', 'LinkedIn'),
  ('فيسبوك', 'Facebook'),
  ('تيك توك', 'TikTok'),
  ('إنستغرام', 'Instagram'),
  ('جروب واتساب', 'WhatsApp group'),
  ('موقع توظيف', 'Job site'),
  ('ترشيح موظف', 'Employee referral'),
  ('حضور مباشر', 'Walk-in'),
  ('أخرى', 'Other')
on conflict (name_en) do update
set
  name_ar = excluded.name_ar;

-- 4. Default system settings (7 keys from STACK.md §5 & PRD.md §6.2)
insert into public.settings (key, value)
values
  (
    'score_weights_bulk',
    '{"volume": 15, "show_rate": 15, "acceptance": 15, "contracts": 20, "retention_30": 25, "behavior": 10}'::jsonb
  ),
  (
    'score_weights_single',
    '{"screening_quality": 25, "show_rate": 10, "contracts": 15, "retention_30": 25, "speed": 15, "behavior": 10}'::jsonb
  ),
  (
    'score_targets',
    '{"monthly_leads": 60, "monthly_calls": 180, "speed_days_single": 21}'::jsonb
  ),
  ('min_sample', '5'::jsonb),
  ('claim_window_days', '14'::jsonb),
  ('leaderboard_mode', '"full"'::jsonb),
  ('retention_days', '30'::jsonb)
on conflict (key) do update
set
  value = excluded.value,
  updated_at = now();
