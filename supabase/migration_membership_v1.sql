-- Additive migration. Run once in SQL editor. No legacy rows are deleted.
begin;
create table if not exists public.dublk_memberships (
 user_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null check(plan in ('pro','plus')),
 starts_at timestamptz not null, expires_at timestamptz not null,
 check(expires_at>starts_at),
 downloads_used integer not null default 0 check(downloads_used>=0),
 payment_reference text unique
);
create table if not exists public.dublk_plan_interest (
 user_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null check(plan in ('pro','plus')), updated_at timestamptz not null default now()
);
create table if not exists public.dublk_watch_usage (
 id bigint generated always as identity primary key, month_start date not null,
 ip_hash text not null, user_id uuid references auth.users(id) on delete set null,
 media_key text not null, created_at timestamptz not null default now()
);
create index if not exists dublk_watch_usage_ip on public.dublk_watch_usage(month_start,ip_hash,media_key);
create index if not exists dublk_watch_usage_user on public.dublk_watch_usage(month_start,user_id,media_key);
create table if not exists public.dublk_comments (
 id uuid primary key default gen_random_uuid(), media_key text not null,
 user_id uuid not null references auth.users(id) on delete cascade, author_name text not null,
 body text not null check(char_length(body) between 1 and 1000), parent_id uuid references public.dublk_comments(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index if not exists dublk_comments_media on public.dublk_comments(media_key,created_at);
create table if not exists public.dublk_reactions (
 target text not null, actor text not null, created_at timestamptz not null default now(),
 primary key(target,actor)
);
-- Service role only. No anonymous reads of IP hashes, membership or comment author IDs.
alter table public.dublk_memberships enable row level security;
alter table public.dublk_plan_interest enable row level security;
alter table public.dublk_watch_usage enable row level security;
alter table public.dublk_comments enable row level security;
alter table public.dublk_reactions enable row level security;
revoke all on public.dublk_memberships,public.dublk_plan_interest,public.dublk_watch_usage,public.dublk_comments,public.dublk_reactions from anon,authenticated;
grant select,insert,update,delete on public.dublk_memberships,public.dublk_plan_interest,public.dublk_watch_usage,public.dublk_comments,public.dublk_reactions to service_role;
grant usage,select on sequence public.dublk_watch_usage_id_seq to service_role;

create or replace function public.dublk_watch_decision(p_ip text,p_user uuid,p_media text,p_claim boolean)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare m date := date_trunc('month',timezone('Asia/Colombo',now()))::date;
 n integer; already boolean; sub public.dublk_memberships%rowtype;
begin
 if p_ip is null or length(p_ip)<>64 then raise exception 'Invalid IP identity'; end if;
 -- Account lock first, then network lock. Concurrent starts cannot overspend.
 if p_user is not null then perform pg_advisory_xact_lock(hashtextextended('dublk:user:'||p_user::text,0)); end if;
 perform pg_advisory_xact_lock(hashtextextended('dublk:ip:'||p_ip,0));
 select * into sub from public.dublk_memberships where user_id=p_user and starts_at<=now() and expires_at>now();
 if found then return jsonb_build_object('plan',sub.plan,'allowed',true,'remaining',null,'expiresAt',sub.expires_at,'downloadsUsed',sub.downloads_used,'downloadsRemaining',greatest(0,(case sub.plan when 'pro' then 50 else 120 end)-sub.downloads_used)); end if;
 select count(distinct media_key),coalesce(bool_or(media_key=p_media),false) into n,already from public.dublk_watch_usage where month_start=m and (ip_hash=p_ip or (p_user is not null and user_id=p_user));
 if p_claim and p_media is not null and (already or n<10) then
   -- Record account + IP association for a replay without charging another title.
   if not exists(select 1 from public.dublk_watch_usage where month_start=m and ip_hash=p_ip and user_id is not distinct from p_user and media_key=p_media) then
     insert into public.dublk_watch_usage(month_start,ip_hash,user_id,media_key) values(m,p_ip,p_user,p_media);
   end if;
   if not already then n:=n+1; end if;
   return jsonb_build_object('plan','free','allowed',true,'remaining',greatest(0,10-n),'downloadsUsed',0,'downloadsRemaining',0);
 end if;
 return jsonb_build_object('plan','free','allowed',already or n<10,'remaining',greatest(0,10-n),'downloadsUsed',0,'downloadsRemaining',0);
end $$;
revoke all on function public.dublk_watch_decision(text,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.dublk_watch_decision(text,uuid,text,boolean) to service_role;
commit;
