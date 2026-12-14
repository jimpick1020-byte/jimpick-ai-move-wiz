import { beforeAll, afterAll, test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
    CREATE TABLE estimate_terms(id serial, user_id uuid,estimate_id text,sheet_version int DEFAULT 1,customer_name text,move_date text,sheet_no text,deleted_at timestamptz,deleted_by uuid,deletion_source text,deletion_reason text,archive_restored_at timestamptz,updated_at timestamptz,archived_at timestamptz,total int,deposit_paid int,balance_paid int,payment_status text,contract_status text,access_token text);
    CREATE TABLE estimate_drafts(id serial,user_id uuid,estimate_id text,payload jsonb,deleted_at timestamptz,deleted_by uuid,deletion_source text,deletion_reason text,archive_restored_at timestamptz,updated_at timestamptz,archived_at timestamptz,revision int);
    CREATE TABLE estimate_purges(user_id uuid,estimate_id text);
    CREATE TABLE deposit_records(user_id uuid,estimate_id text,amount int,status text);
    CREATE TABLE terms_acceptances(user_id uuid,estimate_id text,reservation_status text);
    CREATE TABLE move_reminders(company_id uuid,estimate_id text,status text);
    CREATE TABLE estimate_staff_shares(company_id uuid,estimate_id text,revoked_at timestamptz);
    CREATE TABLE intake_requests(company_id uuid,estimate_id text,status text);`);
  await db.exec(readFileSync("drizzle/migrations/0070_owner_restore_deleted_estimates.sql", "utf8"));
  await db.exec(`ALTER TABLE estimate_terms ADD COLUMN archive_reason text;
    ALTER TABLE estimate_drafts ADD COLUMN archive_reason text;
    CREATE TABLE reminder_job_runs(job text,picked int,sent int,failed int,missed int,checked int,note text);`);
  const cleanup = readFileSync("drizzle/migrations/0013_unpaid_estimate_hard_delete.sql", "utf8");
  await db.exec(cleanup.slice(cleanup.indexOf("CREATE OR REPLACE FUNCTION")));
  await db.exec(readFileSync("drizzle/migrations/0071_preserve_owner_restored_estimates.sql", "utf8"));
});
afterAll(async () => { await db.close(); });
async function fixture(run: () => Promise<void>) {
  await db.exec("BEGIN");
  try {
    await db.query("SELECT set_config('test.uid',$1,true)", [owner]);
    await db.query(`INSERT INTO estimate_terms(user_id,estimate_id,customer_name,move_date,sheet_no,deleted_at,deletion_source,total,deposit_paid,balance_paid,payment_status,contract_status,access_token)
      VALUES($1,'quote','복원 시험','2026-12-20','Q-1',now(),'calendar',2488000,230000,1000000,'partial','active','existing-token');
      `, [owner]);
    await db.query(`INSERT INTO estimate_drafts(user_id,estimate_id,payload,deleted_at,deletion_source,revision) VALUES($1,'quote','{"id":"quote","total":2488000,"rooms":[{"id":"room"}]}',now(),'calendar',77)`, [owner]);
    await db.query("INSERT INTO deposit_records VALUES($1,'quote',230000,'confirmed'),($1,'quote',1000000,'confirmed'),($1,'quote',1258000,'pending_review')", [owner]);
    await run();
  } finally { await db.exec("ROLLBACK"); }
}
async function restore(id = "quote") {
  return (await db.query<{ result: { ok: boolean; already?: boolean; reason?: string } }>("SELECT restore_owner_deleted_estimate($1) result", [id])).rows[0]!.result;
}
async function list(offset = 0) {
  return (await db.query<{ result: { rows: { estimate_id: string; customer_name: string }[] } }>("SELECT list_owner_deleted_estimates($1) result", [offset])).rows[0]!.result.rows;
}
test("one deleted estimate across revisions has one list row; restoring removes it", () => fixture(async () => {
  await db.exec("INSERT INTO estimate_terms SELECT id+100,user_id,estimate_id,2,customer_name,move_date,sheet_no,deleted_at,deleted_by,deletion_source,deletion_reason,archive_restored_at,updated_at,archived_at,total,deposit_paid,balance_paid,payment_status,contract_status,access_token FROM estimate_terms");
  expect(await list()).toHaveLength(1); expect(await restore()).toEqual({ ok: true }); expect(await list()).toHaveLength(0);
  expect((await db.query("SELECT * FROM estimate_terms WHERE deleted_at IS NOT NULL")).rows).toHaveLength(0);
}));
test("restore preserves actual 230000+1000000 receipts, 1258000 pending balance, totals, rooms and revision", () => fixture(async () => {
  const receipts = (await db.query("SELECT * FROM deposit_records")).rows;
  const payload = (await db.query("SELECT payload,revision FROM estimate_drafts")).rows;
  await restore();
  expect((await db.query("SELECT * FROM deposit_records")).rows).toEqual(receipts);
  expect((await db.query("SELECT payload,revision FROM estimate_drafts")).rows).toEqual(payload);
  expect((await db.query("SELECT total,deposit_paid,balance_paid,payment_status,contract_status,access_token FROM estimate_terms")).rows[0]).toMatchObject({ total: 2488000, deposit_paid: 230000, balance_paid: 1000000, payment_status: "partial", contract_status: "active", access_token: "existing-token" });
}));
test("repeated restore is idempotent without duplicate rows", () => fixture(async () => {
  await restore(); expect(await restore()).toEqual({ ok: true, already: true });
  expect((await db.query("SELECT * FROM estimate_terms")).rows).toHaveLength(1);
  expect((await db.query<{ archive_restored_at: Date | null }>("SELECT archive_restored_at FROM estimate_drafts")).rows[0]!["archive_restored_at"]).not.toBeNull();
}));
test("other company including same estimate ID stays hidden and unchanged", () => fixture(async () => {
  await db.query("SELECT set_config('test.uid',$1,true)", [other]);
  expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
  expect((await db.query<{ deleted_at: Date | null }>("SELECT deleted_at FROM estimate_terms")).rows[0]!["deleted_at"]).not.toBeNull();
}));
test("permanent deletion markers and retired request drafts cannot be restored", () => fixture(async () => {
  await db.query("INSERT INTO estimate_purges VALUES($1,'quote')", [owner]);
  expect(await list()).toHaveLength(0); expect(await restore()).toMatchObject({ ok: false, reason: "purged" });
  await db.exec("DELETE FROM estimate_purges; DELETE FROM estimate_terms; UPDATE estimate_drafts SET deletion_reason='unconverted_intake_draft'");
  expect(await list()).toHaveLength(0); expect((await restore()).ok).toBe(false);
}));
test("archived completed and cancelled statuses remain; no messages or links restart", () => fixture(async () => {
  await db.exec("UPDATE estimate_terms SET archived_at=now(),payment_status='completed',contract_status='cancelled'");
  await db.query("INSERT INTO terms_acceptances VALUES($1,'quote','canceled');", [owner]);
  await db.query("INSERT INTO move_reminders VALUES($1,'quote','canceled')", [owner]);
  await db.query("INSERT INTO estimate_staff_shares VALUES($1,'quote',now())", [owner]);
  await db.query("INSERT INTO intake_requests VALUES($1,'quote','cancelled')", [owner]);
  await restore();
  const row = (await db.query<{ archived_at: Date | null; payment_status: string; contract_status: string }>("SELECT archived_at,payment_status,contract_status FROM estimate_terms")).rows[0]!;
  expect(row["archived_at"]).not.toBeNull(); expect(row).toMatchObject({ payment_status: "completed", contract_status: "cancelled" });
  expect((await db.query("SELECT reservation_status FROM terms_acceptances")).rows[0]).toEqual({ reservation_status: "canceled" });
  expect((await db.query("SELECT status FROM move_reminders")).rows[0]).toEqual({ status: "canceled" });
  expect((await db.query<{ revoked_at: Date | null }>("SELECT revoked_at FROM estimate_staff_shares")).rows[0]!["revoked_at"]).not.toBeNull();
  expect((await db.query("SELECT status FROM intake_requests")).rows[0]).toEqual({ status: "cancelled" });
}));
test("signed-out caller cannot list or restore", () => fixture(async () => {
  await db.exec("SELECT set_config('test.uid','',true)"); expect(await list()).toHaveLength(0); expect(await restore()).toMatchObject({ ok: false, reason: "no_auth" });
}));
test("explicitly restored old unpaid draft survives the existing automatic cleanup", () => fixture(async () => {
  await db.exec("UPDATE estimate_terms SET move_date='2000-01-01',payment_status='unpaid',deposit_paid=0,balance_paid=0; UPDATE estimate_drafts SET payload=payload||'{\"moveDate\":\"2000-01-01\"}'::jsonb");
  await restore(); await db.exec("SELECT auto_archive_past_estimate_notices()");
  expect((await db.query("SELECT * FROM estimate_drafts WHERE deleted_at IS NULL")).rows).toHaveLength(1);
  expect((await db.query("SELECT * FROM estimate_terms WHERE deleted_at IS NULL")).rows).toHaveLength(1);
}));
test("deleted draft without a published sheet can be restored and remains identifiable after reopening", () => fixture(async () => {
  await db.exec("DELETE FROM estimate_terms");
  expect((await list())[0]).toMatchObject({ estimate_id: "quote" });
  expect(await restore()).toEqual({ ok: true });
  expect((await db.query("SELECT estimate_id FROM estimate_drafts WHERE deleted_at IS NULL AND archive_restored_at IS NOT NULL")).rows).toEqual([{ estimate_id: "quote" }]);
}));