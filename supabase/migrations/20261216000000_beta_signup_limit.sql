-- Rate limit for the website's /beta form: at most 3 requests every 10 minutes from one connection.
-- The beta-signup function calls beta_signup_allowed() with a keyed hash of the IP address, never the address itself.
-- Rows older than 10 minutes are deleted each time the form is used.

create table if not exists public.beta_signup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);

create index if not exists beta_signup_attempts_ip_hash on public.beta_signup_attempts (ip_hash, created_at);

-- Row level security with no policies: only the service role (the function) can read or write.
alter table public.beta_signup_attempts enable row level security;

-- Records the attempt and returns true, or returns false when this connection has used up its requests.
create or replace function public.beta_signup_allowed(p_ip_hash text) returns boolean
language plpgsql set search_path = '' as $$
begin
  -- One at a time per connection, so requests sent together can't all slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
  delete from public.beta_signup_attempts where created_at < now() - interval '10 minutes';
  if (select count(*) from public.beta_signup_attempts where ip_hash = p_ip_hash) >= 3 then
    return false;
  end if;
  insert into public.beta_signup_attempts (ip_hash) values (p_ip_hash);
  return true;
end $$;

revoke all on function public.beta_signup_allowed(text) from public, anon, authenticated;
grant execute on function public.beta_signup_allowed(text) to service_role;
