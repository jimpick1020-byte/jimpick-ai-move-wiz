import { beforeAll, afterAll, test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { intakeVisitVisible } from "./intake-visit-visible";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const id = "33333333-3333-4333-8333-333333333333";
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
    CREATE TABLE intake_requests(id uuid PRIMARY KEY,company_id uuid,estimate_id text,source_estimate_id text,customer_name text,customer_phone text,submission jsonb,draft jsonb,status text,deleted_at timestamptz,estimate_completed_at timestamptz,cancelled_at timestamptz,visit_status text,visit_completed_at timestamptz,token_hash text,last_sent_at timestamptz);
    CREATE TABLE estimate_purges(user_id uuid,estimate_id text);
    CREATE TABLE estimate_terms(total int,payment_status text);
    CREATE TABLE deposit_records(amount int,status text);
    CREATE TABLE estimate_drafts(payload jsonb,deleted_at timestamptz,revision int);`);
  await db.exec(readFileSync("drizzle/migrations/0072_owner_restore_deleted_intake_requests.sql", "utf8"));
  await db.exec(`ALTER TABLE intake_requests ADD COLUMN visit_date text, ADD COLUMN visit_time text, ADD COLUMN confirmed_at timestamptz, ADD COLUMN first_submitted_at timestamptz, ADD COLUMN visit_sms_opened_at timestamptz, ADD COLUMN visit_sms_confirmed_at timestamptz, ADD COLUMN visit_customer_confirmed_at timestamptz;
    CREATE FUNCTION has_confirmed_calendar_deposit(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT coalesce(current_setting('test.deposit',true)='yes',false)$$;`);
  await db.exec(readFileSync("drizzle/migrations/0073_restore_customer_visit_calendar.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0074_filter_recoverable_customer_visits.sql", "utf8"));
});
afterAll(async () => { await db.close(); });
async function fixture(run: () => Promise<void>) {
  await db.exec("BEGIN");
  try {
    await db.query("SELECT set_config('test.uid',$1,true)", [owner]);
    await db.query(`INSERT INTO intake_requests(id,company_id,estimate_id,customer_name,customer_phone,submission,draft,status,deleted_at,cancelled_at,visit_status,token_hash,last_sent_at) VALUES($1,$2,'quote','고객 요청 시험','010-0000-0000','{"moveDate":"2026-12-20","fromAddress":"저장 주소","rooms":{"거실":{"item":2}}}','{"memo":"입력 보존"}','cancelled',now(),now(),'none','revoked-token',now());`, [id, owner]);
    await db.exec(`INSERT INTO estimate_terms VALUES(2488000,'partial'); INSERT INTO deposit_records VALUES(230000,'confirmed'),(1000000,'confirmed'),(1258000,'pending_review'); INSERT INTO estimate_drafts VALUES('{"total":2488000}',now(),77);`);
    await run();
  } finally { await db.exec("ROLLBACK"); }
}
async function restore() {
  return (await db.query<{ result: { ok: boolean; already?: boolean; reason?: string } }>("SELECT restore_owner_deleted_intake_request($1) result", [id])).rows[0]!.result;
}
async function list(offset = 0) {
  return (await db.query<{ result: { rows: { id: string }[] } }>("SELECT list_owner_deleted_intake_requests($1) result", [offset])).rows[0]!.result.rows;
}
test("deleted customer request is listed and restored without changing input or revoked link", () => fixture(async () => {
  const before = (await db.query("SELECT * FROM intake_requests")).rows[0]!;
  expect(await list()).toHaveLength(1);
  expect(await restore()).toEqual({ ok: true });
  expect(await list()).toHaveLength(0);
  expect((await db.query("SELECT * FROM intake_requests")).rows[0]).toEqual({ ...before, deleted_at: null });
}));
test("restoring never changes total, actual or pending receipts, or deleted drafts", () => fixture(async () => {
  const before = await Promise.all(["estimate_terms", "deposit_records", "estimate_drafts"].map(t => db.query(`SELECT * FROM ${t}`)));
  await restore();
  const after = await Promise.all(["estimate_terms", "deposit_records", "estimate_drafts"].map(t => db.query(`SELECT * FROM ${t}`)));
  expect(after.map(r => r.rows)).toEqual(before.map(r => r.rows));
}));
test("repeated restore has no duplicates", () => fixture(async () => {
  await restore(); expect(await restore()).toEqual({ ok: true, already: true });
  expect((await db.query("SELECT * FROM intake_requests")).rows).toHaveLength(1);
}));
test("other company and signed-out callers cannot list or restore", () => fixture(async () => {
  for (const uid of [other, ""]) {
    await db.query("SELECT set_config('test.uid',$1,true)", [uid]);
    expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
  }
}));
test("automatic payment retirement and completed requests cannot be reopened", () => fixture(async () => {
  await db.exec("UPDATE intake_requests SET status='confirmed'");
  expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
  await db.exec("UPDATE intake_requests SET status='cancelled',estimate_completed_at=now()");
  expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
}));
test("purged linked estimates exclude request recovery", () => fixture(async () => {
  await db.query("INSERT INTO estimate_purges VALUES($1,'quote')", [owner]);
  expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
}));
test("list paginates deterministically with one extra row", () => fixture(async () => {
  await db.query(`INSERT INTO intake_requests(id,company_id,estimate_id,status,deleted_at) SELECT md5(n::text)::uuid,$1,'page-'||n,'cancelled',now() FROM generate_series(1,55) n`, [owner]);
  expect(await list()).toHaveLength(51); expect(await list(50)).toHaveLength(6);
}));

async function restoreVisit(date: string | null = "2026-12-21", time = "오후 4~5시") {
  return (await db.query<{ result: { ok: boolean; already?: boolean } }>("SELECT restore_owner_intake_visit($1,$2::date,$3) result", [id, date, time])).rows[0]!.result;
}
test("explicit visit restoration appears on chosen date, keeps customer inputs and cancellation history", () => fixture(async () => {
  const before = (await db.query("SELECT submission,draft,cancelled_at,token_hash FROM intake_requests")).rows;
  expect(await restoreVisit()).toEqual({ ok: true });
  expect((await db.query("SELECT submission,draft,cancelled_at,token_hash FROM intake_requests")).rows).toEqual(before);
  expect((await db.query("SELECT id FROM intake_requests WHERE deleted_at IS NULL AND status<>'cancelled' AND visit_status='scheduled' AND visit_completed_at IS NULL AND visit_date='2026-12-21'")).rows).toHaveLength(1);
  expect((await db.query("SELECT status,visit_time FROM intake_requests")).rows[0]).toEqual({ status: "submitted", visit_time: "오후 4~5시" });
  expect(await list()).toHaveLength(0);
  expect(await restoreVisit()).toEqual({ ok: true, already: true });
  expect((await restoreVisit("2026-12-22")).ok).toBe(false);
}));
test("visit restoration does not change quote, payment receipts or deleted draft", () => fixture(async () => {
  const before = await Promise.all(["estimate_terms", "deposit_records", "estimate_drafts"].map(t => db.query(`SELECT * FROM ${t}`)));
  await restoreVisit();
  const after = await Promise.all(["estimate_terms", "deposit_records", "estimate_drafts"].map(t => db.query(`SELECT * FROM ${t}`)));
  expect(after.map(r => r.rows)).toEqual(before.map(r => r.rows));
}));
test("visit restoration requires date and time and blocks completed visits and confirmed deposits", () => fixture(async () => {
  expect((await restoreVisit(null)).ok).toBe(false); expect((await restoreVisit("2026-12-21", "")).ok).toBe(false);
  await db.exec("UPDATE intake_requests SET visit_completed_at=now()");
  expect(await list()).toHaveLength(0);
  expect((await restoreVisit()).ok).toBe(false);
  await db.exec("UPDATE intake_requests SET visit_completed_at=NULL; SELECT set_config('test.deposit','yes',true)");
  expect(await list()).toHaveLength(0);
  expect((await restoreVisit()).ok).toBe(false);
}));
test("visit recovery blocks other owners and permanent deletion", () => fixture(async () => {
  await db.query("SELECT set_config('test.uid',$1,true)", [other]);
  expect((await restoreVisit()).ok).toBe(false);
  await db.query("SELECT set_config('test.uid',$1,true)", [owner]);
  await db.query("INSERT INTO estimate_purges VALUES($1,'quote')", [owner]);
  expect((await restoreVisit()).ok).toBe(false);
}));
test("home and calendar show restored visits but never deleted, cancelled or completed visits", () => {
  const row = { status: "submitted", visit_status: "scheduled", visit_date: "2026-12-21", deleted_at: null, visit_completed_at: null, cancelled_at: "2026-12-10" };
  expect(intakeVisitVisible(row)).toBe(true);
  expect(intakeVisitVisible({ ...row, status: "cancelled" })).toBe(false);
  expect(intakeVisitVisible({ ...row, deleted_at: "2026-12-10" })).toBe(false);
  expect(intakeVisitVisible({ ...row, visit_completed_at: "2026-12-10" })).toBe(false);
  expect(intakeVisitVisible({ ...row, visit_date: null })).toBe(false);
});