-- WHAC Baseball 2027: shared coach notes (major outliers), stored in the Cleary PDP Supabase project.
-- Run once in Supabase > SQL Editor. Only accounts whose profiles.role = 'coach' can read or write.
-- Adds one table (whac_notes) and doesn't touch any existing PDP or JUCO table.

create table if not exists public.whac_notes (
  id            uuid primary key default gen_random_uuid(),
  team          text not null,               -- team id on the site, e.g. 'cleary', 'aquinas'
  player        text not null default '',    -- roster name, blank for the whole team
  game          text not null default '',    -- e.g. 'Mar 14 vs Aquinas', blank for no game
  body          text not null,
  created_by    uuid references auth.users(id) default auth.uid(),
  created_name  text,
  created_at    timestamptz not null default now()
);
create index if not exists whac_notes_team on public.whac_notes (team);

alter table public.whac_notes enable row level security;

-- same check the JUCO tables use
create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'coach');
$$;

drop policy if exists "whac notes coach all" on public.whac_notes;
create policy "whac notes coach all" on public.whac_notes
  for all using (public.is_coach()) with check (public.is_coach());

create or replace function public.whac_notes_stamp() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.created_by = auth.uid(); new.created_at = now(); end if;
  return new;
end $$;
drop trigger if exists whac_notes_stamp on public.whac_notes;
create trigger whac_notes_stamp before insert on public.whac_notes for each row execute function public.whac_notes_stamp();
