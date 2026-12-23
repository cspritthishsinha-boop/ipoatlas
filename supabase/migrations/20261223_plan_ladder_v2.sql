-- Plan ladder v2 (owner, 23 Dec 2026): Free / Chai Rs5 monthly / Founding Rs19 (5 packs + 5 alerts a month) / Plus Rs59 (unlimited)
alter table public.pack_claims add column if not exists via text;
alter table public.alert_requests add column if not exists via text;

-- current plan of the signed-in user: owner | plus | founding | chai | member
create or replace function private.tier() returns text language sql stable security definer set search_path to '' as $$
  select coalesce((select case
      when s.is_owner then 'owner'
      when s.sub_plan = 'plus' and s.paid_until > now() then 'plus'
      when s.sub_plan in ('founding','founding_y') and s.paid_until > now() then 'founding'
      when s.sub_plan = 'chai' and s.paid_until > now() then 'chai'
      else 'member' end
    from public.subscribers s where s.user_id = auth.uid()), 'member')
$$;
revoke all on function private.tier() from public, anon;
grant execute on function private.tier() to authenticated;

-- what the member has left this month (IST calendar month)
create or replace function public.my_quota() returns json language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := auth.uid(); t text := private.tier(); m0 timestamptz := date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  p int; a int; fp boolean;
begin
  if uid is null then return json_build_object('tier', 'guest'); end if;
  select count(*) into p from public.pack_claims where user_id = uid and via = 'pass' and created_at >= m0;
  select count(*) into a from public.alert_requests where user_id = uid and via = 'pass' and created_at >= m0;
  select not exists (select 1 from public.pack_claims where user_id = uid and free_trial) into fp;
  return json_build_object('tier', t, 'compare', t in ('owner','plus','founding'),
    'packs_left', case when t in ('owner','plus') then null when t = 'founding' then greatest(5 - p, 0) else 0 end,
    'alerts_left', case when t in ('owner','plus') then null when t = 'founding' then greatest(5 - a, 0) else 0 end,
    'free_pack', fp, 'month_resets', (date_trunc('month', now() at time zone 'Asia/Kolkata') + interval '1 month')::date);
end $$;
revoke all on function public.my_quota() from public, anon;
grant execute on function public.my_quota() to authenticated;

create or replace function public.claim_free(item text, ipo text) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); t text := private.tier(); used int; price int; bal int;
  m0 timestamptz := date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
begin
  if uid is null then raise exception 'sign in first'; end if;
  if char_length(coalesce(ipo,'')) < 2 then raise exception 'bad IPO'; end if;
  if item not in ('alert','pack') then raise exception 'unknown item'; end if;
  price := case item when 'alert' then 5 else 9 end;
  if item = 'alert' and exists (select 1 from public.alert_requests where user_id = uid and ipo_name = ipo and kind = 'allotment') then return json_build_object('ok', true, 'already', true); end if;
  if item = 'pack' and exists (select 1 from public.pack_claims where user_id = uid and ipo_name = ipo) then return json_build_object('ok', true, 'already', true); end if;
  -- Founding Plus and owner: unlimited
  if t in ('owner','plus') then
    if item = 'alert' then insert into public.alert_requests(user_id, ipo_name, kind, free_trial, paid, via) values (uid, ipo, 'allotment', false, true, 'pass');
    else insert into public.pack_claims(user_id, ipo_name, free_trial, paid, via) values (uid, ipo, false, true, 'pass'); end if;
    return json_build_object('ok', true, 'paid_with', 'pass');
  end if;
  -- Founding Pass: 5 of each a month
  if t = 'founding' then
    if item = 'alert' then select count(*) into used from public.alert_requests where user_id = uid and via = 'pass' and created_at >= m0;
    else select count(*) into used from public.pack_claims where user_id = uid and via = 'pass' and created_at >= m0; end if;
    if used < 5 then
      if item = 'alert' then insert into public.alert_requests(user_id, ipo_name, kind, free_trial, paid, via) values (uid, ipo, 'allotment', false, true, 'pass');
      else insert into public.pack_claims(user_id, ipo_name, free_trial, paid, via) values (uid, ipo, false, true, 'pass'); end if;
      return json_build_object('ok', true, 'paid_with', 'pass', 'left', 4 - used);
    end if;
  end if;
  -- everyone: one free Study Pack (no free alert)
  if item = 'pack' and not exists (select 1 from public.pack_claims where user_id = uid and free_trial) then
    insert into public.pack_claims(user_id, ipo_name, free_trial, via) values (uid, ipo, true, 'free');
    return json_build_object('ok', true, 'paid_with', 'free');
  end if;
  -- pay per use from the wallet, otherwise the page offers a payment
  update public.subscribers set credit = credit - price where user_id = uid and credit >= price returning credit into bal;
  if bal is null then return json_build_object('ok', false, 'reason', case when t = 'founding' then 'quota_used' else 'free_used' end, 'tier', t); end if;
  if item = 'alert' then insert into public.alert_requests(user_id, ipo_name, kind, free_trial, via) values (uid, ipo, 'allotment', false, 'credit');
  else insert into public.pack_claims(user_id, ipo_name, free_trial, via) values (uid, ipo, false, 'credit'); end if;
  return json_build_object('ok', true, 'paid_with', 'credit', 'credit', bal);
end $$;

-- watchlist is now part of the free plan
drop policy if exists watch_insert on public.member_watchlist;
create policy watch_insert on public.member_watchlist for insert to authenticated with check (user_id = (select auth.uid()));

-- Chai Pass is now a monthly plan (sub_plan 'chai'); one-off 'chai' payments from before still mark lifetime unlimited
create or replace function public.admin_grant(p_uid uuid, p_item text, p_ipo text, p_payment text, p_amount integer, p_order text, p_sub text, p_mode text)
 returns boolean language plpgsql security definer set search_path to '' as $function$
declare n int; hit int; days int;
begin
  insert into public.subscribers(user_id, email) select p_uid, u.email from auth.users u where u.id = p_uid on conflict (user_id) do nothing;
  insert into public.rzp_payments(payment_id, user_id, item, ipo_name, amount, order_id, subscription_id, mode)
    values (p_payment, p_uid, p_item, p_ipo, p_amount, p_order, p_sub, p_mode) on conflict (payment_id) do nothing;
  get diagnostics hit = row_count;
  if hit = 0 then return false; end if;
  if p_item = 'chai' then
    if p_sub is not null then
      update public.subscribers set sub_plan = case when sub_plan in ('founding','founding_y','plus') and paid_until > now() then sub_plan else 'chai' end,
        rzp_subscription_id = coalesce(p_sub, rzp_subscription_id),
        paid_until = greatest(coalesce(paid_until, now()), now()) + interval '32 days' where user_id = p_uid;
    else
      update public.subscribers set unlimited = true where user_id = p_uid;
    end if;
  elsif p_item = 'alert' then
    if not exists (select 1 from public.alert_requests where user_id = p_uid and ipo_name = p_ipo and kind = 'allotment') then
      insert into public.alert_requests(user_id, ipo_name, kind, paid, free_trial, via) values (p_uid, p_ipo, 'allotment', true, false, 'pay'); end if;
  elsif p_item = 'pack' then
    if not exists (select 1 from public.pack_claims where user_id = p_uid and ipo_name = p_ipo) then
      insert into public.pack_claims(user_id, ipo_name, paid, free_trial, via) values (p_uid, p_ipo, true, false, 'pay'); end if;
  elsif p_item in ('founding', 'founding_y', 'plus') then
    days := case p_item when 'founding_y' then 370 else 32 end;
    update public.subscribers set plan = p_item, sub_plan = p_item, unlimited = true, card_paid = true,
      rzp_subscription_id = coalesce(p_sub, rzp_subscription_id),
      paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(days => days) where user_id = p_uid;
    if (select founding_no from public.subscribers where user_id = p_uid) is null then
      perform pg_advisory_xact_lock(42001);
      select coalesce(max(founding_no), 0) + 1 into n from public.subscribers;
      if n <= 1000 then update public.subscribers set founding_no = n, reserved_at = coalesce(reserved_at, now()) where user_id = p_uid; end if;
    end if;
    if (select card_no from public.subscribers where user_id = p_uid) is null then
      perform pg_advisory_xact_lock(42002);
      select coalesce(max(card_no), 0) + 1 into n from public.subscribers;
      update public.subscribers set card_no = n where user_id = p_uid;
    end if;
  else
    raise exception 'unknown item %', p_item;
  end if;
  return true;
end $function$;

-- analysis paywall: an active Chai (or any active pass) unlocks unlimited reading
create or replace function public.record_view(slug text) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); cfg jsonb; nfree int; k int; s public.subscribers; joined timestamptz; ok boolean;
begin
  if uid is null then return json_build_object('unlocked', false, 'reason', 'signin'); end if;
  insert into public.subscribers(user_id, email) select uid, u.email from auth.users u where u.id = uid on conflict (user_id) do nothing;
  insert into public.analysis_views(user_id, slug) values (uid, record_view.slug) on conflict do nothing;
  select value into cfg from public.site_config where key = 'paywall';
  nfree := coalesce((cfg->>'free')::int, 3);
  select * into s from public.subscribers where user_id = uid;
  select created_at into joined from auth.users where id = uid;
  select count(*) into k from public.analysis_views where user_id = uid;
  ok := not coalesce((cfg->>'on')::boolean, false)
     or s.unlimited or s.card_no is not null or s.is_owner or private.is_owner()
     or (s.sub_plan in ('chai','founding','founding_y','plus') and s.paid_until > now())
     or (cfg->>'since' is not null and joined < (cfg->>'since')::timestamptz)
     or record_view.slug in (select v.slug from public.analysis_views v where v.user_id = uid order by v.viewed_at limit nfree);
  return json_build_object('unlocked', ok, 'count', k, 'free', nfree, 'paywall', coalesce((cfg->>'on')::boolean, false));
end $function$;
update public.pack_claims set via = case when free_trial then 'free' when paid then 'pass' else 'credit' end where via is null; update public.alert_requests set via = case when paid then 'pass' when free_trial then 'free' else 'credit' end where via is null;
