-- Family Hub · skema Supabase
-- Jalankan seluruh file ini di Supabase → SQL Editor. Aman dijalankan ulang (idempotent),
-- baik untuk project baru maupun untuk memperbarui project yang sudah ada.
--
-- Peran (profile):
--   p1     = kepala keluarga (pembuat keluarga, pemilik)
--   p2     = pasangan (akses penuh)
--   m_xxx  = anggota lain, mis. anak (akses modul terbatas)
-- Kode undangan dibuat oleh server: 6 karakter, unik, berlaku 14 hari, sekali pakai.

-- ── Tabel ─────────────────────────────────────────────────────────────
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
alter table public.family_members add column if not exists email text not null default '';
alter table public.family_members add column if not exists name text not null default '';
create unique index if not exists family_members_profile_key on public.family_members (family_id, profile);

create table if not exists public.family_state (
  family_id uuid not null references public.families(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key (family_id, key)
);
alter table public.family_state add column if not exists updated_at timestamptz not null default now();
alter table public.family_state add column if not exists updated_by uuid references auth.users(id) on delete set null;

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
alter table public.family_invites add column if not exists name text not null default '';
alter table public.family_invites add column if not exists status text not null default 'pending';
alter table public.family_invites add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.family_invites add column if not exists joined_by uuid references auth.users(id) on delete set null;
alter table public.family_invites add column if not exists created_at timestamptz not null default now();
alter table public.family_invites drop constraint if exists family_invites_status_check;
alter table public.family_invites add constraint family_invites_status_check check (status in ('pending', 'joined', 'revoked')) not valid;
alter table public.family_invites add column if not exists email text not null default '';
alter table public.family_invites add column if not exists phone text not null default '';
alter table public.family_invites add column if not exists expires_at timestamptz not null default (now() + interval '14 days');
create index if not exists family_invites_family_idx on public.family_invites (family_id, profile, status);

-- Fungsi lama yang diganti oleh create_family_invite / revoke_family_invite
drop function if exists public.sync_family_invites(uuid, jsonb);

-- ── Fungsi bantu ──────────────────────────────────────────────────────
create or replace function public.is_family_member(p_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.family_members
    where family_id = p_family_id and user_id = auth.uid()
  );
$$;

-- Profil pemanggil di keluarga tsb (p1 / p2 / m_xxx), null jika bukan anggota
create or replace function public.my_family_profile(p_family_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profile from public.family_members
  where family_id = p_family_id and user_id = auth.uid();
$$;

-- 6 karakter tanpa huruf/angka yang mirip (tanpa 0 O 1 I L)
create or replace function public.gen_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := uuid_send(gen_random_uuid());
  result text := '';
begin
  for i in 0..5 loop
    result := result || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return result;
end;
$$;

-- ── Keluarga ──────────────────────────────────────────────────────────
create or replace function public.create_family()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_family_id uuid;
  me auth.users%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if exists (select 1 from public.family_members where user_id = auth.uid()) then
    raise exception 'This account already belongs to a family';
  end if;

  select * into me from auth.users where id = auth.uid();

  insert into public.families (owner_id) values (auth.uid())
  returning id into new_family_id;

  insert into public.family_members (family_id, user_id, profile, email, name)
  values (
    new_family_id, auth.uid(), 'p1', coalesce(me.email, ''),
    coalesce(nullif(me.raw_user_meta_data->>'name', ''), nullif(me.raw_user_meta_data->>'full_name', ''), split_part(coalesce(me.email, ''), '@', 1))
  );

  return new_family_id;
end;
$$;

-- ── Undangan ──────────────────────────────────────────────────────────
-- Dibuat oleh kepala keluarga atau pasangan. Pasangan (p2) hanya bisa diundang kepala keluarga.
-- Undangan lama yang masih menunggu untuk profil yang sama otomatis dibatalkan.
drop function if exists public.create_family_invite(uuid, text, text, text, text);
create or replace function public.create_family_invite(
  p_family_id uuid, p_profile text, p_name text default '', p_email text default '', p_phone text default ''
)
returns table (code text, profile text, name text, email text, phone text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller text := public.my_family_profile(p_family_id);
  new_code text;
begin
  if caller is null or caller not in ('p1', 'p2') then
    raise exception 'Only the head of family or partner can invite';
  end if;
  if p_profile is null or p_profile !~ '^(p2|m_[A-Za-z0-9_-]+)$' then
    raise exception 'Invalid invite profile';
  end if;
  if p_profile = 'p2' and caller <> 'p1' then
    raise exception 'Only the head of family can invite a partner';
  end if;
  if exists (select 1 from public.family_members m where m.family_id = p_family_id and m.profile = p_profile) then
    raise exception 'This profile has already joined';
  end if;

  update public.family_invites i set status = 'revoked'
  where i.family_id = p_family_id and i.profile = p_profile and i.status = 'pending';

  loop
    new_code := public.gen_invite_code();
    begin
      insert into public.family_invites (code, family_id, profile, name, email, phone, status, created_by, expires_at)
      values (
        new_code, p_family_id, p_profile, left(coalesce(trim(p_name), ''), 80),
        lower(left(coalesce(trim(p_email), ''), 200)), left(coalesce(trim(p_phone), ''), 40),
        'pending', auth.uid(), now() + interval '14 days'
      );
      exit;
    exception when unique_violation then
      -- kode bentrok (sangat jarang): coba kode lain
    end;
  end loop;

  return query
    select i.code, i.profile, i.name, i.email, i.phone, i.expires_at
    from public.family_invites i where i.code = new_code;
end;
$$;

drop function if exists public.revoke_family_invite(uuid, text);
create or replace function public.revoke_family_invite(p_family_id uuid, p_profile text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(public.my_family_profile(p_family_id), '') not in ('p1', 'p2') then
    raise exception 'Only the head of family or partner can cancel invites';
  end if;
  update public.family_invites i set status = 'revoked'
  where i.family_id = p_family_id and i.profile = p_profile and i.status = 'pending';
end;
$$;

-- Mengeluarkan anggota (bukan kepala keluarga). Pasangan hanya bisa dikeluarkan kepala keluarga.
drop function if exists public.remove_family_member(uuid, text);
create or replace function public.remove_family_member(p_family_id uuid, p_profile text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller text := public.my_family_profile(p_family_id);
begin
  if caller is null or caller not in ('p1', 'p2') then
    raise exception 'Only the head of family or partner can remove members';
  end if;
  if p_profile = 'p1' then
    raise exception 'The head of family cannot be removed';
  end if;
  if p_profile = 'p2' and caller <> 'p1' then
    raise exception 'Only the head of family can remove the partner';
  end if;
  update public.family_invites i set status = 'revoked'
  where i.family_id = p_family_id and i.profile = p_profile and i.status = 'pending';
  delete from public.family_members m where m.family_id = p_family_id and m.profile = p_profile;
end;
$$;

-- Cek kode sebelum bergabung (perlu login)
drop function if exists public.lookup_family_invite(text);
-- Batasi percobaan kode undangan per akun (mencegah tebak-tebakan kode)
create table if not exists public.invite_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists invite_attempts_user_idx on public.invite_attempts (user_id, at);
alter table public.invite_attempts enable row level security;
revoke all on public.invite_attempts from anon, authenticated;

create or replace function public.note_invite_attempt()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  delete from public.invite_attempts a where a.user_id = auth.uid() and a.at < now() - interval '1 day';
  if (select count(*) from public.invite_attempts a where a.user_id = auth.uid() and a.at > now() - interval '15 minutes') >= 20 then
    raise exception 'Too many invite attempts, try again later';
  end if;
  insert into public.invite_attempts (user_id) values (auth.uid());
end;
$$;

create or replace function public.lookup_family_invite(p_code text)
returns table (code text, family_id uuid, profile text, name text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform public.note_invite_attempt();
  return query
    select i.code, i.family_id, i.profile, i.name
    from public.family_invites as i
    where i.code = upper(left(trim(coalesce(p_code, '')), 12))
      and i.status = 'pending'
      and i.expires_at > now();
end;
$$;

drop function if exists public.join_family(text);
create or replace function public.join_family(p_code text)
returns table (family_id uuid, profile text, code text, name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.family_invites%rowtype;
  me auth.users%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if exists (select 1 from public.family_members m where m.user_id = auth.uid()) then
    raise exception 'This account already belongs to a family';
  end if;
  perform public.note_invite_attempt();

  select * into invitation
  from public.family_invites i
  where i.code = upper(left(trim(coalesce(p_code, '')), 12))
  for update;

  -- Tanpa exception: catatan percobaan tetap tersimpan; aplikasi menampilkan "kode tidak valid"
  if not found or invitation.status <> 'pending' or invitation.expires_at <= now() then
    return;
  end if;
  if exists (select 1 from public.family_members m where m.family_id = invitation.family_id and m.profile = invitation.profile) then
    raise exception 'This profile has already joined';
  end if;

  select * into me from auth.users where id = auth.uid();

  insert into public.family_members (family_id, user_id, profile, email, name)
  values (
    invitation.family_id, auth.uid(), invitation.profile, coalesce(me.email, ''),
    coalesce(nullif(me.raw_user_meta_data->>'name', ''), nullif(me.raw_user_meta_data->>'full_name', ''), nullif(invitation.name, ''), split_part(coalesce(me.email, ''), '@', 1))
  );

  update public.family_invites i
  set status = 'joined', joined_by = auth.uid()
  where i.code = invitation.code;

  return query select invitation.family_id, invitation.profile, invitation.code, invitation.name;
end;
$$;

-- ── Data keluarga (JSON per koleksi) ──────────────────────────────────
create or replace function public.save_family_state(p_family_id uuid, p_state jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller text := public.my_family_profile(p_family_id);
  parent boolean;
  old_settings jsonb;
  old_members jsonb;
  own jsonb;
begin
  if auth.uid() is null or caller is null then
    raise exception 'Not a member of this family';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'Family state must be a JSON object';
  end if;
  -- Batas wajar: lampiran disimpan di Storage, bukan di sini
  if octet_length(p_state::text) > 20 * 1024 * 1024 then
    raise exception 'Family state is too large';
  end if;
  if (select count(*) from jsonb_object_keys(p_state)) > 300 then
    raise exception 'Too many keys in family state';
  end if;
  if exists (select 1 from jsonb_object_keys(p_state) as k where k !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$') then
    raise exception 'Invalid key in family state';
  end if;

  parent := caller in ('p1', 'p2');
  if not parent then
    -- Anggota terbatas (mis. anak) tidak bisa mengubah pengaturan maupun hak akses,
    -- hanya nama & foto di entri miliknya sendiri. Perubahan lain diabaikan diam-diam.
    select s.value into old_settings from public.family_state s where s.family_id = p_family_id and s.key = 'settings';
    select s.value into old_members from public.family_state s where s.family_id = p_family_id and s.key = 'members';
    if old_settings is not null then
      p_state := jsonb_set(p_state, '{settings}', old_settings);
    end if;
    if jsonb_typeof(p_state -> 'members') = 'array' then
      select e into own from jsonb_array_elements(p_state -> 'members') as e where e ->> 'id' = caller limit 1;
    end if;
    if old_members is not null and jsonb_typeof(old_members) = 'array' then
      p_state := jsonb_set(p_state, '{members}', coalesce((
        select jsonb_agg(
          case when e ->> 'id' = caller and own is not null
            then e || jsonb_strip_nulls(jsonb_build_object('name', left(own ->> 'name', 80), 'photo', own -> 'photo'))
            else e end
          order by i)
        from jsonb_array_elements(old_members) with ordinality as t(e, i)
      ), '[]'::jsonb));
    elsif p_state ? 'members' then
      p_state := p_state - 'members';
    end if;
  end if;

  insert into public.family_state as current_state (family_id, key, value, updated_at, updated_by)
  select p_family_id, entry.key, entry.value, now(), auth.uid()
  from jsonb_each(p_state) as entry
  on conflict (family_id, key) do update
  set value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by
  where current_state.value is distinct from excluded.value;

  -- Menghapus seluruh koleksi hanya boleh oleh kepala keluarga / pasangan
  if parent then
    delete from public.family_state as current_state
    where current_state.family_id = p_family_id
      and not (p_state ? current_state.key);
  end if;
end;
$$;

-- ── Keamanan (RLS) ────────────────────────────────────────────────────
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

drop policy if exists "Parents can read family invites" on public.family_invites;
create policy "Parents can read family invites"
on public.family_invites for select to authenticated
using (coalesce(public.my_family_profile(family_id), '') in ('p1', 'p2'));

-- Semua perubahan lewat fungsi di atas; tabel hanya bisa dibaca langsung
revoke insert, update, delete on public.families, public.family_members, public.family_state, public.family_invites from anon, authenticated;
grant select on public.families, public.family_members, public.family_state, public.family_invites to authenticated;

grant execute on function public.is_family_member(uuid) to authenticated;
grant execute on function public.my_family_profile(uuid) to authenticated;
grant execute on function public.create_family() to authenticated;
grant execute on function public.create_family_invite(uuid, text, text, text, text) to authenticated;
grant execute on function public.revoke_family_invite(uuid, text) to authenticated;
grant execute on function public.remove_family_member(uuid, text) to authenticated;
grant execute on function public.lookup_family_invite(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;
grant execute on function public.save_family_state(uuid, jsonb) to authenticated;
revoke all on function public.gen_invite_code() from public, anon, authenticated;
revoke all on function public.note_invite_attempt() from public, anon, authenticated;
revoke all on function public.is_family_member(uuid) from public, anon;
revoke all on function public.my_family_profile(uuid) from public, anon;
revoke all on function public.create_family() from public, anon;
revoke all on function public.create_family_invite(uuid, text, text, text, text) from public, anon;
revoke all on function public.revoke_family_invite(uuid, text) from public, anon;
revoke all on function public.remove_family_member(uuid, text) from public, anon;
revoke all on function public.lookup_family_invite(text) from public, anon;
revoke all on function public.join_family(text) from public, anon;
revoke all on function public.save_family_state(uuid, jsonb) from public, anon;

-- ── Profil pribadi (satu baris per akun) ─────────────────────────────
-- Diisi sendiri oleh pemilik akun. Anggota satu keluarga boleh melihat, hanya pemilik yang boleh mengubah.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  -- identitas
  full_name text not null default '',
  nickname text not null default '',
  gender text not null default '' check (gender in ('', 'L', 'P')),
  birth_place text not null default '',
  birth_date date,
  -- kontak
  phone text not null default '',
  phone_alt text not null default '',
  city text not null default '',
  address text not null default '',
  instagram text not null default '',
  -- pekerjaan & pendidikan
  occupation text not null default '',
  company text not null default '',
  education text not null default '',
  -- kesehatan
  blood_type text not null default '' check (blood_type in ('', 'A', 'B', 'AB', 'O')),
  rhesus text not null default '' check (rhesus in ('', '+', '-')),
  allergies text not null default '',
  medical_notes text not null default '',
  -- kontak darurat
  emergency_name text not null default '',
  emergency_relation text not null default '',
  emergency_phone text not null default '',
  -- tentang & preferensi
  bio text not null default '',
  hobbies text not null default '',
  favorite_food text not null default '',
  love_language text not null default '',
  clothing_size text not null default '',
  shoe_size text not null default '',
  avatar text not null default '', -- foto kecil (data URL JPEG 256 px)
  updated_at timestamptz not null default now(),
  constraint profiles_avatar_size check (length(avatar) <= 400000)
);

-- Project lama: pastikan semua kolom profil ada (create table di atas tidak mengubah tabel yang sudah ada)
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists nickname text not null default '';
alter table public.profiles add column if not exists gender text not null default '' check (gender in ('', 'L', 'P'));
alter table public.profiles add column if not exists birth_place text not null default '';
alter table public.profiles add column if not exists birth_date date;
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists phone_alt text not null default '';
alter table public.profiles add column if not exists city text not null default '';
alter table public.profiles add column if not exists address text not null default '';
alter table public.profiles add column if not exists instagram text not null default '';
alter table public.profiles add column if not exists occupation text not null default '';
alter table public.profiles add column if not exists company text not null default '';
alter table public.profiles add column if not exists education text not null default '';
alter table public.profiles add column if not exists blood_type text not null default '' check (blood_type in ('', 'A', 'B', 'AB', 'O'));
alter table public.profiles add column if not exists rhesus text not null default '' check (rhesus in ('', '+', '-'));
alter table public.profiles add column if not exists allergies text not null default '';
alter table public.profiles add column if not exists medical_notes text not null default '';
alter table public.profiles add column if not exists emergency_name text not null default '';
alter table public.profiles add column if not exists emergency_relation text not null default '';
alter table public.profiles add column if not exists emergency_phone text not null default '';
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add column if not exists hobbies text not null default '';
alter table public.profiles add column if not exists favorite_food text not null default '';
alter table public.profiles add column if not exists love_language text not null default '';
alter table public.profiles add column if not exists clothing_size text not null default '';
alter table public.profiles add column if not exists shoe_size text not null default '';
alter table public.profiles add column if not exists avatar text not null default '';
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles drop constraint if exists profiles_avatar_size;
alter table public.profiles add constraint profiles_avatar_size check (length(avatar) <= 400000) not valid;
alter table public.profiles drop constraint if exists profiles_avatar_image;
alter table public.profiles add constraint profiles_avatar_image check (avatar = '' or avatar like 'data:image/%') not valid;
alter table public.profiles drop constraint if exists profiles_text_size;
alter table public.profiles add constraint profiles_text_size check (greatest(
  length(full_name), length(nickname), length(birth_place), length(phone), length(phone_alt), length(city),
  length(instagram), length(occupation), length(company), length(education), length(emergency_name),
  length(emergency_relation), length(emergency_phone), length(favorite_food), length(love_language),
  length(clothing_size), length(shoe_size)) <= 200
  and greatest(length(address), length(allergies), length(medical_notes), length(bio), length(hobbies)) <= 4000) not valid;


-- Apakah akun p_user satu keluarga dengan pemanggil
create or replace function public.shares_family(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.family_members a
    join public.family_members b on b.family_id = a.family_id
    where a.user_id = auth.uid() and b.user_id = p_user
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "Read own or family profiles" on public.profiles;
create policy "Read own or family profiles"
on public.profiles for select to authenticated
using (user_id = auth.uid() or public.shares_family(user_id));

drop policy if exists "Insert own profile" on public.profiles;
create policy "Insert own profile"
on public.profiles for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile"
on public.profiles for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

grant select, insert, update on public.profiles to authenticated;
revoke all on public.profiles from anon;
grant execute on function public.shares_family(uuid) to authenticated;
revoke all on function public.shares_family(uuid) from public, anon;

-- ── Lampiran (Storage) ────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('family-files', 'family-files', false, 15728640)
on conflict (id) do update set public = false, file_size_limit = 15728640;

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

-- ── Realtime: data, anggota, dan undangan tersinkron langsung ─────────
do $$
declare
  t text;
begin
  foreach t in array array['family_state', 'family_members', 'family_invites', 'profiles'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
