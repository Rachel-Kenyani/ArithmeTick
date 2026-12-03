-- Emails each new problem report to the developer's inbox (the notify-report function), with the grown-up's account
-- email as the reply-to. The function checks the same report key the weekly schedule uses, read here from the vault.

create or replace function public.problem_reports_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://flcjskfuxgyxoijwpuif.supabase.co/functions/v1/notify-report',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-report-key', (select decrypted_secret from vault.decrypted_secrets where name = 'report_key')
    ),
    body := jsonb_build_object('id', new.id),
    timeout_milliseconds := 10000
  );
  return new;
exception when others then
  -- A failed email must never stop the report being saved.
  return new;
end $$;

revoke all on function public.problem_reports_notify() from public, anon, authenticated;

drop trigger if exists problem_reports_notify on public.problem_reports;
create trigger problem_reports_notify after insert on public.problem_reports
  for each row execute function public.problem_reports_notify();
