-- Run this once in the Supabase SQL Editor for a fresh Family Hub project.

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  profile text not null check (profile ~ '^(p1|p2|m_[A-Za-z0-9_-]+)$'),
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table if not exists public.family_state (
  family_id uuid not null references public.families(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key (family_id, key)
);

create table if not exists public.family_invites (
  code text primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  profile text not null check (profile ~ '^(p1|p2|m_[A-Za-z0-9_-]+)$'),
  name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'joined', 'revoked')),
  created_by uuid references auth.users(id) on delete set null,
  joined_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.is_family_member(p_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.family_members
    where family_id = p_family_id and user_id = auth.uid()
  );
$$;

create or replace function public.create_family()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_family_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.family_members where user_id = auth.uid()) then
    raise exception 'This account already belongs to a family';
  end if;

  insert into public.families (owner_id)
  values (auth.uid())
  returning id into new_family_id;

  insert into public.family_members (family_id, user_id, profile)
  values (new_family_id, auth.uid(), 'p1');

  return new_family_id;
end;
$$;

create or replace function public.lookup_family_invite(p_code text)
returns table (code text, family_id uuid, profile text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select i.code, i.family_id, i.profile, i.name
  from public.family_invites as i
  where auth.uid() is not null
    and i.code = upper(trim(p_code))
    and i.status = 'pending';
$$;

create or replace function public.join_family(p_code text)
returns table (family_id uuid, profile text, code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.family_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.family_members where user_id = auth.uid()) then
    raise exception 'This account already belongs to a family';
  end if;

  select * into invitation
  from public.family_invites
  where family_invites.code = upper(trim(p_code))
    and family_invites.status = 'pending'
  for update;

  if not found then
    raise exception 'Invite not found or already used';
  end if;

  insert into public.family_members (family_id, user_id, profile)
  values (invitation.family_id, auth.uid(), invitation.profile);

  update public.family_invites
  set status = 'joined', joined_by = auth.uid()
  where family_invites.code = invitation.code;

  return query select invitation.family_id, invitation.profile, invitation.code;
end;
$$;

create or replace function public.save_family_state(p_family_id uuid, p_state jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_family_member(p_family_id) then
    raise exception 'Not a member of this family';
  end if;
  if jsonb_typeof(p_state) <> 'object' then
    raise exception 'Family state must be a JSON object';
  end if;

  insert into public.family_state as current_state (family_id, key, value, updated_at, updated_by)
  select p_family_id, entry.key, entry.value, now(), auth.uid()
  from jsonb_each(p_state) as entry
  on conflict (family_id, key) do update
  set value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by
  where current_state.value is distinct from excluded.value;

  delete from public.family_state as current_state
  where current_state.family_id = p_family_id
    and not exists (
      select 1 from jsonb_each(p_state) as entry
      where entry.key = current_state.key
    );
end;
$$;

create or replace function public.sync_family_invites(p_family_id uuid, p_invites jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_family_member(p_family_id) then
    raise exception 'Not a member of this family';
  end if;
  if jsonb_typeof(p_invites) <> 'array' then
    raise exception 'Invites must be a JSON array';
  end if;

  update public.family_invites as existing
  set status = 'revoked'
  where existing.family_id = p_family_id
    and existing.status = 'pending'
    and not exists (
      select 1
      from jsonb_to_recordset(p_invites) as wanted(code text)
      where wanted.code = existing.code
    );

  insert into public.family_invites as current_invite (code, family_id, profile, name, status, created_by)
  select wanted.code, p_family_id, wanted.profile, coalesce(wanted.name, ''), 'pending', auth.uid()
  from jsonb_to_recordset(p_invites) as wanted(code text, profile text, name text)
  where wanted.code is not null and wanted.profile is not null
  on conflict (code) do update
  set profile = excluded.profile, name = excluded.name, status = 'pending'
  where current_invite.family_id = p_family_id
    and current_invite.status = 'pending';
end;
$$;

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_state enable row level security;
alter table public.family_invites enable row level security;

drop policy if exists "Family members can read their family" on public.families;
create policy "Family members can read their family"
on public.families for select to authenticated
using (public.is_family_member(id));

drop policy if exists "Members can read family membership" on public.family_members;
create policy "Members can read family membership"
on public.family_members for select to authenticated
using (user_id = auth.uid() or public.is_family_member(family_id));

drop policy if exists "Members can read family state" on public.family_state;
create policy "Members can read family state"
on public.family_state for select to authenticated
using (public.is_family_member(family_id));

grant select on public.families, public.family_members, public.family_state to authenticated;
grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.create_family() to authenticated;
grant execute on function public.lookup_family_invite(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;
grant execute on function public.save_family_state(uuid, jsonb) to authenticated;
grant execute on function public.sync_family_invites(uuid, jsonb) to authenticated;
revoke all on function public.is_family_member(uuid) from public, anon;
revoke all on function public.create_family() from public, anon;
revoke all on function public.lookup_family_invite(text) from public, anon;
revoke all on function public.join_family(text) from public, anon;
revoke all on function public.save_family_state(uuid, jsonb) from public, anon;
revoke all on function public.sync_family_invites(uuid, jsonb) from public, anon;

insert into storage.buckets (id, name, public, file_size_limit)
values ('family-files', 'family-files', false, 15728640)
on conflict (id) do update
set public = false, file_size_limit = 15728640;

drop policy if exists "Family members can access family files" on storage.objects;
create policy "Family members can access family files"
on storage.objects for all to authenticated
using (
  case
    when bucket_id = 'family-files'
      and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_family_member((storage.foldername(name))[1]::uuid)
    else false
  end
)
with check (
  case
    when bucket_id = 'family-files'
      and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_family_member((storage.foldername(name))[1]::uuid)
    else false
  end
);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'family_state'
  ) then
    alter publication supabase_realtime add table public.family_state;
  end if;
end;
$$;
