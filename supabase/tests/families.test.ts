/**
 * Runs the real migrations in an in-memory Postgres, then acts as two parents and a stranger to prove that nobody can
 * reach another family. Nothing touches the live project. Run with: deno test -A --config supabase/tests/deno.json supabase/tests
 */
import { PGlite } from "pglite";

const AMINA = "00000000-0000-0000-0000-00000000000a";
const BRIAN = "00000000-0000-0000-0000-00000000000b";
const MIGRATIONS = new URL("../migrations/", import.meta.url);

/** The parts of Supabase the migrations lean on: its roles, default grants, users table and auth.uid(). */
const SUPABASE = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  insert into auth.users values ('${AMINA}'), ('${BRIAN}');
`;

async function database(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE);
  const files = [...Deno.readDirSync(MIGRATIONS)].map((f) => f.name).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) await db.exec(Deno.readTextFileSync(new URL(file, MIGRATIONS)));
  return db;
}

type Role = "anon" | "authenticated" | "service_role";

async function as(db: PGlite, role: Role, uid: string, sql: string): Promise<{ rows: unknown[]; changed: number }> {
  return await db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}; set local request.uid = '${uid}';`);
    const result = await tx.query(sql);
    return { rows: result.rows, changed: result.affectedRows ?? 0 };
  });
}

function equal(actual: unknown, expected: unknown, what: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

async function refused(run: Promise<unknown>, reason: RegExp, what: string) {
  const error = await run.then(() => null, (e: Error) => e);
  if (!error || !reason.test(error.message)) throw new Error(`${what}: expected a refusal, got ${error?.message ?? "success"}`);
}

const report = (uid: string, child: string) =>
  `insert into child_reports (user_id, child_id, child_name, grade, levels_done, level_count, total_levels, stars)
   values ('${uid}', '${child}', 'Jabali', 1, 9, 9, 9, 20)`;

/** Each family table, with a row for one parent and a change to try on it. */
const FAMILY_TABLES = [
  { table: "child_progress", insert: (uid: string) => `insert into child_progress (user_id, child_id, profile) values ('${uid}', 'c1', '{"id":"c1"}')`, change: `child_id = 'hacked'` },
  { table: "child_reports", insert: (uid: string) => report(uid, "c1"), change: `child_name = 'hacked'` },
  { table: "report_settings", insert: (uid: string) => `insert into report_settings (user_id) values ('${uid}')`, change: `opted_in_at = now()` },
  { table: "problem_reports", insert: (uid: string) => `insert into problem_reports (user_id, kind, message) values ('${uid}', 'idea', 'Hi')`, change: `message = 'hacked'` },
];

for (const { table, insert, change } of FAMILY_TABLES) {
  Deno.test(`${table}: a parent reaches only their own rows`, async () => {
    const db = await database();
    await as(db, "authenticated", AMINA, insert(AMINA));
    equal((await as(db, "authenticated", AMINA, `select * from ${table}`)).rows.length, 1, "Amina sees her own");
    equal((await as(db, "authenticated", BRIAN, `select * from ${table}`)).rows.length, 0, "Brian sees nothing");
    equal((await as(db, "anon", "", `select * from ${table}`)).rows.length, 0, "a stranger sees nothing");
    equal((await as(db, "authenticated", BRIAN, `update ${table} set ${change}`)).changed, 0, "Brian changes nothing");
    equal((await as(db, "authenticated", BRIAN, `delete from ${table}`)).changed, 0, "Brian deletes nothing");
    await refused(as(db, "authenticated", BRIAN, insert(AMINA)), /row-level security/, "Brian saving as Amina");
    await refused(as(db, "anon", "", insert(BRIAN)), /row-level security/, "a stranger saving as Brian");
    await db.close();
  });
}

Deno.test("a parent can't hand their own child to another account", async () => {
  const db = await database();
  await as(db, "authenticated", AMINA, FAMILY_TABLES[0].insert(AMINA));
  await refused(as(db, "authenticated", AMINA, `update child_progress set user_id = '${BRIAN}'`), /row-level security/, "moving a child");
  await db.close();
});

Deno.test("server-only tables are closed to parents and strangers", async () => {
  const db = await database();
  await as(db, "service_role", "", `insert into beta_requests (email) values ('a@b.co')`);
  await as(db, "service_role", "", `select grade_email_allowed('${AMINA}')`);
  for (const table of ["beta_requests", "beta_signup_attempts", "grade_email_log"]) {
    equal((await as(db, "authenticated", AMINA, `select * from ${table}`)).rows.length, 0, `${table} for a parent`);
    equal((await as(db, "anon", "", `select * from ${table}`)).rows.length, 0, `${table} for a stranger`);
  }
  await refused(as(db, "authenticated", AMINA, `select grade_email_allowed('${AMINA}')`), /permission denied/, "calling the limit");
  await db.close();
});

Deno.test("end-of-grade emails stop at 5 a day for one account, even if its reports are deleted and added again", async () => {
  const db = await database();
  const ask = async (uid: string) =>
    ((await as(db, "service_role", "", `select grade_email_allowed('${uid}') as ok`)).rows[0] as { ok: boolean }).ok;
  const answers: boolean[] = [];
  for (let i = 0; i < 6; i++) {
    await as(db, "authenticated", AMINA, report(AMINA, "c1"));
    answers.push(await ask(AMINA));
    await as(db, "authenticated", AMINA, "delete from child_reports");
  }
  equal(answers, [true, true, true, true, true, false], "Amina's emails");
  equal(await ask(BRIAN), true, "Brian is not affected");
  await as(db, "service_role", "", "update grade_email_log set created_at = now() - interval '25 hours'");
  equal(await ask(AMINA), true, "the next day");
  await db.close();
});

Deno.test("an account keeps at most 8 report summaries, and can still update them", async () => {
  const db = await database();
  for (let i = 0; i < 8; i++) await as(db, "authenticated", AMINA, report(AMINA, `c${i}`));
  await refused(as(db, "authenticated", AMINA, report(AMINA, "c9")), /too many children/, "a ninth child");
  await as(db, "authenticated", AMINA, `${report(AMINA, "c1")} on conflict (user_id, child_id) do update set stars = 30`);
  equal((await as(db, "authenticated", AMINA, "select stars from child_reports where child_id = 'c1'")).rows, [{ stars: 30 }], "updating");
  await db.close();
});
