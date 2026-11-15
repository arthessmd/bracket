-- Jalankan di Supabase > SQL Editor (aman dijalankan ulang, juga kalau sudah pernah jalan versi sebelumnya)
create table if not exists events(id uuid primary key default gen_random_uuid(), title text not null, description text default '', groups_count int default 2 check (groups_count between 1 and 3), created_at timestamptz default now());
alter table events add column if not exists current_round int default 0;
create table if not exists groups(id uuid primary key default gen_random_uuid(), event_id uuid references events on delete cascade, name text, position int);
create table if not exists teams(id uuid primary key default gen_random_uuid(), event_id uuid references events on delete cascade, group_id uuid references groups on delete set null, name text, leader text, whatsapp text, leader_game_id text, players text[] default '{}', substitutes text[] default '{}', created_at timestamptz default now());
create table if not exists rounds(id uuid primary key default gen_random_uuid(), event_id uuid references events on delete cascade, round_no int, title text, group_ids uuid[] default '{}');
do $$ declare t text; begin foreach t in array array['events','groups','teams','rounds'] loop
 execute format('alter table %I enable row level security', t);
 execute format('drop policy if exists "baca publik" on %I', t);
 execute format('drop policy if exists "admin tulis" on %I', t);
 execute format('drop policy if exists "akses terbuka" on %I', t);
 execute format('create policy "akses terbuka" on %I for all to anon, authenticated using (true) with check (true)', t);
 begin execute format('alter publication supabase_realtime add table %I', t); exception when others then null; end;
end loop; end $$;
alter table events add column if not exists slots_per_group int default 0;
alter table events add column if not exists bracket jsonb default '{}'::jsonb;
