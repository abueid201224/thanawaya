/**
 * Virtual-student pilot: 6 student personas x 30 simulated days, running the REAL app services
 * (study persistence, interleaving, spaced review, readiness, hybrid sync + Supabase transport)
 * against a REAL Postgres that has migrations 001..005 applied, with RLS enforced.
 *
 * Run (Postgres on /tmp:54329):  tsx --experimental-sqlite scripts/sim/virtualStudents.ts
 * Output: /tmp/sim_results.json + a console summary. Test-only; touches no cloud project.
 */
import { getReviewedUnitsForStudent } from '../../src/services/contentGate';
import { mock } from 'node:test';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PgFakeSupabase, psql, type PgTarget } from './pgFakeSupabase';
import { StudyPersistenceService, type StorageBackend } from '../../src/services/studyPersistenceService';
import { initialCurriculumUnits } from '../../src/data/fullCurriculumData';
import { createRng } from '../../src/services/interleavedPractice';
import { SyncController, createDisplayResolver, createLocalStoreAdapter, createMetaStore } from '../../src/services/syncController';
import { createSupabaseSyncRemote } from '../../src/services/supabaseSyncRemote';
import { buildCoverageTopics, computeExamReadiness } from '../../src/services/examReadiness';
import type { MistakeErrorType } from '../../src/shared/mistakeTaxonomy';
import type { PracticeQuestion, StudyAttempt } from '../../src/types';

const T: PgTarget = { host: '/tmp', port: '54329', user: 'postgres', db: 'sim' };
const DAYS = 30;
const START = Date.parse('2026-11-01T00:00:00Z');
const DAY = 86_400_000;
const ROOT = new URL('../../', import.meta.url).pathname;

// ---------------------------------------------------------------- environment
function setupDb() {
  const admin = { ...T, db: 'postgres' };
  psql(admin, 'drop database if exists sim');
  psql(admin, 'create database sim');
  const f = (p: string) => execFileSync('psql', ['-h', T.host, '-p', T.port, '-U', T.user, '-d', T.db, '-q', '-v', 'ON_ERROR_STOP=1', '-f', ROOT + p], { stdio: ['ignore', 'ignore', 'pipe'] });
  f('supabase/tests/harness.sql');
  for (const m of ['001_student_auth', '002_learning_attempts_and_mistakes', '003_sync_taxonomy_and_client_ids', '004_lock_down_security_definer_functions', '005_mistake_notebook_last_write_wins']) f(`supabase/migrations/${m}.sql`);
}

const mem = (): StorageBackend & { bytes(): number; keys(): string[] } => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    bytes: () => [...m.values()].reduce((n, v) => n + v.length, 0),
    keys: () => [...m.keys()]
  } as any;
};

// ---------------------------------------------------------------- personas
interface Persona {
  key: string; name: string; uid: string; pass: string;
  base: number;                 // baseline accuracy
  speedSec: number;             // typical seconds per question
  perDay: number;               // questions per study day
  studies: (day: number) => boolean;
  online: (day: number) => boolean;
  errors: Record<MistakeErrorType, number>;
}
const E = (conceptual: number, rule_selection: number, algebra_calc: number, misread: number) => ({ conceptual, rule_selection, algebra_calc, misread });
const uid = (n: number) => `a0000000-0000-4000-8000-00000000000${n}`;
const personas: Persona[] = [
  { key: 'mona',  name: 'منى (متفوقة منتظمة)',        uid: uid(1), pass: 'منى-كلمة-سر-1', base: 0.9,  speedSec: 50,  perDay: 10, studies: () => true,                  online: () => true,           errors: E(.1, .2, .3, .4) },
  { key: 'karim', name: 'كريم (متوسط)',               uid: uid(2), pass: 'كريم-كلمة-سر-2', base: 0.65, speedSec: 80,  perDay: 8,  studies: (d) => d % 7 < 5,            online: () => true,           errors: E(.3, .3, .25, .15) },
  { key: 'yousef',name: 'يوسف (متعثر)',               uid: uid(3), pass: 'يوسف-كلمة-سر-3', base: 0.4,  speedSec: 130, perDay: 6,  studies: (d) => d % 7 < 4,            online: () => true,           errors: E(.55, .25, .1, .1) },
  { key: 'salma', name: 'سلمى (سريعة ومتسرعة)',       uid: uid(4), pass: 'سلمى-كلمة-سر-4', base: 0.6,  speedSec: 35,  perDay: 10, studies: () => true,                  online: () => true,           errors: E(.1, .1, .2, .6) },
  { key: 'omar',  name: 'عمر (مذاكرة مكثفة متأخرة)',  uid: uid(5), pass: 'عمر-كلمة-سر-5',  base: 0.55, speedSec: 90,  perDay: 20, studies: (d) => d >= 20,              online: () => true,           errors: E(.35, .3, .2, .15) },
  { key: 'huda',  name: 'هدى (متقطعة وبلا إنترنت)',   uid: uid(6), pass: 'هدى-كلمة-سر-6',  base: 0.7,  speedSec: 70,  perDay: 8,  studies: (d) => d % 12 < 3,           online: (d) => d % 5 === 0,   errors: E(.25, .25, .25, .25) }
];

// ---------------------------------------------------------------- devices
const units = getReviewedUnitsForStudent(initialCurriculumUnits);
const candidates = units.flatMap((u) => u.practiceQuestions.map((q) => ({ question: q, unitId: u.id, subjectCode: u.subjectCode, subjectNameAr: u.subjectNameAr })));
const unitOf = new Map(candidates.map((c) => [c.question.id, c]));

interface Device {
  label: string; svc: StudyPersistenceService; storage: ReturnType<typeof mem>; client: PgFakeSupabase;
  ctl: SyncController; online: boolean; syncMs: number[]; syncFails: number; lastStatus: string;
}
function makeDevice(p: Persona, label: string, passphrase = p.pass): Device {
  const storage = mem();
  const svc = new StudyPersistenceService(storage);
  const client = new PgFakeSupabase(T, p.uid);
  const dev: Device = { label, svc, storage, client, online: true, syncMs: [], syncFails: 0, lastStatus: 'idle', ctl: null as any };
  dev.ctl = new SyncController({
    userId: p.uid, passphrase,
    remote: createSupabaseSyncRemote(client as any, p.uid),
    local: createLocalStoreAdapter(svc, createDisplayResolver(units)),
    meta: createMetaStore(storage, p.uid),
    isOnline: () => dev.online
  });
  return dev;
}
async function sync(d: Device) {
  const t0 = performance.now();
  const r = await d.ctl.syncNow();
  d.syncMs.push(Math.round(performance.now() - t0));
  if (r && !r.ok) d.syncFails++;
  d.lastStatus = d.ctl.getState().status;
  return r;
}

// ---------------------------------------------------------------- simulation
const rng = createRng(20261128);
const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
function pickError(dist: Record<MistakeErrorType, number>): MistakeErrorType {
  let r = rng(), acc = 0;
  for (const k of Object.keys(dist) as MistakeErrorType[]) { acc += dist[k]; if (r <= acc) return k; }
  return 'conceptual';
}

interface Stat { sessions: number; asked: number; interleavingImpossible: number; adjSame: number; repeatInSession: number; distinctQuestions: Set<string>; duePerDay: number[]; reviews: number; reviewsCorrect: number }
const stats = new Map<string, Stat>();
const log: string[] = [];
const events: string[] = [];

async function studyDay(p: Persona, dev: Device, day: number, nowMs: number) {
  const st = stats.get(p.key)!;
  const now = () => new Date(mock.timers ? Date.now() : nowMs);
  if (!p.studies(day)) return;
  const session = dev.svc.buildInterleavedSession({ candidates, size: p.perDay, now: now(), seed: day * 131 + p.uid.length });
  st.sessions++;
  if (!session.meta.interleavingPossible) st.interleavingImpossible++;
  st.adjSame += session.meta.adjacentSameSubject;
  const ids = session.items.map((i) => i.question.id);
  st.repeatInSession += ids.length - new Set(ids).size;
  const seen = (dev as any).seenPerQuestion as Map<string, number>;
  for (const item of session.items) {
    const q = item.question as PracticeQuestion;
    const prior = seen.get(q.id) ?? 0;
    const pCorrect = Math.min(0.97, p.base + 0.02 * prior);
    const correct = rng() < pCorrect;
    const keys = q.options.map((o) => o.key);
    const selectedKey = correct ? q.correctKey : pick(keys.filter((k) => k !== q.correctKey));
    const dur = Math.max(5, Math.round(p.speedSec * (0.6 + rng() * 0.8) * (correct ? 1 : 1.25)));
    mock.timers.setTime(Date.now() + dur * 1000);
    const a = dev.svc.recordAttempt({ question: q, unitId: item.unitId, subjectCode: item.subjectCode, mode: 'practice', selectedKey, durationMs: dur * 1000 });
    if (!a.ok) log.push(`recordAttempt failed: ${a.error}`);
    seen.set(q.id, prior + 1);
    st.asked++; st.distinctQuestions.add(q.id);
    if (!correct) {
      const m = dev.svc.captureMistake({ question: q, unitId: item.unitId, subjectCode: item.subjectCode, subjectNameAr: item.subjectNameAr, selectedKey, errorType: pickError(p.errors), studentNote: `ملاحظة ${p.key} يوم ${day} على ${q.id}`, now: new Date() });
      if (!m.ok) log.push(`captureMistake failed: ${m.error}`);
    }
  }
}
function reviewDay(p: Persona, dev: Device) {
  const st = stats.get(p.key)!;
  const due = dev.svc.getDueReviews(new Date());
  st.duePerDay.push(due.length);
  for (const m of due.slice(0, 5)) {
    const ok = rng() < Math.min(0.95, p.base + 0.15 + 0.03 * m.reviewCount);
    mock.timers.setTime(Date.now() + 60_000);
    const r = dev.svc.recordSpacedReviewOutcome(m.id, ok, new Date());
    if (!r.ok) log.push(`review failed: ${r.error}`);
    st.reviews++; if (ok) st.reviewsCorrect++;
  }
}

async function main() {
  setupDb();
  mock.timers.enable({ apis: ['Date'], now: START });
  const results: any = { meta: { days: DAYS, students: personas.length, bankSize: candidates.length, units: units.length }, students: {}, scenarios: {}, db: {}, log };

  // signup: auth.users insert fires the onboarding trigger (profile + 5 subjects)
  for (const p of personas) psql(T, `insert into auth.users(id,email,raw_user_meta_data) values ('${p.uid}','${p.key}@pilot.test','{"full_name":"${p.name}"}')`);
  results.scenarios.signupTrigger = {
    profiles: +psql(T, 'select count(*) from public.student_profiles').trim(),
    subjectsPerStudent: +psql(T, 'select count(*)/count(distinct user_id) from public.student_subjects').trim(),
    admins: +psql(T, "select count(*) from public.student_profiles where role='admin'").trim()
  };

  const devices = new Map<string, Device[]>();
  for (const p of personas) {
    const a = makeDevice(p, 'A'); (a as any).seenPerQuestion = new Map();
    devices.set(p.key, [a]);
    stats.set(p.key, { sessions: 0, asked: 0, interleavingImpossible: 0, adjSame: 0, repeatInSession: 0, distinctQuestions: new Set(), duePerDay: [], reviews: 0, reviewsCorrect: 0 });
    await a.ctl.start(); // first sync while empty
  }

  for (let day = 0; day < DAYS; day++) {
    for (const p of personas) {
      const devs = devices.get(p.key)!;
      // device selection: students with two devices alternate
      const dev = devs.length > 1 && day % 2 === 1 ? devs[1] : devs[0];
      mock.timers.setTime(START + day * DAY + 18 * 3_600_000);
      dev.online = p.online(day);

      if (p.key === 'karim' && day === 10) dev.client.failNext = 1; // dropped connection mid-sync
      if (p.key === 'mona' && day === 15) {
        const b = makeDevice(p, 'B'); (b as any).seenPerQuestion = new Map();
        devs.push(b);
        await b.ctl.start();
        const mm = b.svc.getMistakes();
        results.scenarios.secondDevice = {
          pulledAttempts: b.svc.getAttempts().length, pulledMistakes: mm.length,
          noteDecrypted: mm.filter((m) => m.studentNote?.startsWith('ملاحظة')).length,
          emptySelectedKey: mm.filter((m) => !m.selectedKey).length,
          emptyQuestionText: mm.filter((m) => !m.questionText).length
        };
      }

      await studyDay(p, dev, day, START + day * DAY);
      reviewDay(p, dev);
      const r = await sync(dev);
      if (p.key === 'karim' && day === 10) events.push(`day10 karim outage: ok=${r?.ok} status=${dev.lastStatus} pending=${dev.ctl.getState().pendingAttempts}/${dev.ctl.getState().pendingMistakes}`);
      if (p.key === 'karim' && day === 11) events.push(`day11 karim recovery: ok=${r?.ok} status=${dev.lastStatus} pending=${dev.ctl.getState().pendingAttempts}/${dev.ctl.getState().pendingMistakes}`);

      // conflict test: day 20, Mona edits the SAME mistake on both devices while offline
      if (p.key === 'mona' && day === 20 && devs.length > 1) {
        const [A, B] = devs; A.online = false; B.online = false;
        const target = A.svc.getMistakes().find((m) => !m.resolved);
        if (target) {
          mock.timers.setTime(Date.now() + 1000); A.svc.recordSpacedReviewOutcome(target.id, true, new Date());
          mock.timers.setTime(Date.now() + 5000);
          const tb = B.svc.getMistakes().find((m) => m.questionId === target.questionId);
          if (tb) B.svc.recordSpacedReviewOutcome(tb.id, false, new Date());
          A.online = true; B.online = true; await sync(A); await sync(B); await sync(A);
          const fa = A.svc.getMistakes().find((m) => m.questionId === target.questionId)!;
          const fb = B.svc.getMistakes().find((m) => m.questionId === target.questionId)!;
          results.scenarios.conflict = { converged: fa.reviewCount === fb.reviewCount && fa.reviewIntervalDays === fb.reviewIntervalDays && Date.parse(fa.updatedAt) === Date.parse(fb.updatedAt), a: { rc: fa.reviewCount, iv: fa.reviewIntervalDays }, b: { rc: fb.reviewCount, iv: fb.reviewIntervalDays }, note: 'later write (device B, +5s) should win whole record' };
        }
      }
    }
  }

  // final: bring every device online and sync twice
  for (const p of personas) for (const d of devices.get(p.key)!) { d.online = true; await sync(d); await sync(d); }

  // wrong-passphrase third device for Karim
  {
    const p = personas[1];
    const c = makeDevice(p, 'C', 'عبارة-خاطئة-تماما'); await c.ctl.start();
    const before = psql(T, `select count(*) from public.mistake_notebook where user_id='${p.uid}'`).trim();
    await sync(c);
    const after = psql(T, `select count(*) from public.mistake_notebook where user_id='${p.uid}'`).trim();
    const cm = c.svc.getMistakes();
    results.scenarios.wrongPassphrase = { pulledMistakes: cm.length, notesVisible: cm.filter((m) => m.studentNote).length, cloudRowsBefore: before, cloudRowsAfter: after, status: c.ctl.getState().status };
    c.ctl.stop();
  }

  // ---------------------------------------------------------------- per-student metrics
  const nowEnd = new Date(START + DAYS * DAY);
  for (const p of personas) {
    const devs = devices.get(p.key)!; const d = devs[0]; const st = stats.get(p.key)!;
    const attempts = d.svc.getAttempts(); const mistakes = d.svc.getMistakes();
    const byType: Record<string, number> = {}; mistakes.forEach((m) => (byType[m.errorType] = (byType[m.errorType] ?? 0) + 1));
    const asShipped = attempts.map((a) => { const { durationMs, ...rest } = a as any; return rest as StudyAttempt; });
    const topicsAll = buildCoverageTopics(units, attempts);
    const rShip = computeExamReadiness(asShipped, topicsAll, { now: nowEnd });
    const rDur = computeExamReadiness(attempts, topicsAll, { now: nowEnd });
    const cloudA = +psql(T, `select count(*) from public.study_attempts where user_id='${p.uid}'`).trim();
    const cloudM = +psql(T, `select count(*) from public.mistake_notebook where user_id='${p.uid}'`).trim();
    const acc = attempts.length ? Math.round((attempts.filter((a) => a.isCorrect).length / attempts.length) * 100) : null;
    const metaKey = d.storage.keys().find((k) => k.startsWith('thanaweya_sync_meta_v1')) ?? '';
    results.students[p.key] = {
      name: p.name, attempts: attempts.length, accuracy: acc, mistakes: mistakes.length, byType,
      resolved: mistakes.filter((m) => m.resolved).length, dueAtEnd: d.svc.getDueReviews(nowEnd).length,
      sessions: st.sessions, avgDuePerDay: st.duePerDay.length ? +(st.duePerDay.reduce((a, b) => a + b, 0) / st.duePerDay.length).toFixed(1) : 0,
      reviews: st.reviews, reviewAcc: st.reviews ? Math.round((st.reviewsCorrect / st.reviews) * 100) : null,
      distinctQuestionsSeen: st.distinctQuestions.size, interleavingImpossibleSessions: st.interleavingImpossible, adjacentSameSubjectAvg: st.sessions ? +(st.adjSame / st.sessions).toFixed(1) : 0, repeatedQuestionsInSession: st.repeatInSession,
      readinessAsShipped: { score: rShip.score, level: rShip.level, speed: rShip.speed, retention: rShip.retention, coverage: rShip.coverage },
      readinessWithDuration: { score: rDur.score, level: rDur.level, speed: rDur.speed, retention: rDur.retention, coverage: rDur.coverage },
      priorityGaps: rDur.priorityGaps.map((g) => g.topicName),
      cloud: { attempts: cloudA, mistakes: cloudM, attemptsMatch: cloudA === attempts.length, mistakesMatch: cloudM === mistakes.length },
      sync: { devices: devs.length, calls: devs.reduce((n, x) => n + x.client.calls, 0), failures: devs.reduce((n, x) => n + x.syncFails, 0), avgMs: Math.round(d.syncMs.reduce((a, b) => a + b, 0) / Math.max(1, d.syncMs.length)), maxMs: Math.max(...d.syncMs), metaBytes: metaKey ? (d.storage.getItem(metaKey) ?? '').length : 0, localStorageBytes: d.storage.bytes() },
      pendingAtEnd: d.ctl.getState().pendingAttempts + d.ctl.getState().pendingMistakes
    };
  }

  // convergence between Mona's two devices
  {
    const [A, B] = devices.get('mona')!;
    const sa = new Set(A.svc.getAttempts().map((x) => x.id)), sb = new Set(B.svc.getAttempts().map((x) => x.id));
    const ma = new Map(A.svc.getMistakes().map((m) => [m.questionId, `${m.resolved}|${m.reviewCount}|${m.reviewIntervalDays}|${m.updatedAt}`]));
    const mb = new Map(B.svc.getMistakes().map((m) => [m.questionId, `${m.resolved}|${m.reviewCount}|${m.reviewIntervalDays}|${m.updatedAt}`]));
    const norm = (v?: string) => v === undefined ? v : v.split('|').map((x, i) => i === 3 ? String(Date.parse(x)) : x).join('|');
    const diff = [...ma.keys()].filter((k) => norm(ma.get(k)) !== norm(mb.get(k))).length + [...mb.keys()].filter((k) => !ma.has(k)).length;
    results.scenarios.convergence = { attemptsA: sa.size, attemptsB: sb.size, sameAttemptSet: sa.size === sb.size && [...sa].every((x) => sb.has(x)), mistakeStateDiffs: diff };
  }

  // out-of-order sync: a stale offline edit uploaded AFTER a newer one must not win in the cloud
  {
    const u = personas[0].uid;
    psql(T, `insert into public.mistake_notebook(user_id,question_id,unit_id,subject_code,error_type,review_interval_days,next_review_at,resolved,updated_at) values ('${u}','ooo-probe','u','C','misread',7,now(),true,'2026-12-01T10:00:05Z')`);
    const cli = new PgFakeSupabase(T, u);
    await cli.from('mistake_notebook').upsert([{ user_id: u, question_id: 'ooo-probe', unit_id: 'u', subject_code: 'C', error_type: 'misread', review_interval_days: 3, next_review_at: new Date().toISOString(), resolved: false, updated_at: '2026-12-01T10:00:01Z' }], { onConflict: 'user_id,question_id,question_version' });
    results.scenarios.outOfOrderCloud = { newerKept: psql(T, "select resolved::text||'/'||review_interval_days from public.mistake_notebook where question_id='ooo-probe'").trim() === 'true/7' };
  }
  // security / privacy checks on the cloud
  results.db.plaintextNotesInCloud = +psql(T, "select count(*) from public.mistake_notebook where coalesce(student_note,'') <> '' and student_note not like 'enc:v1:%'").trim();
  results.db.encryptedNotesInCloud = +psql(T, "select count(*) from public.mistake_notebook where student_note like 'enc:v1:%'").trim();
  results.db.totalAttempts = +psql(T, 'select count(*) from public.study_attempts').trim();
  results.db.totalMistakes = +psql(T, 'select count(*) from public.mistake_notebook').trim();
  {
    // student 1's token asking for student 2's rows
    const spy = new PgFakeSupabase(T, personas[0].uid);
    const res: any = await (spy.from('mistake_notebook').select('*').eq('user_id', personas[1].uid).range(0, 99) as any);
    const res2: any = await (spy.from('study_attempts').select('*').eq('user_id', personas[1].uid).range(0, 99) as any);
    results.db.crossStudentRead = { mistakes: res.data.length, attempts: res2.data.length };
    const ins = await spy.from('study_attempts').upsert([{ user_id: personas[1].uid, client_id: 'evil', question_id: 'q', unit_id: 'u', subject_code: 'C', mode: 'practice', selected_key: 'a', is_correct: true }], { onConflict: 'user_id,client_id', ignoreDuplicates: true });
    results.db.crossStudentWriteBlocked = !!ins.error;
  }
  results.scenarios.events = events;

  for (const list of devices.values()) for (const d of list) d.ctl.stop();
  writeFileSync('/tmp/sim_results.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error('SIM CRASH', e); process.exit(1); });
