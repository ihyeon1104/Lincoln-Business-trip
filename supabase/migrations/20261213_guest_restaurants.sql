-- Lincoln Guide: shared guest restaurants.
-- Run only in the dedicated Supabase project. Enable anonymous auth and CAPTCHA
-- before exposing writes. Never put a service-role key in GitHub Pages.
begin;
create table if not exists public.guest_restaurants (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 100),
 street text not null check (char_length(btrim(street)) between 1 and 160),
 category text not null check (category in ('asian','local','chain','bar')),
 description text not null default '' check (char_length(description)<=400),
 latitude double precision,
 longitude double precision,
 tags text[] not null default '{}' check (cardinality(tags)<=7 and tags <@ array['solo','group','takeout','delivery','budget','late','local']::text[]),
 created_at timestamptz not null default now(),
 constraint valid_guest_coordinates check ((latitude is null and longitude is null) or (latitude is not null and longitude is not null and latitude between 40.65 and 41.02 and longitude between -96.95 and -96.45))
);
create unique index if not exists guest_restaurants_unique_name_address on public.guest_restaurants (lower(btrim(name)), lower(btrim(street)));
create index if not exists guest_restaurants_owner_idx on public.guest_restaurants(owner_id);
alter table public.guest_restaurants enable row level security;
revoke all on public.guest_restaurants from anon, authenticated;
grant select on public.guest_restaurants to anon, authenticated;
grant insert (name,street,category,description,latitude,longitude,tags) on public.guest_restaurants to authenticated;
grant update (name,street,category,description,latitude,longitude,tags) on public.guest_restaurants to authenticated;
grant delete on public.guest_restaurants to authenticated;
create policy "Guest restaurants public read" on public.guest_restaurants for select to anon, authenticated using (true);
create policy "Guest restaurants owner insert" on public.guest_restaurants for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Guest restaurants owner update" on public.guest_restaurants for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Guest restaurants owner delete" on public.guest_restaurants for delete to authenticated using ((select auth.uid()) = owner_id);
-- Bound the size of this small shared directory, including concurrent inserts.
create or replace function public.limit_guest_restaurants() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(260413);
 if (select count(*) from public.guest_restaurants) >= 500 then
   raise exception 'Shared directory limit reached';
 end if;
 if (select count(*) from public.guest_restaurants where owner_id = new.owner_id) >= 50 then
   raise exception 'Guest directory limit reached';
 end if;
 return new;
end;
$$;
revoke all on function public.limit_guest_restaurants() from public, anon, authenticated;
create trigger guest_restaurants_limit before insert on public.guest_restaurants for each row execute function public.limit_guest_restaurants();
commit;
