create schema if not exists next_auth;

grant usage on schema next_auth to postgres;
grant usage on schema next_auth to service_role;

create table if not exists next_auth.users (
  id uuid not null default gen_random_uuid(),
  name text,
  email text unique,
  "emailVerified" timestamptz,
  image text,
  constraint users_pkey primary key (id)
);

grant all on table next_auth.users to postgres;
grant all on table next_auth.users to service_role;

create table if not exists next_auth.accounts (
  id uuid not null default gen_random_uuid(),
  "userId" uuid not null references next_auth.users(id) on delete cascade,
  type text not null,
  provider text not null,
  "providerAccountId" text not null,
  refresh_token text,
  access_token text,
  expires_at bigint,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  oauth_token_secret text,
  oauth_token text,
  constraint accounts_pkey primary key (id),
  constraint accounts_provider_providerAccountId_key unique (provider, "providerAccountId")
);

grant all on table next_auth.accounts to postgres;
grant all on table next_auth.accounts to service_role;

create table if not exists next_auth.sessions (
  id uuid not null default gen_random_uuid(),
  "sessionToken" text not null unique,
  "userId" uuid not null references next_auth.users(id) on delete cascade,
  expires timestamptz not null,
  constraint sessions_pkey primary key (id)
);

grant all on table next_auth.sessions to postgres;
grant all on table next_auth.sessions to service_role;

create table if not exists next_auth.verification_tokens (
  identifier text not null,
  token text not null,
  expires timestamptz not null,
  constraint verification_tokens_pkey primary key (identifier, token)
);

grant all on table next_auth.verification_tokens to postgres;
grant all on table next_auth.verification_tokens to service_role;

create table if not exists public.applications (
  id text primary key,
  "userId" uuid not null references next_auth.users(id) on delete cascade,
  "companyName" text not null,
  title text not null,
  "applicationDate" date not null,
  status text not null,
  "portalLink" text,
  "gmailMessageId" text,
  "gmailThreadId" text,
  "rawSubject" text,
  "rawBody" text,
  "extractedAt" timestamptz
);

grant all on table public.applications to postgres;
grant all on table public.applications to service_role;

create unique index if not exists applications_user_message_unique on public.applications ("userId", "gmailMessageId");