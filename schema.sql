-- Jalankan di Supabase > SQL Editor. Aman dijalankan berulang kali dan aman untuk database lama.

create table if not exists events(
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  created_at timestamptz default now()
);
alter table events add column if not exists game text default '';
alter table events add column if not exists organizer text default '';
alter table events add column if not exists start_time text default '';
alter table events add column if not exists bracket jsonb default '{}'::jsonb;
alter table events add column if not exists updated_at timestamptz default now();

create table if not exists teams(
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events on delete cascade,
  name text,
  leader text default '',
  whatsapp text default '',
  created_at timestamptz default now()
);
alter table teams add column if not exists leader text default '';
alter table teams add column if not exists whatsapp text default '';
create index if not exists teams_event_idx on teams(event_id);

-- riwayat untuk fitur undo/redo (hanya dipakai halaman kelola)
create table if not exists bracket_history(
  event_id uuid primary key references events on delete cascade,
  data jsonb default '{}'::jsonb
);

do $$ declare t text; begin
  foreach t in array array['events','teams','bracket_history'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "akses terbuka" on %I', t);
    execute format('create policy "akses terbuka" on %I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
  -- realtime: halaman pemain langsung ter-update saat bracket disimpan
  begin alter publication supabase_realtime add table events; exception when others then null; end;
  begin alter publication supabase_realtime add table teams;  exception when others then null; end;
end $$;
