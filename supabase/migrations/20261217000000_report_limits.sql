-- Limits on email reports, so one account can't fill the table or use up the email allowance everyone shares.

-- 1. Report summaries: the same limit as saved progress (the app allows 4 children; 8 leaves room for replaced ones).
create or replace function public.child_reports_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- One at a time per account, so requests sent together can't all slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 1));
  -- An upsert runs this trigger even when it ends up updating, so the child being saved is not counted.
  if (select count(*) from public.child_reports where user_id = new.user_id and child_id <> new.child_id) >= 8 then
    raise exception 'too many children for one account' using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists child_reports_limit on public.child_reports;
create trigger child_reports_limit before insert on public.child_reports
  for each row execute function public.child_reports_limit();

-- 2. End-of-grade emails: at most 5 a day per account. Kept apart from child_reports, whose rows a grown-up can delete
-- and add again. Rows older than a day are deleted the next time that account is checked.
create table if not exists public.grade_email_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists grade_email_log_user on public.grade_email_log (user_id, created_at);

-- Row level security with no policies: only the service role (the send-report function) can read or write.
alter table public.grade_email_log enable row level security;

-- Records the email and returns true, or returns false when the account has used up today's.
create or replace function public.grade_email_allowed(p_user_id uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 2));
  delete from public.grade_email_log where user_id = p_user_id and created_at < now() - interval '1 day';
  if (select count(*) from public.grade_email_log where user_id = p_user_id) >= 5 then
    return false;
  end if;
  insert into public.grade_email_log (user_id) values (p_user_id);
  return true;
end $$;

revoke all on function public.grade_email_allowed(uuid) from public, anon, authenticated;
grant execute on function public.grade_email_allowed(uuid) to service_role;
