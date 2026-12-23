-- Run AFTER migration_membership_v1.sql. No legacy data is deleted.
begin;
create table if not exists public.dublk_download_assets (
 media_key text primary key, r2_key text not null, filename text not null,
 enabled boolean not null default false, created_at timestamptz not null default now(),
 check (r2_key = '_DubLK_Pilot/Hop_2011_fmp4_v1/movie.mp4' or r2_key ~ '^Movies/[A-Za-z0-9][A-Za-z0-9._+ -]{2,239}/movie\.mp4$'),
 check (filename ~ '^[A-Za-z0-9][A-Za-z0-9._ -]{0,175}\.mp4$')
);
create table if not exists public.dublk_download_claims (
 user_id uuid not null references auth.users(id) on delete cascade,
 membership_start timestamptz not null, media_key text not null,
 created_at timestamptz not null default now(),
 primary key(user_id,membership_start,media_key)
);
alter table public.dublk_download_assets enable row level security;
alter table public.dublk_download_claims enable row level security;
revoke all on public.dublk_download_assets,public.dublk_download_claims from public,anon,authenticated;
grant select,insert,update,delete on public.dublk_download_assets,public.dublk_download_claims to service_role;

create or replace function public.dublk_claim_download(p_user uuid,p_media text,p_key text,p_filename text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare sub public.dublk_memberships%rowtype; max_downloads integer; prior boolean;
begin
 if p_user is null or p_media is null then return jsonb_build_object('allowed',false,'reason','member');end if;
 perform 1 from public.dublk_download_assets where media_key=p_media and enabled and r2_key=p_key and filename=p_filename for share;
 if not found then return jsonb_build_object('allowed',false,'reason','asset');end if;
 select * into sub from public.dublk_memberships where user_id=p_user and starts_at<=now() and expires_at>now() for update;
 if not found then return jsonb_build_object('allowed',false,'reason','member');end if;
 max_downloads:=case sub.plan when 'pro' then 50 when 'plus' then 120 else 0 end;
 select exists(select 1 from public.dublk_download_claims where user_id=p_user and membership_start=sub.starts_at and media_key=p_media) into prior;
 if not prior then
  if sub.downloads_used>=max_downloads then return jsonb_build_object('allowed',false,'reason','limit');end if;
  insert into public.dublk_download_claims(user_id,membership_start,media_key) values(p_user,sub.starts_at,p_media);
  update public.dublk_memberships set downloads_used=downloads_used+1 where user_id=p_user;
  sub.downloads_used:=sub.downloads_used+1;
 end if;
 return jsonb_build_object('allowed',true,'remaining',greatest(0,max_downloads-sub.downloads_used));
end $$;
revoke all on function public.dublk_claim_download(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.dublk_claim_download(uuid,text,text,text) to service_role;
-- Seed only the existing Hop pilot mapping. Leave it disabled for paid access until reviewed.
insert into public.dublk_download_assets(media_key,r2_key,filename,enabled)
select id::text,'_DubLK_Pilot/Hop_2011_fmp4_v1/movie.mp4','Hop.2011.1080p-DubLK.mp4',false from public.movies where slug='hop-2011'
on conflict(media_key) do nothing;
commit;
