-- ============================================================
-- Scout Coordinator – Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- ── Profiles ────────────────────────────────────────────────
-- Extends auth.users with a public-facing username
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  username    text not null unique,
  created_at  timestamptz default now()
);

-- Auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, username)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Projects ────────────────────────────────────────────────
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  leader_id   uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz default now()
);

-- ── Project Members ─────────────────────────────────────────
create table if not exists public.project_members (
  project_id  uuid not null references public.projects(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null check (role in ('leader', 'member')) default 'member',
  joined_at   timestamptz default now(),
  primary key (project_id, user_id)
);

-- ── Groups ──────────────────────────────────────────────────
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  name        text not null,
  leader_id   uuid not null references public.profiles(id) on delete set null,
  created_at  timestamptz default now()
);

-- ── Group Members ────────────────────────────────────────────
create table if not exists public.group_members (
  group_id    uuid not null references public.groups(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);

-- ── Tasks ────────────────────────────────────────────────────
create table if not exists public.tasks (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid not null references public.projects(id) on delete cascade,
  title              text not null,
  order_index        integer not null default 0,
  assigned_group_id  uuid references public.groups(id) on delete set null,
  assigned_user_id   uuid references public.profiles(id) on delete set null,
  status             text not null check (status in ('incomplete', 'complete')) default 'incomplete',
  status_date        timestamptz,
  created_at         timestamptz default now()
);

-- ── Invitations ──────────────────────────────────────────────
create table if not exists public.invitations (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  invited_by  uuid not null references public.profiles(id) on delete cascade,
  invitee_id  uuid not null references public.profiles(id) on delete cascade,
  status      text not null check (status in ('pending', 'accepted', 'declined')) default 'pending',
  created_at  timestamptz default now(),
  unique (project_id, invitee_id)
);

-- ── Group Locations ──────────────────────────────────────────
-- One row per (project, group_leader). Upserted by the leader's device.
create table if not exists public.group_locations (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  lat         double precision not null,
  lng         double precision not null,
  updated_at  timestamptz default now(),
  unique (project_id, user_id)
);

-- ══════════════════════════════════════════════════════════════
-- Row-Level Security
-- ══════════════════════════════════════════════════════════════

alter table public.profiles        enable row level security;
alter table public.projects        enable row level security;
alter table public.project_members enable row level security;
alter table public.groups          enable row level security;
alter table public.group_members   enable row level security;
alter table public.tasks           enable row level security;
alter table public.invitations     enable row level security;
alter table public.group_locations enable row level security;

-- ── Helper: membership check (security definer avoids RLS recursion) ─────────
-- All policies that need to verify "is the current user a member of this project"
-- call this function instead of querying project_members directly, which would
-- trigger the project_members SELECT policy and cause infinite recursion.
create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id
      and user_id    = auth.uid()
  );
$$;

-- ── profiles ─────────────────────────────────────────────────
-- Anyone authenticated can read profiles (needed for username search / invite)
create policy "profiles: authenticated read"
  on public.profiles for select
  to authenticated using (true);

create policy "profiles: own write"
  on public.profiles for update
  to authenticated using (auth.uid() = id);

-- ── projects ─────────────────────────────────────────────────
create policy "projects: member read"
  on public.projects for select
  to authenticated using (leader_id = auth.uid() or public.is_project_member(id));

create policy "projects: leader insert"
  on public.projects for insert
  to authenticated with check (leader_id = auth.uid());

create policy "projects: leader update"
  on public.projects for update
  to authenticated using (leader_id = auth.uid());

create policy "projects: leader delete"
  on public.projects for delete
  to authenticated using (leader_id = auth.uid());

-- ── project_members ──────────────────────────────────────────
-- Use a direct column check (user_id = auth.uid()) so there is no recursion.
-- Each user can see their own rows; project leaders can see all rows for
-- their projects (checked via projects table, not project_members).
create policy "project_members: member read"
  on public.project_members for select
  to authenticated using (
    user_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
  );

create policy "project_members: leader insert"
  on public.project_members for insert
  to authenticated with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
    or user_id = auth.uid()   -- self-join on invite acceptance
  );

create policy "project_members: leader delete"
  on public.project_members for delete
  to authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
    or user_id = auth.uid()   -- leave project
  );

-- ── groups ───────────────────────────────────────────────────
create policy "groups: project member read"
  on public.groups for select
  to authenticated using (public.is_project_member(project_id));

create policy "groups: project leader write"
  on public.groups for all
  to authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
  );

-- ── group_members ─────────────────────────────────────────────
create policy "group_members: project member read"
  on public.group_members for select
  to authenticated using (
    exists (
      select 1 from public.groups g
      where g.id = group_id and public.is_project_member(g.project_id)
    )
  );

create policy "group_members: project leader write"
  on public.group_members for all
  to authenticated using (
    exists (
      select 1 from public.groups g
      join public.projects p on p.id = g.project_id
      where g.id = group_id and p.leader_id = auth.uid()
    )
  );

-- ── tasks ─────────────────────────────────────────────────────
create policy "tasks: project member read"
  on public.tasks for select
  to authenticated using (public.is_project_member(project_id));

create policy "tasks: project leader write"
  on public.tasks for all
  to authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
  );

-- Members can check off tasks assigned to them or their group
create policy "tasks: member complete own"
  on public.tasks for update
  to authenticated using (
    public.is_project_member(project_id)
    and (
      assigned_user_id = auth.uid()
      or exists (
        select 1 from public.group_members gm
        where gm.group_id = assigned_group_id and gm.user_id = auth.uid()
      )
    )
  );

-- ── invitations ───────────────────────────────────────────────
create policy "invitations: invitee read"
  on public.invitations for select
  to authenticated using (
    invitee_id = auth.uid()
    or invited_by = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.leader_id = auth.uid()
    )
  );

create policy "invitations: leader insert"
  on public.invitations for insert
  to authenticated with check (invited_by = auth.uid());

create policy "invitations: invitee update"
  on public.invitations for update
  to authenticated using (invitee_id = auth.uid());

-- ── group_locations ───────────────────────────────────────────
create policy "group_locations: project member read"
  on public.group_locations for select
  to authenticated using (public.is_project_member(project_id));

create policy "group_locations: own upsert"
  on public.group_locations for all
  to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ══════════════════════════════════════════════════════════════
-- Helper indexes
-- ══════════════════════════════════════════════════════════════
create index if not exists idx_project_members_user    on public.project_members(user_id);
create index if not exists idx_project_members_project on public.project_members(project_id);
create index if not exists idx_tasks_project           on public.tasks(project_id, order_index);
create index if not exists idx_groups_project          on public.groups(project_id);
create index if not exists idx_invitations_invitee     on public.invitations(invitee_id, status);
create index if not exists idx_group_locations_project on public.group_locations(project_id);
