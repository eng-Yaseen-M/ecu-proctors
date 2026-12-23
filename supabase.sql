create table proctors (id bigint generated always as identity primary key,
  name text not null, email text not null, created_at timestamptz default now());
alter table proctors enable row level security;
create policy "insert only" on proctors for insert to anon, authenticated with check (true);
