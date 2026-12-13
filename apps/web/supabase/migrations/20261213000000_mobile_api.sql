-- Noor: mobile API foundation (clients, installations, attestation challenges,
-- rate limiting).
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).
-- Every table has Row Level Security enabled with NO policies for anon or
-- authenticated, so only the server's secret key (service_role) can read or
-- write them (INVARIANT 5).


-- ---------------------------------------------------------------------------
-- Registered mobile clients (iOS, Android).
-- ---------------------------------------------------------------------------

create table public.app_clients (
  id text primary key,
  platform text not null check (platform in ('ios', 'android')),
  bundle_id text not null,
  -- 10-character Apple Team ID (set by the maintainer after registering
  -- com.learnquranwithai.noor in the Apple Developer portal). Required to
  -- verify App Attest rpIdHash = sha256(apple_team_id || '.' || bundle_id).
  apple_team_id text check (apple_team_id is null or apple_team_id ~ '^[A-Z0-9]{10}$'),
  -- SHA-256 hex digests of trusted Android signing certificates.
  android_cert_sha256 text[] not null default '{}',
  rate_tier text not null default 'standard' check (rate_tier in ('standard', 'strict', 'relaxed')),
  enabled boolean not null default true,
  min_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.app_clients enable row level security;
revoke all on public.app_clients from public, anon, authenticated;
grant all on public.app_clients to service_role;


-- ---------------------------------------------------------------------------
-- Attested app installations.
-- ---------------------------------------------------------------------------

create table public.app_installations (
  id uuid primary key default gen_random_uuid(),
  client_id text not null references public.app_clients (id) on delete restrict,
  platform text not null check (platform in ('ios', 'android')),
  -- App Attest base64 keyId on iOS, or installation/debug identifier.
  key_id text not null check (length(key_id) > 0 and length(key_id) <= 256),
  -- PEM-encoded EC public key extracted from the verified attestation cert.
  public_key_pem text,
  -- Monotonic assertion counter (App Attest requires counter > stored value).
  sign_count bigint not null default 0 check (sign_count >= 0),
  environment text not null default 'production'
    check (environment in ('development', 'production', 'debug')),
  app_version text check (app_version is null or length(app_version) <= 32),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (client_id, key_id)
);

create index app_installations_client_revoked_idx
  on public.app_installations (client_id, revoked_at);

alter table public.app_installations enable row level security;
revoke all on public.app_installations from public, anon, authenticated;
grant all on public.app_installations to service_role;


-- ---------------------------------------------------------------------------
-- Single-use attestation and assertion challenges (5 minute TTL).
-- ---------------------------------------------------------------------------

create table public.attest_challenges (
  nonce text primary key check (length(nonce) between 16 and 128),
  client_id text not null references public.app_clients (id) on delete cascade,
  purpose text not null check (purpose in ('register', 'refresh')),
  installation_id uuid references public.app_installations (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);

create index attest_challenges_expires_at_idx on public.attest_challenges (expires_at);

alter table public.attest_challenges enable row level security;
revoke all on public.attest_challenges from public, anon, authenticated;
grant all on public.attest_challenges to service_role;


-- ---------------------------------------------------------------------------
-- Fixed-window rate limit counters (per IP, per installation, per user).
-- ---------------------------------------------------------------------------

create table public.rate_limit_hits (
  bucket_key text not null check (length(bucket_key) > 0 and length(bucket_key) <= 256),
  window_start timestamptz not null,
  hits integer not null default 1 check (hits >= 0),
  expires_at timestamptz not null,
  primary key (bucket_key, window_start)
);

create index rate_limit_hits_expires_at_idx on public.rate_limit_hits (expires_at);

alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from public, anon, authenticated;
grant all on public.rate_limit_hits to service_role;


-- ---------------------------------------------------------------------------
-- RPC: atomic fixed-window rate limit counter.
-- Same signature can later be backed by Redis without changing callers.
-- ---------------------------------------------------------------------------

create function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz,
  retry_after integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_reset_at timestamptz;
  v_hits integer;
begin
  if p_key is null or length(p_key) = 0 then
    raise exception 'rate limit key required';
  end if;
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'limit and window_seconds must be positive';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from v_now) / p_window_seconds) * p_window_seconds
  );
  v_reset_at := v_window_start + make_interval(secs => p_window_seconds);

  insert into public.rate_limit_hits (bucket_key, window_start, hits, expires_at)
  values (p_key, v_window_start, 1, v_reset_at)
  on conflict (bucket_key, window_start)
  do update set hits = public.rate_limit_hits.hits + 1
  returning public.rate_limit_hits.hits into v_hits;

  return query select
    v_hits <= p_limit,
    greatest(0, p_limit - v_hits),
    v_reset_at,
    case
      when v_hits <= p_limit then 0
      else greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer)
    end;
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;


-- ---------------------------------------------------------------------------
-- Seed rows for iOS and Android clients.
-- Android stays disabled until Play Integrity is configured.
-- ---------------------------------------------------------------------------

insert into public.app_clients (id, platform, bundle_id, apple_team_id, rate_tier, enabled)
values
  ('noor-ios', 'ios', 'com.learnquranwithai.noor', null, 'standard', true),
  ('noor-android', 'android', 'com.learnquranwithai.noor', null, 'standard', false)
on conflict (id) do nothing;
