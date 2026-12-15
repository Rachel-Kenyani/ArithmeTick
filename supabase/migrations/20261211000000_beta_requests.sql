-- Requests to join the closed beta, sent from the website's /beta page through the beta-signup function.
-- Holds only the Google account email the person typed. Read them in the Table Editor, add the address to
-- Play Console > Closed testing > Testers, then set status to 'added'. Delete rows once the beta ends.

create table if not exists public.beta_requests (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) between 3 and 254),
  status text not null default 'new' check (status in ('new', 'added', 'declined')),
  created_at timestamptz not null default now()
);

create unique index if not exists beta_requests_email_key on public.beta_requests (lower(email));

-- Row level security with no policies: only the service role (the function, and you in the dashboard) can read or write.
alter table public.beta_requests enable row level security;
