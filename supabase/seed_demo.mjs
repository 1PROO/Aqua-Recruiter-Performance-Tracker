// Idempotent demo seed script for Aqua Recruiter Performance Tracker
// Usage: node --env-file=.env.local supabase/seed_demo.mjs

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const DEMO_PIN = "123456";
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgoIso(days, hourUtc = 10) {
  const d = new Date(Date.now() - days * DAY_MS);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
}

function todayAtUtcHour(hourUtc) {
  const d = new Date();
  d.setUTCHours(hourUtc, 30, 0, 0);
  return d.toISOString();
}

function futureDaysIso(days, hourUtc = 11) {
  const d = new Date(Date.now() + days * DAY_MS);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d.toISOString();
}

function addDaysIso(iso, days) {
  return new Date(new Date(iso).getTime() + days * DAY_MS).toISOString();
}

function cairoMonthStart(monthsAgo = 0) {
  const ym = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
  const [yearStr, monthStr] = ym.split("-");
  const d = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 - monthsAgo, 1));
  return d.toISOString().slice(0, 10);
}

const DEMO_USERS = [
  { username: "1PROO", display_name: "1PROO — مطور النظام", role: "developer", password: "Admin@12345" },
  { username: "admin", display_name: "أحمد — مدير النظام", role: "admin", password: DEMO_PIN },
  { username: "owner", display_name: "الإدارة العليا", role: "viewer", password: DEMO_PIN },
  { username: "sara", display_name: "سارة محمود", role: "recruiter", password: DEMO_PIN },
  { username: "omar", display_name: "عمر حسن", role: "recruiter", password: DEMO_PIN },
  { username: "nadia", display_name: "نادية عادل", role: "recruiter", password: DEMO_PIN },
];

const DEMO_REQUESTS = [
  {
    key: "maint",
    jobTitleAr: "فني صيانة",
    department: "الصيانة الميدانية",
    headcount: 10,
    priority: "urgent",
    status: "open",
    targetDaysOffset: 20,
    notes: "توسعة فرق الصيانة في القاهرة والجيزة — دفعة عاجلة",
  },
  {
    key: "collect",
    jobTitleAr: "مندوب تحصيل",
    department: "التحصيل الميداني",
    headcount: 8,
    priority: "high",
    status: "open",
    targetDaysOffset: 25,
    notes: "مطلوب مناديب تحصيل لتغطية مناطق شرق القاهرة والدلتا",
  },
  {
    key: "telesales",
    jobTitleAr: "تلي سيلز",
    department: "المبيعات الهاتفية",
    headcount: 6,
    priority: "normal",
    status: "open",
    targetDaysOffset: 30,
    notes: "فريق مبيعات مسائي لمتابعة عملاء الفلاتر المنزلية",
  },
  {
    key: "accountant",
    jobTitleAr: "محاسب",
    department: "الإدارة المالية",
    headcount: 2,
    priority: "high",
    status: "open",
    targetDaysOffset: 15,
    notes: "خبرة سنتين على الأقل في الحسابات العامة والمخازن",
  },
  {
    key: "it",
    jobTitleAr: "IT",
    department: "تكنولوجيا المعلومات",
    headcount: 1,
    priority: "normal",
    status: "closed",
    targetDaysOffset: -5,
    notes: "دعم فني داخلي للشبكات وأجهزة الشركة — تم الإغلاق",
  },
];

// 30 deterministic demo candidates across all 3 recruiters, 5 requests, and 14 stages
const DEMO_CANDIDATES = [
  // 1-2: new
  {
    phone: "+201090000001",
    name: "مصطفى إبراهيم",
    owner: "sara",
    req: "maint",
    source: "Facebook",
    stage: "new",
    daysAgo: 1,
  },
  {
    phone: "+201090000002",
    name: "كريم سامي",
    owner: "omar",
    req: "collect",
    source: "TikTok",
    stage: "new",
    daysAgo: 1,
  },
  // 3-4: contacted (with follow-ups today)
  {
    phone: "+201090000003",
    name: "ياسر محمود",
    owner: "sara",
    req: "maint",
    source: "Facebook",
    stage: "contacted",
    daysAgo: 3,
    followupTodayHour: 12,
  },
  {
    phone: "+201090000004",
    name: "هدى نبيل",
    owner: "nadia",
    req: "telesales",
    source: "Instagram",
    stage: "contacted",
    daysAgo: 2,
    followupTodayHour: 13,
  },
  // 5-6: interested (with follow-ups today)
  {
    phone: "+201090000005",
    name: "محمود فتحي",
    owner: "omar",
    req: "collect",
    source: "WhatsApp group",
    stage: "interested",
    daysAgo: 4,
    followupTodayHour: 14,
  },
  {
    phone: "+201090000006",
    name: "أحمد طارق",
    owner: "sara",
    req: "accountant",
    source: "LinkedIn",
    stage: "interested",
    daysAgo: 4,
    followupTodayHour: 15,
  },
  // 7-9: interview_scheduled (including follow-ups today)
  {
    phone: "+201090000007",
    name: "حسام الدين علي",
    owner: "sara",
    req: "maint",
    source: "Employee referral",
    stage: "interview_scheduled",
    daysAgo: 5,
    followupTodayHour: 11,
  },
  {
    phone: "+201090000008",
    name: "مريم أشرف",
    owner: "nadia",
    req: "telesales",
    source: "Job site",
    stage: "interview_scheduled",
    daysAgo: 5,
  },
  {
    phone: "+201090000009",
    name: "إسلام جمال",
    owner: "omar",
    req: "collect",
    source: "Facebook",
    stage: "interview_scheduled",
    daysAgo: 6,
  },
  // 10-11: interview_attended (recruiter track)
  {
    phone: "+201090000010",
    name: "وليد سعيد",
    owner: "sara",
    req: "maint",
    source: "Walk-in",
    stage: "interview_attended",
    daysAgo: 7,
  },
  {
    phone: "+201090000011",
    name: "تامر عادل",
    owner: "omar",
    req: "collect",
    source: "Facebook",
    stage: "interview_attended",
    daysAgo: 8,
  },
  // 12-14: sent_to_manager (awaiting manager decision in Admin Pending queue)
  {
    phone: "+201090000012",
    name: "ياسمين صلاح",
    owner: "nadia",
    req: "telesales",
    source: "LinkedIn",
    stage: "sent_to_manager",
    daysAgo: 9,
    managerName: "أ. عمرو شوقي",
  },
  {
    phone: "+201090000013",
    name: "خالد عبد الرحمن",
    owner: "sara",
    req: "accountant",
    source: "Job site",
    stage: "sent_to_manager",
    daysAgo: 10,
    managerName: "أ. محمد السعيد",
  },
  {
    phone: "+201090000014",
    name: "دينا فوزي",
    owner: "nadia",
    req: "telesales",
    source: "Instagram",
    stage: "sent_to_manager",
    daysAgo: 8,
    managerName: "أ. عمرو شوقي",
  },
  // 15-17: accepted (awaiting contract in Admin Pending queue)
  {
    phone: "+201090000015",
    name: "رامي حسين",
    owner: "sara",
    req: "maint",
    source: "Employee referral",
    stage: "accepted",
    daysAgo: 12,
  },
  {
    phone: "+201090000016",
    name: "نورهان مجدي",
    owner: "nadia",
    req: "accountant",
    source: "LinkedIn",
    stage: "accepted",
    daysAgo: 11,
    managerName: "أ. محمد السعيد",
    paperRef: "PAPER-2026-101",
  },
  {
    phone: "+201090000017",
    name: "باسم شريف",
    owner: "omar",
    req: "collect",
    source: "WhatsApp group",
    stage: "accepted",
    daysAgo: 11,
  },
  // 18-19: contract_signed (awaiting training/work start in Admin Pending queue)
  {
    phone: "+201090000018",
    name: "هاني مصطفى",
    owner: "omar",
    req: "maint",
    source: "Facebook",
    stage: "contract_signed",
    daysAgo: 15,
  },
  {
    phone: "+201090000019",
    name: "سلمى رأفت",
    owner: "nadia",
    req: "telesales",
    source: "TikTok",
    stage: "contract_signed",
    daysAgo: 14,
    managerName: "أ. عمرو شوقي",
    paperRef: "PAPER-2026-102",
  },
  // 20-21: training_attended (awaiting work start in Admin Pending queue)
  {
    phone: "+201090000020",
    name: "شريف علاء",
    owner: "sara",
    req: "maint",
    source: "Walk-in",
    stage: "training_attended",
    daysAgo: 18,
  },
  {
    phone: "+201090000021",
    name: "أميرة كمال",
    owner: "nadia",
    req: "accountant",
    source: "Job site",
    stage: "training_attended",
    daysAgo: 17,
    managerName: "أ. محمد السعيد",
    paperRef: "PAPER-2026-103",
  },
  // 22-24: working (22 has retention_due_at <= now() for 30-day due queue!)
  {
    phone: "+201090000022",
    name: "أيمن عبد الله",
    owner: "sara",
    req: "maint",
    source: "Employee referral",
    stage: "working",
    daysAgo: 40,
    workStartedDaysAgo: 32,
  },
  {
    phone: "+201090000023",
    name: "فادي جرجس",
    owner: "omar",
    req: "collect",
    source: "Facebook",
    stage: "working",
    daysAgo: 25,
    workStartedDaysAgo: 18,
  },
  {
    phone: "+201090000024",
    name: "رانيا جمال",
    owner: "nadia",
    req: "telesales",
    source: "Facebook",
    stage: "working",
    daysAgo: 22,
    workStartedDaysAgo: 12,
    managerName: "أ. عمرو شوقي",
    paperRef: "PAPER-2026-104",
  },
  // 25-26: retained_30d
  {
    phone: "+201090000025",
    name: "زياد محمد",
    owner: "omar",
    req: "it",
    source: "LinkedIn",
    stage: "retained_30d",
    daysAgo: 55,
    workStartedDaysAgo: 45,
    managerName: "م. طارق يوسف",
    paperRef: "PAPER-2026-088",
  },
  {
    phone: "+201090000026",
    name: "علاء الدين صبري",
    owner: "sara",
    req: "maint",
    source: "Employee referral",
    stage: "retained_30d",
    daysAgo: 52,
    workStartedDaysAgo: 42,
  },
  // 27-30: negative terminal outcomes
  {
    phone: "+201090000027",
    name: "سعيد فاروق",
    owner: "omar",
    req: "collect",
    source: "TikTok",
    stage: "no_show",
    daysAgo: 9,
  },
  {
    phone: "+201090000028",
    name: "نهى إسماعيل",
    owner: "nadia",
    req: "telesales",
    source: "Instagram",
    stage: "not_interested",
    daysAgo: 6,
  },
  {
    phone: "+201090000029",
    name: "عماد حمدي",
    owner: "sara",
    req: "maint",
    source: "Other",
    stage: "not_interested",
    daysAgo: 7,
  },
  {
    phone: "+201090000030",
    name: "وائل محسن",
    owner: "nadia",
    req: "accountant",
    source: "Job site",
    stage: "rejected",
    daysAgo: 13,
    managerName: "أ. محمد السعيد",
    paperRef: "PAPER-2026-099",
  },
];

async function ensureDemoUsers() {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  const usersByEmail = new Map(
    (listData.users ?? []).filter((u) => u.email).map((u) => [u.email.toLowerCase(), u]),
  );

  const profileMap = new Map();

  for (const userDef of DEMO_USERS) {
    const email = `${userDef.username}@aqua-tracker.internal`.toLowerCase();
    let authUser = usersByEmail.get(email);

    if (!authUser) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        password: userDef.password ?? DEMO_PIN,
        email_confirm: true,
        user_metadata: {
          username: userDef.username,
          display_name: userDef.display_name,
        },
      });
      if (createErr) throw createErr;
      authUser = created.user;
    }

    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .upsert(
        {
          id: authUser.id,
          username: userDef.username,
          display_name: userDef.display_name,
          role: userDef.role,
          is_active: true,
        },
        { onConflict: "id" },
      )
      .select("id, username, role")
      .single();

    if (profileErr) throw profileErr;
    profileMap.set(userDef.username, profile);
  }

  return profileMap;
}

async function ensureCatalogMaps() {
  const [{ data: jobs, error: jobsErr }, { data: sources, error: srcErr }] = await Promise.all([
    supabase.from("jobs").select("id, title_ar, decision_track, volume_type"),
    supabase.from("sources").select("id, name_en"),
  ]);

  if (jobsErr) throw jobsErr;
  if (srcErr) throw srcErr;

  const jobsByTitle = new Map((jobs ?? []).map((j) => [j.title_ar, j]));
  const sourcesByName = new Map((sources ?? []).map((s) => [s.name_en, s]));

  for (const reqDef of DEMO_REQUESTS) {
    if (!jobsByTitle.has(reqDef.jobTitleAr)) {
      throw new Error(
        `Required catalog job "${reqDef.jobTitleAr}" not found. Apply migrations and supabase/seed.sql first.`,
      );
    }
  }

  return { jobsByTitle, sourcesByName };
}

async function ensureHiringRequests(adminId, jobsByTitle) {
  const { data: existingReqs, error: reqListErr } = await supabase
    .from("hiring_requests")
    .select("id, job_id, department, status");
  if (reqListErr) throw reqListErr;

  const requestMap = new Map();

  for (const reqDef of DEMO_REQUESTS) {
    const job = jobsByTitle.get(reqDef.jobTitleAr);
    const existing = (existingReqs ?? []).find(
      (r) => r.job_id === job.id && r.department === reqDef.department,
    );

    if (existing) {
      requestMap.set(reqDef.key, { ...existing, job });
      continue;
    }

    const targetDate = new Date(Date.now() + reqDef.targetDaysOffset * DAY_MS)
      .toISOString()
      .slice(0, 10);

    const { data: inserted, error: insErr } = await supabase
      .from("hiring_requests")
      .insert({
        job_id: job.id,
        department: reqDef.department,
        headcount: reqDef.headcount,
        priority: reqDef.priority,
        target_date: targetDate,
        status: reqDef.status,
        notes: reqDef.notes,
        created_by: adminId,
        closed_at: reqDef.status === "closed" ? daysAgoIso(5, 14) : null,
      })
      .select("id, job_id, department, status")
      .single();

    if (insErr) throw insErr;
    requestMap.set(reqDef.key, { ...inserted, job });
  }

  return requestMap;
}

function buildEventChain(candDef, recruiterId, adminId, isManagerTrack) {
  const baseIso = daysAgoIso(candDef.daysAgo, 9);
  const events = [
    {
      event_type: "registered",
      from_stage: null,
      to_stage: "new",
      actor_id: recruiterId,
      occurred_at: baseIso,
      paper_ref: null,
      note: "تسجيل مبدئي للمرشح",
    },
  ];

  const pushStage = (from, to, offsetHours, actor, paperRef = null, note = null) => {
    const prev = events[events.length - 1].occurred_at;
    const occurred_at = new Date(
      new Date(prev).getTime() + offsetHours * 60 * 60 * 1000,
    ).toISOString();
    events.push({
      event_type: "stage_changed",
      from_stage: from,
      to_stage: to,
      actor_id: actor,
      occurred_at,
      paper_ref: paperRef,
      note,
    });
  };

  if (candDef.stage === "new") return events;

  pushStage("new", "contacted", 3, recruiterId, null, "تم التواصل هاتفياً");
  if (candDef.stage === "contacted") return events;

  if (candDef.stage === "not_interested") {
    pushStage("contacted", "not_interested", 2, recruiterId, null, "غير مناسب للعمل حالياً");
    return events;
  }

  pushStage("contacted", "interested", 4, recruiterId, null, "مهتم وموافق على الشروط");
  if (candDef.stage === "interested") return events;

  pushStage("interested", "interview_scheduled", 12, recruiterId, null, "تم تحديد موعد المقابلة");
  if (candDef.stage === "interview_scheduled") return events;

  if (candDef.stage === "no_show") {
    pushStage("interview_scheduled", "no_show", 24, recruiterId, null, "لم يحضر المقابلة");
    return events;
  }

  if (isManagerTrack) {
    pushStage(
      "interview_scheduled",
      "sent_to_manager",
      24,
      recruiterId,
      null,
      "تم التحويل لمدير القسم",
    );
    if (candDef.stage === "sent_to_manager") return events;

    if (candDef.stage === "rejected") {
      pushStage(
        "sent_to_manager",
        "rejected",
        24,
        adminId,
        candDef.paperRef ?? null,
        "قرار مدير القسم بالرفض",
      );
      return events;
    }

    pushStage(
      "sent_to_manager",
      "accepted",
      24,
      adminId,
      candDef.paperRef ?? null,
      "موافقة مدير القسم",
    );
  } else {
    pushStage("interview_scheduled", "interview_attended", 24, recruiterId, null, "حضر المقابلة");
    if (candDef.stage === "interview_attended") return events;

    if (candDef.stage === "rejected") {
      pushStage("interview_attended", "rejected", 4, recruiterId, null, "غير مطابق للمعايير");
      return events;
    }

    pushStage("interview_attended", "accepted", 4, recruiterId, null, "مقبول مبدئياً");
  }

  if (candDef.stage === "accepted") return events;

  pushStage("accepted", "contract_signed", 24, adminId, null, "تم توقيع العقد");
  if (candDef.stage === "contract_signed") return events;

  pushStage("contract_signed", "training_attended", 24, adminId, null, "اجتاز التدريب بنجاح");
  if (candDef.stage === "training_attended") return events;

  const workStartedIso = candDef.workStartedDaysAgo
    ? daysAgoIso(candDef.workStartedDaysAgo, 9)
    : addDaysIso(events[events.length - 1].occurred_at, 1);

  events.push({
    event_type: "stage_changed",
    from_stage: "training_attended",
    to_stage: "working",
    actor_id: adminId,
    occurred_at: workStartedIso,
    paper_ref: null,
    note: "بدأ العمل الفعلي",
  });
  if (candDef.stage === "working") return events;

  events.push({
    event_type: "stage_changed",
    from_stage: "working",
    to_stage: "retained_30d",
    actor_id: adminId,
    occurred_at: addDaysIso(workStartedIso, 30),
    paper_ref: null,
    note: "أتم 30 يوم عمل بنجاح",
  });

  return events;
}

async function seedDemoCandidates(profileMap, requestMap, sourcesByName) {
  const adminId = profileMap.get("admin").id;
  const demoPhones = DEMO_CANDIDATES.map((c) => c.phone);

  const { data: existingCandidates, error: existErr } = await supabase
    .from("candidates")
    .select("phone_e164")
    .in("phone_e164", demoPhones);
  if (existErr) throw existErr;

  const existingPhones = new Set((existingCandidates ?? []).map((c) => c.phone_e164));
  let insertedCount = 0;

  for (const candDef of DEMO_CANDIDATES) {
    if (existingPhones.has(candDef.phone)) {
      continue;
    }

    const owner = profileMap.get(candDef.owner);
    const reqInfo = requestMap.get(candDef.req);
    const source = sourcesByName.get(candDef.source) ?? sourcesByName.get("Other");
    const isManagerTrack = reqInfo.job.decision_track === "manager";

    const events = buildEventChain(candDef, owner.id, adminId, isManagerTrack);
    const createdAt = events[0].occurred_at;
    const stageChangedAt = events[events.length - 1].occurred_at;

    const { data: cand, error: candErr } = await supabase
      .from("candidates")
      .insert({
        request_id: reqInfo.id,
        job_id: reqInfo.job.id,
        owner_id: owner.id,
        full_name: candDef.name,
        phone_e164: candDef.phone,
        phone_raw: `0${candDef.phone.slice(3)}`,
        source_id: source.id,
        stage: candDef.stage,
        stage_changed_at: stageChangedAt,
        created_at: createdAt,
      })
      .select("id")
      .single();

    if (candErr) throw candErr;

    // 1. Append-only candidate_events
    const eventRows = events.map((ev) => ({
      candidate_id: cand.id,
      event_type: ev.event_type,
      from_stage: ev.from_stage,
      to_stage: ev.to_stage,
      actor_id: ev.actor_id,
      occurred_at: ev.occurred_at,
      recorded_at: ev.occurred_at,
      paper_ref: ev.paper_ref,
      note: ev.note,
      created_at: ev.occurred_at,
    }));
    const { error: evErr } = await supabase.from("candidate_events").insert(eventRows);
    if (evErr) throw evErr;

    // 2. Call logs (skip only 'new')
    if (candDef.stage !== "new") {
      const outcome =
        candDef.stage === "not_interested"
          ? "answered_not_interested"
          : candDef.stage === "contacted"
            ? "call_back_later"
            : "answered_interested";

      const nextFollowup = candDef.followupTodayHour
        ? todayAtUtcHour(candDef.followupTodayHour)
        : null;

      const { error: callErr } = await supabase.from("call_logs").insert({
        candidate_id: cand.id,
        recruiter_id: owner.id,
        outcome,
        note:
          candDef.stage === "not_interested"
            ? "الراتب أو مواعيد العمل غير مناسبة حالياً"
            : "تم شرح تفاصيل الوظيفة والمزايا",
        called_at: events[1].occurred_at,
        next_followup_at: nextFollowup,
      });
      if (callErr) throw callErr;
    }

    // 3. Interviews
    const interviewStages = new Set([
      "interview_scheduled",
      "interview_attended",
      "sent_to_manager",
      "accepted",
      "contract_signed",
      "training_attended",
      "working",
      "retained_30d",
      "no_show",
      "rejected",
    ]);

    if (interviewStages.has(candDef.stage)) {
      const scheduledEvent = events.find((e) => e.to_stage === "interview_scheduled");
      const decisionEvent = events.find(
        (e) => e.to_stage === "accepted" || e.to_stage === "rejected",
      );

      let attended = null;
      if (candDef.stage === "no_show") attended = false;
      else if (candDef.stage !== "interview_scheduled" && candDef.stage !== "sent_to_manager") {
        attended = true;
      }

      const decision =
        decisionEvent?.to_stage === "accepted"
          ? "accepted"
          : decisionEvent?.to_stage === "rejected"
            ? "rejected"
            : "pending";

      const { error: ivErr } = await supabase.from("interviews").insert({
        candidate_id: cand.id,
        scheduled_at: scheduledEvent ? addDaysIso(scheduledEvent.occurred_at, 1) : futureDaysIso(1),
        interviewer_type: isManagerTrack ? "dept_manager" : "recruiter",
        manager_name: isManagerTrack ? (candDef.managerName ?? "مدير القسم") : null,
        attended,
        decision,
        decision_at: decisionEvent ? decisionEvent.occurred_at : null,
        decided_recorded_by: decisionEvent ? decisionEvent.actor_id : null,
      });
      if (ivErr) throw ivErr;
    }

    // 4. Employments
    const employmentStages = new Set([
      "contract_signed",
      "training_attended",
      "working",
      "retained_30d",
    ]);

    if (employmentStages.has(candDef.stage)) {
      const contractEv = events.find((e) => e.to_stage === "contract_signed");
      const trainingEv = events.find((e) => e.to_stage === "training_attended");
      const workingEv = events.find((e) => e.to_stage === "working");

      const workStartedAt = workingEv ? workingEv.occurred_at : null;
      const retentionDueAt = workStartedAt ? addDaysIso(workStartedAt, 30) : null;

      const { error: empErr } = await supabase.from("employments").insert({
        candidate_id: cand.id,
        contract_signed_at: contractEv ? contractEv.occurred_at : null,
        training_status: trainingEv ? "attended" : "pending",
        training_at: trainingEv ? trainingEv.occurred_at : null,
        work_started_at: workStartedAt,
        retention_due_at: retentionDueAt,
        retention_status: candDef.stage === "retained_30d" ? "retained" : "pending",
      });
      if (empErr) throw empErr;
    }

    insertedCount += 1;
  }

  return { insertedCount, skippedCount: demoPhones.length - insertedCount };
}

const DEMO_BEHAVIOR_RATINGS = [
  {
    username: "sara",
    monthsAgo: 0,
    score: 92,
    note: "التزام ممتاز بالمواعيد ودقة في متابعة المرشحين",
  },
  {
    username: "omar",
    monthsAgo: 0,
    score: 86,
    note: "تواصل فعال وسرعة في فرز طلبات التحصيل والصيانة",
  },
  {
    username: "nadia",
    monthsAgo: 0,
    score: 89,
    note: "تنظيم جيد لملفات مديري الأقسام وتقارير دقيقة",
  },
  {
    username: "sara",
    monthsAgo: 1,
    score: 88,
    note: "أداء مستقر ومتابعة يومية منتظمة",
  },
  {
    username: "omar",
    monthsAgo: 1,
    score: 82,
    note: "تطور ملحوظ في معدل الحضور للمقابلات",
  },
  {
    username: "nadia",
    monthsAgo: 1,
    score: 85,
    note: "انضباط مهني وتعاون مع فريق الإدارة",
  },
];

async function seedBehaviorRatings(profileMap, adminId) {
  const rows = DEMO_BEHAVIOR_RATINGS.map((r) => ({
    recruiter_id: profileMap.get(r.username).id,
    month: cairoMonthStart(r.monthsAgo),
    score: r.score,
    note: r.note,
    rated_by: adminId,
  }));

  const { error } = await supabase
    .from("behavior_ratings")
    .upsert(rows, { onConflict: "recruiter_id,month" });
  if (error) throw error;
  return rows.length;
}

async function main() {
  const profileMap = await ensureDemoUsers();
  const { jobsByTitle, sourcesByName } = await ensureCatalogMaps();
  const adminId = profileMap.get("admin").id;
  const requestMap = await ensureHiringRequests(adminId, jobsByTitle);
  const { insertedCount, skippedCount } = await seedDemoCandidates(
    profileMap,
    requestMap,
    sourcesByName,
  );
  const ratingsCount = await seedBehaviorRatings(profileMap, adminId);

  console.info(
    `Demo seed complete: users=${profileMap.size}, requests=${requestMap.size}, candidates_inserted=${insertedCount}, candidates_skipped=${skippedCount}, behavior_ratings=${ratingsCount}`,
  );
}

main().catch((err) => {
  console.error("Demo seed failed:", err);
  process.exit(1);
});
