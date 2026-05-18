# Supabase EMS Setup

The frontend is connected to:

- Project URL: `https://lgkphfkxphltrfhiybek.supabase.co`
- Publishable key: configured in `src/app/lib/supabase.ts`

The remote database does not currently have the EMS tables. Push the included migration before using the app.

## 1. Push Database Schema

```bash
supabase login
supabase link --project-ref lgkphfkxphltrfhiybek
supabase db push
``

If you prefer using the PostgreSQL password directly:

```bash
psql "postgresql://postgres:<YOUR-PASSWORD>@db.lgkphfkxphltrfhiybek.supabase.co:5432/postgres" \
  -f supabase/migrations/20260425140000_ems_schema.sql
```

## 2. Deploy Admin User Function

Employee password creation and password updates use an Edge Function because Supabase Auth admin APIs require the service role key.

```bash
supabase functions deploy employee-admin
```

## 3. Create The First Admin

Create the first user in Supabase Dashboard > Authentication > Users, then run:

```sql
update public.profiles
set role = 'Admin',
    employee_code = 'ADMIN001',
    name = 'Admin User',
    status = 'Active'
where email = 'admin@your-office.com';
```

After that, sign in with that admin account. Admins can create employee profiles, assign employee IDs, and set initial passwords from Team & Tasks.

## 4. Run The App

```bash
npm install
npm run dev
```

Employee login supports either email or `profiles.employee_code`. Passwords are managed by Supabase Auth.
