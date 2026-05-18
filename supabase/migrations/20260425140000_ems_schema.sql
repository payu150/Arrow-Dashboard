create extension if not exists "pgcrypto";

do $$
begin
  create type public.app_role as enum ('Admin', 'Employee');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.record_status as enum ('Active', 'Inactive');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.task_type as enum ('Measurable', 'Non-Measurable');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.attendance_status as enum ('Present', 'Absent', 'Half Day', 'On Leave', 'Not Marked');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.half_day_type as enum ('First Half', 'Second Half');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.assignment_duration as enum ('Day', 'Week', 'Month', 'Custom');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.assignment_status as enum ('Active', 'Completed');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.eod_status as enum ('Submitted', 'Missing');
exception when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  employee_code text unique not null,
  email text unique not null,
  name text not null,
  role public.app_role not null default 'Employee',
  status public.record_status not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  status public.record_status not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  type public.task_type not null default 'Non-Measurable',
  complexity text check (complexity is null or complexity in ('Low', 'Medium', 'High')),
  weightage integer not null default 0 check (weightage >= 0 and weightage <= 100),
  target_count integer check (target_count is null or target_count >= 0),
  target_time_count numeric(10, 2) check (target_time_count is null or target_time_count >= 0),
  status public.record_status not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, name)
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  status public.attendance_status not null,
  half_day_type public.half_day_type,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, date),
  check (
    (status = 'Half Day' and half_day_type is not null)
    or (status <> 'Half Day' and half_day_type is null)
  )
);

create table if not exists public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  duration public.assignment_duration not null default 'Day',
  start_date date not null,
  end_date date not null,
  status public.assignment_status not null default 'Active',
  task_type public.task_type,
  task_complexity text check (task_complexity is null or task_complexity in ('Low', 'Medium', 'High')),
  task_weightage integer check (task_weightage is null or (task_weightage >= 0 and task_weightage <= 100)),
  target_count integer check (target_count is null or target_count >= 0),
  target_time_count numeric(10, 2) check (target_time_count is null or target_time_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, task_id, start_date),
  check (end_date >= start_date)
);

create table if not exists public.eod_entries (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  assignment_id uuid references public.task_assignments(id) on delete set null,
  time_spent numeric(5, 2) not null check (time_spent > 0 and time_spent <= 24),
  count integer check (count is null or count >= 0),
  time_count numeric(10, 2) check (time_count is null or time_count >= 0),
  comment text not null default '',
  productivity integer check (productivity is null or (productivity >= 0 and productivity <= 120)),
  status public.eod_status not null default 'Submitted',
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, date, task_id)
);

create index if not exists profiles_user_id_idx on public.profiles(user_id);
create index if not exists profiles_employee_code_idx on public.profiles(lower(employee_code));
create index if not exists attendance_date_idx on public.attendance(date);
create index if not exists task_assignments_employee_date_idx on public.task_assignments(employee_id, start_date, end_date);
create index if not exists eod_entries_employee_date_idx on public.eod_entries(employee_id, date);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists set_attendance_updated_at on public.attendance;
create trigger set_attendance_updated_at
before update on public.attendance
for each row execute function public.set_updated_at();

drop trigger if exists set_task_assignments_updated_at on public.task_assignments;
create trigger set_task_assignments_updated_at
before update on public.task_assignments
for each row execute function public.set_updated_at();

drop trigger if exists set_eod_entries_updated_at on public.eod_entries;
create trigger set_eod_entries_updated_at
before update on public.eod_entries
for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, employee_code, name, role, status)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(new.raw_user_meta_data ->> 'employee_code', ''), upper(split_part(new.email, '@', 1))),
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    'Employee',
    'Active'
  )
  on conflict (user_id) do update
    set email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = auth.uid()
      and role = 'Admin'
      and status = 'Active'
  );
$$;

create or replace function public.email_for_employee_code(employee_code_input text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email
  from public.profiles
  where lower(employee_code) = lower(employee_code_input)
    and status = 'Active'
  limit 1;
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.attendance enable row level security;
alter table public.task_assignments enable row level security;
alter table public.eod_entries enable row level security;

create policy "profiles_select_admin_or_self"
on public.profiles for select
to authenticated
using (public.is_admin() or user_id = auth.uid());

create policy "profiles_insert_admin_or_self_employee"
on public.profiles for insert
to authenticated
with check (public.is_admin() or (user_id = auth.uid() and role = 'Employee'));

create policy "profiles_update_admin_or_self_employee"
on public.profiles for update
to authenticated
using (public.is_admin() or user_id = auth.uid())
with check (public.is_admin() or (user_id = auth.uid() and role = 'Employee'));

create policy "profiles_delete_admin"
on public.profiles for delete
to authenticated
using (public.is_admin());

create policy "projects_select_authenticated"
on public.projects for select
to authenticated
using (public.is_admin() or status = 'Active');

create policy "projects_write_admin"
on public.projects for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "tasks_select_authenticated"
on public.tasks for select
to authenticated
using (public.is_admin() or status = 'Active');

create policy "tasks_write_admin"
on public.tasks for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "attendance_select_admin_or_self"
on public.attendance for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = attendance.employee_id
      and p.user_id = auth.uid()
  )
);

create policy "attendance_write_admin"
on public.attendance for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "task_assignments_select_admin_or_self"
on public.task_assignments for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = task_assignments.employee_id
      and p.user_id = auth.uid()
  )
);

create policy "task_assignments_write_admin"
on public.task_assignments for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "eod_entries_select_admin_or_self"
on public.eod_entries for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = eod_entries.employee_id
      and p.user_id = auth.uid()
  )
);

create policy "eod_entries_insert_self"
on public.eod_entries for insert
to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = eod_entries.employee_id
      and p.user_id = auth.uid()
      and p.status = 'Active'
  )
);

create policy "eod_entries_update_self_unlocked_or_admin"
on public.eod_entries for update
to authenticated
using (
  public.is_admin()
  or (
    not is_locked
    and exists (
      select 1 from public.profiles p
      where p.id = eod_entries.employee_id
        and p.user_id = auth.uid()
    )
  )
)
with check (
  public.is_admin()
  or exists (
    select 1 from public.profiles p
    where p.id = eod_entries.employee_id
      and p.user_id = auth.uid()
      and p.status = 'Active'
  )
);

create policy "eod_entries_delete_admin"
on public.eod_entries for delete
to authenticated
using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant execute on function public.email_for_employee_code(text) to anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.attendance to authenticated;
grant select, insert, update, delete on public.task_assignments to authenticated;
grant select, insert, update, delete on public.eod_entries to authenticated;
