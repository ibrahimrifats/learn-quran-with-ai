-- Noor: periodic cleanup of expired mobile attestation challenges and rate-limit
-- counter windows via pg_cron (every 10 minutes).
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).

create or replace function public.cleanup_expired_mobile_state()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.attest_challenges where expires_at < now();
  delete from public.rate_limit_hits where expires_at < now();
end;
$$;

revoke execute on function public.cleanup_expired_mobile_state() from public, anon, authenticated;
grant execute on function public.cleanup_expired_mobile_state() to service_role;

-- Enable pg_cron if available and schedule an idempotent 10-minute cleanup job.
create extension if not exists pg_cron with schema extensions;

do $$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'mobile-cleanup-expired';

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;

  perform cron.schedule(
    'mobile-cleanup-expired',
    '*/10 * * * *',
    'select public.cleanup_expired_mobile_state();'
  );
end;
$$;
