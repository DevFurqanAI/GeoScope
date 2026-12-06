-- Marketplace and customer evidence. Apply after 20261206000000_geoscope.sql.
-- Public reads use views that omit account identifiers. Private messages are not granted to anon.

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('pharmacy', 'grocery', 'restaurant', 'cafe', 'gym', 'clothing', 'school', 'clinic')),
  description text not null default '' check (char_length(description) <= 1200),
  latitude double precision not null,
  longitude double precision not null,
  address text not null default '' check (char_length(address) <= 240),
  phone text not null default '' check (char_length(phone) <= 40),
  public_email text not null default '' check (char_length(public_email) <= 120),
  hours text not null default '' check (char_length(hours) <= 240),
  offerings text not null default '' check (char_length(offerings) <= 800),
  photo_urls text[] not null default '{}',
  verified boolean not null default false,
  promoted boolean not null default false,
  created_at timestamptz not null default now(),
  constraint businesses_latitude check (latitude between -90 and 90),
  constraint businesses_longitude check (longitude between -180 and 180)
);

create table if not exists public.business_reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  overall smallint not null check (overall between 1 and 5),
  pricing smallint check (pricing between 1 and 5),
  availability smallint check (availability between 1 and 5),
  service_quality smallint check (service_quality between 1 and 5),
  accessibility smallint check (accessibility between 1 and 5),
  body text not null default '' check (char_length(body) <= 1200),
  missing_items text not null default '' check (char_length(missing_items) <= 400),
  status text not null default 'active' check (status in ('active', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists business_reviews_one_active
  on public.business_reviews (business_id, user_id)
  where status = 'active';

create table if not exists public.demand_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('pharmacy', 'grocery', 'restaurant', 'cafe', 'gym', 'clothing', 'school', 'clinic')),
  area_label text not null check (char_length(area_label) between 2 and 160),
  latitude double precision not null,
  longitude double precision not null,
  description text not null check (char_length(description) between 8 and 600),
  budget_min integer,
  budget_max integer,
  created_at timestamptz not null default now(),
  constraint demand_budget check (budget_min is null or budget_max is null or budget_max >= budget_min)
);

create table if not exists public.review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.business_reviews (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 4 and 500),
  created_at timestamptz not null default now(),
  unique (review_id, reporter_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_id uuid not null references auth.users (id) on delete cascade,
  retailer_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (business_id, customer_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.conversation_blocks (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  blocker_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (conversation_id, blocker_id)
);

create index if not exists businesses_category_idx on public.businesses (category);
create index if not exists businesses_owner_idx on public.businesses (owner_id);
create index if not exists business_reviews_business_idx on public.business_reviews (business_id, created_at desc);
create index if not exists demand_requests_category_idx on public.demand_requests (category, created_at desc);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function public.protect_business_flags()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.verified := false;
    new.promoted := false;
  elsif current_user not in ('postgres', 'supabase_admin') then
    new.verified := old.verified;
    new.promoted := old.promoted;
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_protect_flags on public.businesses;
create trigger businesses_protect_flags
  before insert or update on public.businesses
  for each row execute function public.protect_business_flags();

create or replace view public.business_reviews_public with (security_invoker = false) as
select id, business_id, overall, pricing, availability, service_quality, accessibility, body, missing_items, created_at
from public.business_reviews
where status = 'active';

create or replace view public.demand_requests_public with (security_invoker = false) as
select id, category, area_label, description, budget_min, budget_max, created_at,
  round(latitude::numeric, 2)::double precision as latitude,
  round(longitude::numeric, 2)::double precision as longitude
from public.demand_requests;

alter table public.businesses enable row level security;
alter table public.business_reviews enable row level security;
alter table public.demand_requests enable row level security;
alter table public.review_reports enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.conversation_blocks enable row level security;

revoke all on public.businesses from anon;
revoke all on public.business_reviews from anon;
revoke all on public.demand_requests from anon;
revoke all on public.review_reports from anon;
revoke all on public.conversations from anon;
revoke all on public.messages from anon;
revoke all on public.conversation_blocks from anon;

grant select on public.businesses to anon, authenticated;
revoke select (owner_id) on public.businesses from anon;
grant insert, update, delete on public.businesses to authenticated;
grant select, insert, update, delete on public.business_reviews to authenticated;
grant select on public.business_reviews_public to anon, authenticated;
grant select, insert, delete on public.demand_requests to authenticated;
grant select on public.demand_requests_public to anon, authenticated;
grant select, insert on public.review_reports to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert, delete on public.conversation_blocks to authenticated;

drop policy if exists businesses_select on public.businesses;
drop policy if exists businesses_insert on public.businesses;
drop policy if exists businesses_update on public.businesses;
drop policy if exists businesses_delete on public.businesses;
create policy businesses_select on public.businesses for select to anon, authenticated using (true);
create policy businesses_insert on public.businesses for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy businesses_update on public.businesses for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy businesses_delete on public.businesses for delete to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists reviews_select on public.business_reviews;
drop policy if exists reviews_insert on public.business_reviews;
drop policy if exists reviews_update on public.business_reviews;
drop policy if exists reviews_delete on public.business_reviews;
create policy reviews_select on public.business_reviews for select to authenticated
  using (status = 'active' or (select auth.uid()) = user_id);
create policy reviews_insert on public.business_reviews for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'active');
create policy reviews_update on public.business_reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy reviews_delete on public.business_reviews for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists demand_select on public.demand_requests;
drop policy if exists demand_insert on public.demand_requests;
drop policy if exists demand_delete on public.demand_requests;
create policy demand_select on public.demand_requests for select to authenticated
  using ((select auth.uid()) = user_id);
create policy demand_insert on public.demand_requests for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy demand_delete on public.demand_requests for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists reports_select on public.review_reports;
drop policy if exists reports_insert on public.review_reports;
create policy reports_select on public.review_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);
create policy reports_insert on public.review_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

drop policy if exists conversations_select on public.conversations;
drop policy if exists conversations_insert on public.conversations;
create policy conversations_select on public.conversations for select to authenticated
  using ((select auth.uid()) = customer_id or (select auth.uid()) = retailer_id);
create policy conversations_insert on public.conversations for insert to authenticated
  with check ((select auth.uid()) = customer_id and retailer_id <> customer_id);

drop policy if exists messages_select on public.messages;
drop policy if exists messages_insert on public.messages;
drop policy if exists messages_update on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.customer_id or (select auth.uid()) = c.retailer_id)
  ));
create policy messages_insert on public.messages for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and ((select auth.uid()) = c.customer_id or (select auth.uid()) = c.retailer_id)
    )
    and not exists (
      select 1 from public.conversation_blocks b
      where b.conversation_id = messages.conversation_id
    )
  );
create policy messages_update on public.messages for update to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.customer_id or (select auth.uid()) = c.retailer_id)
  ))
  with check (exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.customer_id or (select auth.uid()) = c.retailer_id)
  ));

drop policy if exists blocks_select on public.conversation_blocks;
drop policy if exists blocks_insert on public.conversation_blocks;
drop policy if exists blocks_delete on public.conversation_blocks;
create policy blocks_select on public.conversation_blocks for select to authenticated
  using ((select auth.uid()) = blocker_id);
create policy blocks_insert on public.conversation_blocks for insert to authenticated
  with check (
    (select auth.uid()) = blocker_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and ((select auth.uid()) = c.customer_id or (select auth.uid()) = c.retailer_id)
    )
  );
create policy blocks_delete on public.conversation_blocks for delete to authenticated
  using ((select auth.uid()) = blocker_id);
