# IPO Atlas update rules

These rules are followed by every scheduled update of IPO Atlas (hourly monitor, 5:30 pm daily refresh, on-demand update). The task's own prompt says which mode it is in and whether it needs the owner's approval.

## Where the data lives

- **Full data (master copy):** `data.json` inside the private claude.ai artifact, slug `7147058b-fb54-4a70-96cb-f5a12ed85758`. Read it with `mcp__claude-artifacts__read_file` (path `data.json`), write it with `mcp__claude-artifacts__publish_files` (mode `patch`, files `[{as:"data.json", path:...}]`, base_version from `get_artifact`/`list_files`, `shared_live` if its read value is not `owner`). If it changed since you read it, re-read and merge; never overwrite newer entries.
- **Public website:** this repository (`cspritthishsinha-boop/ipoatlas`, branch `main`), served at https://ipoatlas.in. The public `data.json` here is the **free tier only**. Always regenerate it with `python3 tools/make_public.py <full data.json> data.json` and then `python3 tools/make_pages.py data.json` (rebuilds the per-IPO pages in `ipo/`, `sitemap.xml` and `robots.txt`); commit all of these. Never copy the full data into this repository, and never hand-edit `index.html`, `CNAME`, `.nojekyll` or `tools/` during an update.
- Commit with `git -c user.name="IPO Atlas" -c user.email="ipoatlas@users.noreply.github.com" commit -m "<mode> update <date time IST>"` and push with `git -c push.negotiate=true push origin HEAD:main`. If a push is refused, report the error plainly; the artifact update still stands.

## Premium data (Supabase)

After the full data is published to the artifact, refresh the paid tier:
1. `python3 tools/make_premium.py <full data.json> /tmp/premium.json` (numbers only; never commit this file).
2. Load the Supabase tools with ToolSearch ("+Supabase") and run `mcp__Supabase__execute_sql` on project `ykxbypjgkrcfuddtkwks` with:
   `insert into public.premium_data (id,data,updated_at) values ('current', $pd$<contents of /tmp/premium.json>$pd$::jsonb, now()) on conflict (id) do update set data=excluded.data, updated_at=now();`
3. Also upload the full analysis for the premium page (premium.html): take the full data, keep only the last 3 log entries, delete every sentence that mentions GMP or grey market from take, note, news_note and changes, then run the same insert with id 'full'.
4. If the Supabase tools are not available in the run, skip this step and add "premium data not refreshed" to the log entry. Never change any other Supabase table, user, payment or setting.

## Wording rule

The site is public and its owner is not SEBI-registered. All text written (take, note, gist, news effect, changes, log) is neutral analysis. Never write recommendations or first-person calls ("I rate", "buy", "apply", "subscribe", "avoid", "skip", "consider", "top pick", "should"). Describe what the data and news show. A brokerage's rating may be reported as that broker's own view in the `views` list.

## Schema of the full data.json (keep every field, add none)

```
{as_of, updated_at,
 market:{nifty, nifty_date, fii_mtd, fii_ytd, crude, gsec, gsec_date, px_read, manual:[{k,read,v}], news:[{date,src,gist,effect,url}]},
 listed:[{name,sector,date,issue,lg,cmp,cmp_at,ret}],
 upcoming:[{name,sector,ind,status,open,close,listing,band,upper,lot,size,mcap,fresh_pct,pe,peer_pe,peer,pb,peer_pb,roe,growth,de,sales,pat,sub,qib,gmp,eq,conc,limited,note,news_adj,news_note,views:[{src,tier,stance,label,date,gist,url}],take}],
 pipeline:[{name,sector,stage,date,size,fresh_pct,expected,note,source}],
 changes:[{time,name,text,effect}], log:[{date,text}], prev_rank:{name:rank}}
```

- `lot`: minimum bid lot in shares from the RHP or price-band announcement (null until announced). `gmp`: always null. Do NOT collect, publish or mention grey market premium anywhere (SEBI advisories of 23 Nov and 16 Dec 2026); use subscription, QIB demand and valuation instead.
- Units: Rs crore for size, mcap, sales, pat; % for lg, ret, roe, growth, fresh_pct, gmp; x for pe, pb, sub, qib; ratio for de; unknown = null.
- `status`: "Upcoming" (price band announced), "Open", "Closed, awaiting listing". When an issue lists, move it to `listed` with issue price, listing-day gain `lg`, `cmp` and `ret = (cmp/issue-1)*100` (1 decimal), and remove it from `upcoming`.
- `pipeline.stage`: "Pre-filing", "DRHP filed", "SEBI approved". When a pipeline company announces its price band, move it to `upcoming` with every field you can fill, and remove it from `pipeline`. Drop pipeline entries whose SEBI approval has lapsed (12 months) or that are reported withdrawn. (Tightened 31 Dec 2026, LESSONS L21:) `date` for a SEBI-approved entry is the date of SEBI's observations, from two Coverage-list sources (SEBI's processing status page, Chittorgarh, Business Standard, Free Press Journal/PTI and similar; never round-up or blog pages); approvals run 12 months (ICDR Reg. 44), or 18 months on the confidential pre-filing route (say "confidential" in the note). factcheck.py fails on a missing date or a lapsed approval.
- (1 Jan 2027, LESSONS L28:) SEBI's weekly processing status report (sebi.gov.in > Filings > Processing status, mainboard drafts only) is read into `content/sebi_register.json` by the first hourly run after it is posted: every Section VI company (observations issued, withdrawn, returned) with SEBI's date and its exact name on the site; each approval is added to the pipeline the same run (SEBI's date; description, size and structure from two named outlets, otherwise left out; "confidential" in the note for the pre-filing route). factcheck.py fails on a register company missing from the data, a date that differs from SEBI's, or a register whose newest report is more than 11 days old. The report is a PDF: WebFetch the week's status page on sebi.gov.in for the PDF link, then WebFetch the PDF (worked 2 Jan 2027); a failed script download is not a reason to skip it. Pages describe the pipeline as "every IPO SEBI has cleared since 3 Nov 2026, and notable draft filings"; never claim every draft filing.
- (2 Jan 2027, LESSONS L32:) never write that something happened "after" or "before" an approval ran out without comparing both dates. When an approval lapses, add it to `lapsed` in content/sebi_register.json (approved, ends); factcheck.py checks the wording against it. SEBI's one-time relaxation of 7 Apr 2026 (circular HO/49/11/11(123)2026-CFD-RAC-DIL2, as reproduced by TaxGuru) extended only approvals ending 1 Apr to 30 Sep 2026, and only to 30 Sep 2026; it does not extend any later one.
- (1 Jan 2027, LESSONS L25:) every pipeline or calendar `source` is a Coverage-list outlet, a broker page or the filing itself, never a round-up, AI-summary or aggregator page (factcheck.py keeps a list of known ones and fails on them). For a subsidiary of a listed company, read the parent's exchange filing for the issue size and structure.
- (1 Jan 2027, until Bug #23 is fixed:) if others.json `updated_at` is not today, the first hourly run from 18:07 does the others.json refresh (Full refresh step 6), because the 5:23 pm task cannot push.
- `limited = true` when fewer than four of pe, roe, growth, de, fresh_pct are known.
- `eq` (earnings quality): 1 clean operating cash flow and no recent loss, 0.5 mixed, 0 weak or negative cash flow. `conc` (concentration/governance): 1 low, 0.5 moderate, 0 if top customer > 30% or government > 70% of revenue.
- `news_adj` (-2..+2) with a short `news_note` (under 8 words): only for news that shifts listing perception beyond demand data; reset to 0 when the effect has passed or is reflected in gmp, sub or qib. New issues start at 0 and "".
- `views`: tier "A" brokerage research note, "B" independent analyst, "C" blog, broker info page or aggregator; stance 1 subscribe, 0.5 selective, 0 neutral or await, -0.5 caution, -1 avoid; one-line gist in your own words; url. No duplicates.
- `take`: 2-4 neutral sentences weighing the views against valuation ratios, the QIB book and business facts.
- `market.manual` tests (v 1 / 0.5 / 0): Index trend (1 within 2% of record high and rising, 0.5 within 7%, else 0); Foreign flows (1 MTD and YTD both positive, 0.5 mixed, 0 both negative); Macro risk (1 Brent < $75, 0.5 $75-90, 0 > $90); New-issue pricing (1 most issues at or below peer P/E, 0.5 mixed, 0 most well above); Institutional appetite (1 recent large issues QIB > 3x, 0.5 1-3x, 0 < 1x). Each with a short `read`. (31 Dec 2026, LESSONS L24:) a read names the cause of a move only when two Coverage-list or wire sources name it, from the latest report of the day; every figure in a read must be one you confirmed. factcheck.py fails when the Index trend read does not name market.nifty, the Macro risk read names no Brent price within 2% of market.crude, or the Macro risk score does not follow the Brent bands.
- `market.news`: the 8 most recent IPO-relevant items, each with an `effect` line, none older than 7 days (factcheck.py fails on an older item; fewer than 8 is fine in a quiet week).
- `changes`: one entry per material change {time YYYY-MM-DDTHH:MM+05:30, name (company or "Market"), text (one sentence), effect (how it shifts listing outlook or assessment)}; keep the 30 most recent.
- `log`: one entry per run that changed data; keep at most 60.
- Before changing upcoming issues, set `prev_rank` from the OLD data: score each non-limited upcoming issue on 9 equal-weight tests (1 / 0.5 / 0; null = 0.5): sector median return of listings in the last 183 days (>=10 / >=0; fewer than 3 listings = 0.5, too few to judge); valuation = mean of [pe/peer_pe <= 0.9 / <= 1.2] and [pb / justified P/B <= 1 / <= 2], justified P/B = (roe-10)/(gsec+6-10), minimum 0.5, rounded to the nearest 0.5; roe >= 20 / >= 15; growth >= 20 / >= 0 (at most 0.5 if pat/sales < 3%); de <= 0.5 / <= 1; fresh_pct >= 50 / >= 20; demand: qib >= 1 and sub >= 3 pass, sub >= 1 partial; eq; conc. Rank by score, keyed by name.

## Coverage

Mainboard IPOs only (no SME), from the day the DRHP is filed. Sources, most credible first: SEBI filings and exchange notices as reported, Business Standard, Moneycontrol, Economic Times, Mint, Business Today, chittorgarh, ipoguru, investorgain, ipocentral, Chanakya Nipothi, Inc42 (startups), brokerage notes. Look for: new DRHP filings, SEBI approvals, price bands, RHP changes, withdrawals, subscription and QIB figures, GMP, listing results, company and sector news, and brokerage or analyst views.

## Full refresh (daily 5:30 pm and on-demand)

1. Prices: CMP for every listed row (ipoguru.in/ipo-performance pages 1-3, chittorgarh, exchange data as reported); recompute ret.
   - **Every price carries its own time in `cmp_at`**: `YYYY-MM-DD` for a closing price, or `YYYY-MM-DDTHH:MM+05:30` for an intraday one. Use the date the source shows, or the date of the source copy you read; never the run time. The site labels each price from `cmp_at` and marks it "delayed" when it is older than the last market close, so never stamp a time you cannot back up. Unknown → `cmp_at: null` (shown as "price date not confirmed").
   - **A close is a close** (31 Dec 2026, LESSONS L22): store a price date-only (a closing price) only if it was read at or after 16:00 IST from a page that labels it the close (INDmoney, Equitymaster, exchange data as reported, or a broker's "previous close" the next morning). An undated "CMP" read before 16:00 is the last traded price: store it with its reading time. (1 Jan 2027, LESSONS L27:) if any price still carries a reading time from the last close day or earlier, the first run that sees it (from 08:07) reads that close as the "previous close" on a dated quote page and stores it date-only; audit.py warns until done, and from 12:00 IST on the next day it fails (manager review 1 Jan 2027: on 1 Jan the 18:07-22:07 runs left 107 prices at 3:30-4:38 pm readings). (2 Jan 2027, LESSONS L29:) a company missing from the list a run reads (e.g. ipoguru leaves out ArMee Infotech, Milky Mist, NSE) is looked up on two dated quote pages in the same run; audit.py fails from 12:00 IST when any price is dated before the last close. Record when the listed prices were read in `market.px_read` (`YYYY-MM-DDTHH:MM+05:30`); factcheck.py fails if closes were read before 16:00 or px_read is missing.
   - **Cross-check big moves**: if a new price differs from the stored one by more than 25%, confirm it with a second named source (a broker quote page or exchange data as reported) before using it. If you can't, keep the old price and its old `cmp_at`, and name the company in the log. (On 29 Dec 2026 the ipoguru list showed wrong prices for Rays of Belief and Sunshine Pictures.)
   - Bonus or split: say so in the log; don't compare an adjusted price with an unadjusted issue price.
2. Listings, subscription, QIB and lot size for every upcoming issue; move listed issues.
3. New mainboard price bands for the next ~3 weeks and new DRHP filings or SEBI approvals: add to `upcoming` or `pipeline`.
4. New views and takes; review `news_adj`.
5. Market figures (Nifty close and date, FII MTD and YTD, Brent, 10-year G-sec) and the five manual tests; market news.
6. Buybacks, rights issues, NCDs and OFS: refresh `others.json` exactly as the "Others" section below says (new rows, changed dates, drop rows closed more than 60 days ago, set its `updated_at`), then `python3 tools/make_others.py`. audit.py warns when others.json is more than 2 days old and fails on a row closed more than 60 days ago (added 31 Dec 2026, LESSONS L23).
7. Changes, log, `as_of`, `updated_at`; validate with `python3 -c "import json;json.load(open('data.json'))"`.

## Hourly monitor

Look only for items published after `updated_at`: listings; subscription or QIB changing by 2x or more, or a final-day close; new analyst views; new DRHP filings, SEBI approvals or price bands; RHP changes, withdrawals, SEBI actions, litigation, results, order wins, management news; sector news affecting a screened issue; Nifty moving 1% or more on the day, Brent crossing $75 or $90, a large FII swing, a G-sec move of 10 bp or more; a listed IPO moving 10% or more on news. If nothing is material: change nothing, publish nothing, send nothing. Otherwise update only the affected fields, add changes, and set the log entry to start with "Hourly:".

Never invent figures. Label intraday numbers as intraday. If a source fails, keep old values and say so in the log.

## Others: buyback, rights issue, NCD, OFS (others.json)
- Data file: `others.json` in the repo root, four lists: `buyback`, `rights`, `ncd`, `ofs`. Every row names its `source`.
- On the 5:30 pm full refresh: web-search for new or changed buybacks (record date, tender dates), rights issues (price, ratio, record/open/close/renunciation dates), NCD public issues (yield, rating, dates) and OFS (floor price, dates). Add new rows, fix changed ones, drop rows that closed more than 60 days ago. Set `updated_at`.
- Then run `python3 tools/make_others.py` to rebuild /buyback/, /rights-issue/, /ncd/, /ofs/, /subscription/ and the company pages, and commit.
- (2 Jan 2027, LESSONS L36:) compare price, size and dates in two sources for every row and name both in `source` (audit.py fails on a single source); store the size as the source states it, never worked out from the price; put the share count in each buyback and rights row's note when a source gives it: audit.py fails when price × shares differs from the size by more than 2%. On each refresh, recheck open buyback and NCD windows for early closure.
- Hourly runs don't need to touch others.json. The /subscription/ page reads data.json live, so it updates whenever `sub` changes.
- Neutral wording only; no buy/sell words; never GMP.
- Contact email shown on company pages: contact@ipoatlas.in (Zoho Mail group → Pritthish, Anirban, Subir). Operator: Sinha & Sinha Associates (set in tools/make_others.py and tools/chrome.py).
- After any data change, also run `python3 tools/make_more.py` (calculators, reports, reviews, brokers, registrars, anchor-investors, podcast). Reports, reviews and anchor unlocks read data.json live, so they stay current without edits.

## Lead managers and registrars (lead-managers.json)
- `lead-managers.json` maps each listed IPO's exact name (as in data.json `listed`) to `{"lm":[...book-running lead managers...],"reg":"registrar","src":"..."}`.
- When a new IPO lists, add its entry the same day: take the lead managers and registrar from the RHP cover page or a public IPO detail page. Use the short standard names already in the file (e.g. "Axis Capital", "IIFL Capital Services", "Kotak Mahindra Capital", "MUFG Intime India", "KFin Technologies").
- /lead-managers/ and the per-IPO pages read this file. After editing it, run `python3 tools/make_pages.py data.json` so each IPO page shows its lead managers and registrar.

## Freshness on bidding days (added 22 Dec)
- While any mainboard IPO is open for bidding, its subscription figure (`sub`, total times) counts as a material change: update it on EVERY hourly run from the exchange or a reliable live-subscription page, even if nothing else changed. Users compare it with other sites.
- Closing evening (added 30 Dec 2026, LESSONS L10): after the 5 pm close, every hourly run keeps looking for the closing figures until financials.json `d` [QIB, NII, Retail, Total] is filled from two sources that agree (exchange or two trackers), and sets `sub`/`qib` to them, with an updates.json item. If sources differ, store the pair that agrees and name the other value in the item. audit.py fails from 7 pm IST on the closing day if this is not done. (Tightened 31 Dec 2026, LESSONS L14:) the two sources must be the exchange or outlets/trackers from the Coverage list or major brokers (Chittorgarh, HDFC Sky, Upstox citing NSE, Business Standard), not two small trackers alone; and the closing figures can never be below any reading published earlier, because bids only add up. If a credible source shows a higher figure, recheck before storing. audit.py fails when `d` is below an earlier reading in updates.json. (Tightened again 31 Dec 2026, LESSONS L15:) the closing figure must be the exchanges' final count, read at 17:45 IST or later on the closing day (Chittorgarh's live report or BSE/NSE); store the time read as financials.json `d_at` (e.g. "2026-12-30T17:54+05:30"). A reading before 17:45 is only a "near close" item. audit.py fails if `d_at` is missing or before 17:45.
- Closing prices (added 30 Dec 2026): on a trading day, if any hourly run from 18:07 to 22:07 finds the listed prices still dated before that day's close, or carrying a reading time from that day (a last traded price, not the close), it refreshes them to the day's close per the Prices rule (second named source for any move over 25%). audit.py warns on every price older than the last NSE close (from 4 pm IST) and fails on prices more than 4 days older.
- Fill any missing `lot` (shares per lot) as soon as the price band is announced. Anjali LabTech's lot is 27 shares.

## Company analysis pages (js/analysis.js)
- Each calendar IPO's page (/ipo/<slug>/) shows members the full analysis, computed in the browser by `js/analysis.js` from `premium_data` id 'full'.
- Since Change 6 (31 Dec 2026) the Atlas score (14 power points) is computed only by `js/score2.js`, loaded by the IPO pages, premium.html and compare; `js/analysis.js` keeps the valuation verdict, analyst consensus and listing outlook. The 9-test `prev_rank` in the master data is an internal ranking only; never call the score "tests" on any page (LESSONS L16).
- Company names anywhere on the site should link to /ipo/<slug>/ (slug = lower-case, "&" → "and", non-alphanumerics → "-").

## Company study: timeline and financials (financials.json, js/study.js)
- `financials.json` maps each company's exact name to: `p` (period labels, newest first, e.g. "30-Sep-26,31-Mar-26,31-Mar-25"), and arrays in the same order: `R` TOTAL INCOME (revenue from operations + other income, as in the restated summary; use this same definition for every company), `P` profit after tax, `N` net worth, `B` total borrowing, `A` total assets (₹ crore, restated, from the RHP/DRHP); `t` timeline dates `{"O":open,"C":close,"A":allotment,"L":listing}` as "Dec 17 2026"; `d` final-day subscription [QIB, NII, Retail, Total]; `pe` peers [[name, P/E, RoNW%]].
- When a new IPO enters the calendar or the pipeline with a DRHP, add its entry the same day from the offer document's restated financials table. After bidding closes, add `d` and the allotment/listing dates.
- `js/study.js` draws the timeline, yearly table, ratios, charts, plain-language summary, health checks, subscription bars and peers on every /ipo/<slug>/ page. Rebuild pages with `python3 tools/make_pages.py data.json` after changes.

## Member Card, 3-free meter and referral wallet (launched 22 Dec 2026)
- Supabase: subscribers.card_no / card_paid / credit / unlimited; table analysis_views; site_config key 'paywall' = {"on":false,"free":3,"since":null}.
- RPCs: record_view(slug), issue_card(), my_referral() (returns credit, card_no), set_referrer (+₹5 to the referrer for a NEW user, max 20 friends), claim_free (first alert/pack free, then paid from wallet: alert ₹5, pack ₹9).
- Paywall is OFF until payments are live. To switch on: set paywall.on=true and paywall.since = the switch-on timestamp (everyone who joined before it keeps unlimited reading for life). ALSO gate premium.html the same way before switching on.
- When payments go live: Chai Pass ₹5 sets unlimited=true; Member Card is ₹15 A MONTH (changed 22 Dec): each paid month sets card_paid=true (issue_card() on the first), and adds credit +15. If cancelled and lapsed, set card_paid=false (card_no is kept). Voucher: ₹500 off once a year.
- Member Card voucher: ₹500 off any Sinha & Sinha service when the member quotes their Member No.

## Allotment & listing alert emails (22 Dec 2026)
- Supabase Edge Function `send-alerts` (source in supabase/functions/send-alerts). pg_cron job 'send-alerts-every-30-min' calls it.
- Reads alert_requests (kind 'allotment'); dates come from financials.json `t.A` (allotment) and `t.L` (listing). Allotment email from 6 pm IST on A; listing email from 8 am IST on L. Missed windows are skipped, never sent late.
- KEEP financials.json t.A and t.L accurate for every IPO on the calendar: alerts depend on them.
- Needs the RESEND_API_KEY secret in Supabase Edge Functions (the user adds it; never handle the key). Without it the function runs dry.
- Same function also emails the OWNER for each new service enquiry (reply-to = enquirer) and each new review awaiting approval, and sends a welcome email to members who joined in the last 3 days. Insert triggers on service_enquiries, site_reviews and subscribers call it instantly; the 30-minute cron is the backstop. Columns: notified_at, welcomed_at.

## Razorpay payments (22 Dec 2026, TEST MODE)
- Edge Function `pay` (source supabase/functions/pay): actions order (chai ₹5 / alert ₹5 / pack ₹9), subscribe (card ₹15/mo, founding ₹19/mo; plans auto-created and cached in site_config rzp_plans_test / rzp_plans_live), verify (HMAC check, then public.admin_grant, service-role only).
- Secrets RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are set by the user in Supabase. Test Key ID: rzp_test_UF5Xt3co6tpfTN (public).
- site_config 'payments' = {"live":false,"testers":[owner emails]}. In test mode only testers can pay. To go live: user swaps in rzp_live keys, then set payments.live=true and paywall.on=true with paywall.since=now (gate premium.html first).
- Renewals need the Razorpay webhook (subscription.charged) — see rzp-webhook function.
- "Payments are being set up" notices (22 Dec): .paynote on /join/ (make_more.py), a line in the IPO-page #jbox (make_pages.py) and under the homepage Founding strip (index.html). REMOVE all three when Razorpay goes live.
- GMP notice on the homepage is a popup (#gmppop), shown every time someone opens the website: once per browser session (sessionStorage ipoatlas_gmp_seen), so it does not repeat on every click back to the homepage. The FAQ and About fine print also cover GMP.

## FINAL PRICE LADDER (agreed 22 Dec 2026) — do not change without the owner
- Visitor free · Member free (3 full analyses, 1 free alert, 1 free Study Pack, ₹5-per-friend wallet).
- ☕ Chai Pass ₹5 once: unlimited analysis for life.
- 🎟️ Founding Pass ₹19/month or ₹190/year, locked for life (first 1,000): unlimited analysis, alerts, Study Packs, watchlist, compare 3, Excel, no ads, gold numbered Member Card. After 1,000: Atlas Pass ₹25/month or ₹249/year (pay function switches automatically).
- ⭐ Founding Plus ₹59/month: everything in Founding + ₹500 off one Sinha & Sinha service per paid year (member quotes Member No.).
- Pay as you go: ⚡ alert ₹5 · 📄 Study Pack ₹9.
- The ₹15 Member Card tier was REMOVED; the numbered card is free during launch and included in Founding/Plus.
- Pay function plan keys: founding, founding_y, plus (Razorpay plans cached in site_config rzp_plans_<mode>, "_atlas" suffix after 1,000).

## Device-adaptive layer (22 Dec 2026)
- chrome.DEVJS (inline, in every <head>) tags <html> with: touch (finger screens), phone (≤760px), lite (data saver, slow network, ≤2 GB RAM / ≤2 cores, or reduced motion), ios / android.
- chrome.DEVCSS (in every page, also copied into index.html and premium.html): no blur/mask on phones, 44px+ tap targets, 16px inputs (no iOS zoom), no hover lifts on touch, lite = no ticker animation (swipe instead).
- Homepage: below-the-fold sections use content-visibility:auto; supabase.js loads with defer and the auth block runs on DOMContentLoaded; the table-label MutationObserver is batched per frame; the ticker pulse uses transform/opacity, not box-shadow.
- Pages built by make_pages / make_others / make_more get this automatically; index.html and premium.html are hand-edited copies, so keep them in step.

## Owner dashboard & footfall (22 Dec 2026)
- https://ipoatlas.in/admin/ (noindex, robots Disallow, not linked). Email-code sign-in; every RPC re-checks private.is_owner(), so only the firm account (snsassociates845@gmail.com) sees data.
- Footfall: nav.js posts each page view to public.track() (only on ipoatlas.in; bots and the owner's browser skipped). Table page_views: path, ref_host, utm, device, random visitor id (localStorage ipoatlas_vid), session id. No cookies, no IP. Privacy policy has a "Visit counts" paragraph.
- RPCs: admin_stats(days), admin_members(search, limit), admin_member_update(uid, 'extend'|'cancel'|'unlimited_on'|'unlimited_off', days).
- Use ?utm_source=whatsapp (or instagram, telegram…) on shared links so the dashboard shows campaign sources.
- Search suggestions (.gsr): on phones (≤760px) .gs is position:static so the box anchors to the sticky .mbar, full width with 8px margins, max 70% screen height, scrolls inside. Same rule in chrome.py and index.html.

## SEO (22 Dec 2026)
- Hub pages built by make_pages.py every run (so the hourly update keeps them fresh): /upcoming-ipo/, /ipo-allotment-status/, /ipo-listing-performance/. They are in the sitemap and linked from the menu, footer, search and the bottom "Allotment" tab.
- Every IPO page: keyword titles ("date, price band, lot size, allotment status"), data-rich meta descriptions, a visible "quick answers" FAQ, Open Graph/Twitter tags with /og.png, and JSON-LD (BreadcrumbList, WebPage with dateModified, FAQPage). All static pages get OG + breadcrumb via chrome.page(). Homepage has canonical, OG, Organization + WebSite JSON-LD (hand-edited head: keep it).
- robots.txt is written by make_pages.py and must keep "Disallow: /admin/". llms.txt at the root describes the site for AI assistants.

## Automatic jobs (switched on 22 Dec 2026)
- NEW IPO ENRICHMENT (every hourly run, even if nothing else is material): for every company in data.json upcoming or pipeline that has no entry in financials.json, find its restated financials from the DRHP/RHP (public pages such as ipoguru.in, chittorgarh.com, anandrathi.com, indiaipo.in, company filings) and add an entry in the documented schema. For calendar IPOs also fill t (O, C, A, L) and, after bidding closes, d (final subscription QIB, NII, Retail, Total). Never estimate: leave a field out if no source gives it. Count this as a material change. (2 Jan 2027, LESSONS L39:) before leaving a series out because news sites disagree or only one gives it, open the draft or draft abridged prospectus on SEBI's site (sebi.gov.in/sebi_data/...; a search for the company's name with "sebi.gov.in DRHP" finds the PDF); the offer document counts alone.
- UPDATED DRAFTS AND ADDENDA (2 Jan 2027, LESSONS L37): the first hourly run of each day downloads SEBI's Filings > Public issues list (https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListing=yes&sid=3&ssid=15&smid=10) and, for any pipeline or calendar company with a new draft, updated draft or addendum, updates its financials, issue structure and note from that document, even if it already has an entry. Never show standalone and consolidated years side by side.
- DAILY PAGE REFRESH: run `python3 tools/make_pages.py data.json` at least once per day (the first hourly run of the day), even if nothing is material, so /ipos-this-week/ and the hub pages roll over to the new day and week.
- WHAT TO COMMIT after make_pages.py: everything it writes (ipo/, upcoming-ipo/, ipo-allotment-status/, ipo-listing-performance/, ipos-this-week/, sitemap.xml, robots.txt) plus financials.json and data.json. Use `git add -A` but never add full or premium data.
- Supabase Edge Function `digest` (source supabase/functions/digest), pg_cron 'digest-daily-post' (14:11 UTC = 7:41 pm IST daily) and 'digest-weekly-report' (Mon 03:11 UTC = 8:41 am IST). Daily: emails the owner a WhatsApp-ready post and auto-posts to Telegram once secrets TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID exist. Weekly: owner report from public.service_stats (service-role only).
- Weekly site health check: separate scheduled task (Sunday) — see its prompt.

## IndexNow (Bing instant indexing, 22 Dec 2026)
- Key file /cc41c4609c612b17639304c178c2caff.txt must stay at the site root.
- make_pages.py writes indexnow.json (pages changed by that run, from git status). Commit it with the other generated files.
- Supabase Edge Function `indexnow` (pg_cron 'indexnow-hourly', every hour at :20 UTC) submits new lists to api.indexnow.org; {"mode":"full"} submits the whole sitemap.

## Accuracy audit (added 23 Dec 2026)
- Run `python3 tools/audit.py` before every push. Exit code 1 = errors: fix them first. Review warnings.
- Every price band, lot size, date and registrar must agree across at least TWO independent sources (exchange notice / RHP first, then broker sites). A single site disagreeing is not enough to change data (Transline case: one site had ₹265–280/53; eight had ₹252–265/56).
- Splits and bonuses: when a listed IPO has a split or bonus, keep `cmp` as the actual traded price and add `adj` (shares now per IPO share, e.g. 10 for a 1:10 split, 2 for a 1:1 bonus) and `adj_note` (e.g. "after 1:10 split (25 Aug 2026)"). `ret` = (cmp × adj ÷ issue − 1) × 100, 1 decimal. The audit flags returns below −60% or above +300% without `adj`.
- Listing gain `lg` uses the NSE listing (opening) price.
- Verified with no split/bonus (23 Dec 2026): Annu Projects, Alpine Texworld, Turtlemint Fintech, AceVector. Avaada Electro's 20× jump is real (operations started FY25); growth rates skip a base year under 5% of the latest year.
- Calculation test: `tools/calctest.py` (Playwright, needs `python3 -m http.server 8765` running in the repo) drives the live calculators and app tools and compares every result with independent Python arithmetic (75 checks on 23 Dec 2026). Run it after any change to calculators/, app/ or js/study.js / js/compare.js. All must pass.

## Sales vs other income (added 23 Dec 2026)
- In financials.json, also record `O` = revenue from operations (sales) and `I` = total income (sales + other income), same order as `p`, ₹ crore; null where not published. Optional `oi` = one or two plain sentences on what the other income is (interest on deposits, investment gains, one-time gains such as selling a subsidiary or derecognising a liability). Only state a type when a source says it.
- `R` stays for backward compatibility, but must equal either `O` or `I` for each period (the audit checks this). Pages and the app compute other income = I − O, base ratios and growth on sales when sales are known for every full year, and flag other income above 10% of total income.
- Every NEW company (hourly enrichment) must get `O` and `I`. Back-fill listed companies when you touch them; the weekly check adds at least 10 a week, newest listings first.
- Done for all calendar and pipeline companies on 23 Dec 2026 (Flipkart has no published figures yet).

## Sourced public updates (updates.json, added 23 Dec 2026) — ALL IPOs
- Public file `updates.json` in the repo root: `{"updated_at": "...", "items": [{time, name, kind, text, src, url}]}`. `time` "YYYY-MM-DDTHH:MM+05:30"; `name` exactly as in data.json (or "Market"); `kind` one of Listing, Subscription, Price band, Dates, Filing (DRHP/SEBI approval), Allotment, Results, News, Correction; `text` 1–3 factual sentences in your own words; `src` the outlet or official page name; `url` the exact page used.
- EVERY run (hourly, 5:30 pm, on-demand) that records a material IPO event for any company also adds one item here. Always on: listing price (NSE listing/opening price; pre-open indicative price labelled as such), listing-day close, final subscription, price band and lot, dates, allotment finalised, DRHP filed / SEBI approval, withdrawal, RHP changes, results and material company news.
- Sources: official first (NSE/BSE notices and quote pages, SEBI, RHP/DRHP), then named outlets from the Coverage list. Never an item without `src` and `url`. If two sources disagree, report the official one, or say both values and both sources.
- Facts only: no GMP, no grey market, no buy/sell/apply words, no forecasts. Label intraday figures "indicative" or "intraday" with the time.
- Correct mistakes with a new `Correction` item; never silently edit an old one. Keep the 300 most recent items.
- After editing, run `python3 tools/make_pages.py data.json`: each /ipo/<slug>/ page shows the company's 12 latest items ("Latest updates"), and /ipo-news/ lists the newest 150 with sources. Commit updates.json with the pages.

## News moves the whole site and the app at once (added 23 Dec 2026, owner's standing rule)
When news changes an IPO's state, apply it EVERYWHERE in the same run, never in one place only:
1. **Master data** (artifact data.json): move the issue to its new list and status (pipeline → upcoming when the band is out; upcoming status Upcoming → Open → Closed, awaiting listing; → `listed` on listing day). On listing day move it at once with `issue` and `date`; leave `lg`, `cmp`, `ret` as null until the NSE listing price is confirmed, then fill them (pre-open indicative prices are NOT the listing price). Fill `sub`/`qib` and `financials.json` `d` and `t` as figures arrive.
2. **updates.json**: one sourced item (see "Sourced public updates").
3. **changes** and **log** in the master data.
4. **Rebuild and publish**: make_public → make_pages → make_others → make_more → make_pages again (for the IndexNow list); `tools/audit.py` must pass; commit and push. This refreshes the calendar, /upcoming-ipo/, /ipo-listing-performance/, /ipos-this-week/, /ipo-news/, /subscription/, the anchor calendar, the ticker and every /ipo/<slug>/ page.
5. **The app** (/app/) and the homepage read data.json and updates.json live (the app re-checks every 5 minutes), so step 4 updates them too. If app code changes, bump `V` in app/sw.js so installed copies refresh.
6. Every page and the app must cope with null `lg`/`cmp`/`ret` (shown as "Awaited"/"–", never NaN). Check one IPO page and the app view after a listing.
Do this on every run (hourly, 5:30 pm, on-demand) and whenever the owner reports news in chat.

## Prices are "as of", never "live" (23 Dec 2026)
- IPO Atlas has no licensed real-time feed. NSE charges for real-time or delayed display on a public website and, separately, an app; TradingView's free widgets do not carry NSE or BSE stocks (tested 23 Dec: "only available on TradingView"). Never scrape NSE/BSE or broker apps, and never use anyone's broker login.
- Every latest price shows its "as of" time and "not live", with a "check live price" link out. Keep `cmp`/`ret` fresh through the trading day on each run, and set them to the closing price on the 5:30 pm run.
- Revisit a licensed feed (via an NSE authorised data vendor, delayed first) once paid plans earn revenue.
- NSE symbols live in `symbols.json` (name exactly as in data.json → NSE symbol). On listing day add the new company's symbol (audit.py fails on a listed IPO with no entry, L27) (from the NSE listing circular or NSE's equity list) so its page links "live price on NSE ↗". For BSE-only companies store {"bse": "<scrip code>"} (e.g. NSE itself: 544937); the page then links "live price on BSE ↗" (bseindia.com/stock-share-price/x/y/<code>/).

## Company gists (about.json), added 23 Dec 2026
- Every calendar IPO should have an `about.json` entry before it opens: `gist` (one sentence: what the company does), `points` (3–5 short label/value lines: Business, Customers, Order book, Use of money, Watch), `issue` (fresh/OFS split), `mcap` (post-issue market cap at the upper band, Rs crore) and `src` (named sources and the check date).
- Facts only, from the RHP/DRHP as reported; neutral wording, no advice, no GMP. If a figure is IPO Atlas's own calculation, say so in `src`.
- Without an entry the Study Pack PDF builds a short summary from the financials automatically.

## Site navigation, updated 23 Dec 2026
- The top menu lives in `tools/chrome.py` (MENU_T). Top level: IPO ▾, Others ▾, All IPOs, ★ Full analysis, Calculators, Reports, Company ▾ (Services, user reviews, briefings, news are inside menus). Keep it short enough to fit on one line at 1280px.
- After changing the menu, rebuild (make_others, make_more, make_pages) and run `python3 tools/apply_menu.py`, which copies the menu onto static pages (index.html, premium.html) and keeps the homepage's own sign-in button.
- No link appears twice across the two bars. `js/nav.js` adds, on every page: the highlighted current section, a "My account" bar under the menu for signed-in users with personal links only (My news & dates, Watchlist, Applications, Portfolio, Study Packs, Membership; hidden on /my/ itself), "Recently viewed" IPOs in the search box, the phone tab bar (5th tab is ★ Analysis for members), a reading-progress bar and a back-to-top button.

## "Your plan" chip, added 23 Dec 2026 (replaced the full-width bar the same day)
- `js/nav.js` adds a small chip in the top menu (gold dot, plan name, "Upgrade"; "Plans" for guests). Clicking it opens a panel with the plan ladder (Guest, Free member, Chai Pass, Founding Pass, Founding Plus) with ticks for steps passed, the current plan highlighted, the recommended next plan marked "Best value", one button to it, and links to compare plans and the dashboard. Not shown on /join/, /admin/, /app/; Founding Plus members and the owner never see it. The chip shrinks, and is left out, rather than push the menu onto a second line (so the homepage, whose menu is full, uses its own Join/My account button).
- Stages come from the member's own `subscribers` row: guest, member, chai (`unlimited`), reserved (`founding_no`, no active pass), founding (active founding/founding_y), lapsed. If the row can't be read, signed-in users see nothing.
- For members the menu's "My dashboard" button is replaced by the chip; the "My account" bar's label links to the dashboard.
- Keep prices and wording in line with the Join page; change both together.

## Plans and limits (owner decision, 23 Dec 2026) — all plans billed monthly
| Plan | Price | What it includes |
|---|---|---|
| Free member | ₹0 | Watchlist; one free Study Pack (lifetime); full analysis free during launch, then 3 full analyses free |
| ☕ Chai Pass | ₹5/month (sub_plan `chai`) | Unlimited analysis only: no Study Packs, no alerts, no comparison |
| 🎟️ Founding Pass | ₹19/month, locked for the first 1,000 (then ₹25) | Unlimited analysis, IPO comparison, 5 Study Packs and 5 allotment alerts per calendar month (IST), dashboard incl. applications/portfolio, Member Card |
| ⭐ Founding Plus | ₹59/month | Unlimited analysis, comparison, Study Packs and alerts; ₹500 off any Sinha & Sinha service a year; priority replies |
- Pay-as-you-go for everyone: alert ₹5, Study Pack ₹9 (wallet or payment). Founding members use it once their 5 a month are used. No yearly plans.
- Enforced in Supabase: `private.tier()`, `public.my_quota()` (tier, compare, packs_left, alerts_left, free_pack), `public.claim_free()` (quota per IST month via `via='pass'`), `public.record_view()` (active chai/founding/plus unlock reading), watchlist insert open to all signed-in users. The pay function bills `chai` as a monthly subscription; `founding_y` is no longer offered.
- Compare (/compare/) is locked with an upgrade card unless `my_quota().compare` is true.
- When prices or limits change, update together: tools/make_more.py (Join page), tools/make_others.py (refund/delivery), js/nav.js (plan chip), js/join.js, js/my.js, js/compare.js, js/analysis.js, the SQL functions above and supabase/functions/pay.
- Update 23 Dec 2026 (evening): Visitors (not signed in) get basic access only: IPO calendar, live subscription and the complete study of every company. Calculators (/calculators/) and reports (/reports/) are blurred behind a "Join free" card (js/nav.js); comparison stays Founding-only. Free members get calculators and reports.
- The referral wallet works for every plan, including the Chai Pass: `public.wallet_plan(p_plan)` spends ₹5 for a month of Chai or ₹19 for a month of Founding (only once payments are open for that user).
- The ₹500 Founding Plus voucher is shown as a starred gold box on the Join page with "*Terms and conditions apply" linking to /refund/#voucher, where the 7 conditions are listed.

## Pay as you go (owner decision, 23 Dec 2026 evening, revised the same evening)
- ₹9 one time = 2 IPO picks. Picks can be made at purchase or later, within 30 days of payment; unused picks lapse. A pick is final (can't be changed); new IPOs need a new payment.
- Each pick unlocks that IPO's Study Pack, full analysis and allotment alert until the IPO lists (checked against premium_data 'full': calendar entry with listing date today or later or not yet set, or in the pipeline). An IPO that has already listed when picked: 30 days from the pick, no alert.
- It replaces the old ₹5 single alert and ₹9 single Study Pack. Founding Pass members use it once their 5 a month are used.
- Database: `payg_passes` (slots, pick_until), `payg_picks` (ipo_name, slug, listed_at_pick, picked_at); `private.ipo_unlisted()`, `private.pick_live()`, `private.add_pick()`, `private.grant_duo(uid, payment, a, b)`; RPCs `pick_duo(ipo)`, `buy_duo(a, b)` (wallet; only once payments are open for the user), `my_duo()` → {passes:[{pick_until,left}], picks:[{ipo,slug,picked_at,listed_at_pick,live}]}. `admin_grant` item `duo` takes ipo "A||B" (either may be empty). `record_view` and `claim_free` honour live picks.
- UI: Join page #payg (two optional pickers, ?duo=<slug> preselects, confirm before final picks), IPO pages ("Use a pick here" when picks remain, "₹9 · this + 1 more IPO" otherwise), dashboard Study Packs section, analysis paywall, plan panel, refund policy.

## Growth batch (23 Dec 2026, evening)
- **Launch offer**: full analysis free for everyone until 31 Jan 2027 (site_config paywall.launch_until). Members who joined before 23 Dec 2026 19:15 IST keep it for life. After that, 3 free analyses, then Chai/Founding/Plus or ₹9 picks.
- **Join page**: Free + Founding shown first; Visitor, Chai, Plus and ₹9 pay-as-you-go sit under "More options". Founding counter stays hidden until 200 spots are taken. Market reports open to visitors again; only calculators need a free account.
- **IPO pages**: WhatsApp / Telegram / copy-link share bar, About-the-company card from about.json, and a per-IPO share image at /og/ipo/<slug>.png (tools/og_images.py; only redrawn when its facts change; listed images show issue price, listing-day gain and sector, never a live price).
- **IPO Report Card**: now the headline block at the top of /reports/ (the old /ipo-report-card/ link redirects there). Share image built daily by make_pages from the listed tracker; headline = share of listed IPOs below issue price, month table, share image /og/report-card.png. Always show sample size and price date.
- **Guides** (/guides/): written in make_others.py (GUIDES list). Add new guides there; keep them factual, no tips, no GMP.
- **Calendar widget** (/widget/, /widget/calendar.html): reads /data.json; free for blogs with the credit line kept.
- **Owner dashboard**: Monday scorecard (admin_scorecard RPC; WhatsApp followers, events and notes typed in by the owner, saved via admin_week_note) and ready-to-post WhatsApp/Telegram messages built from today's calendar. Nothing is posted automatically.
- **Back / Forward pill** (js/nav.js, bottom-left on every page except /admin/ and /app/): remembers this tab's pages in sessionStorage and names the page Back goes to ("‹ Carlsberg India IPO"). Compare page also links to both IPO pages under the pickers.
- **Guides press reading list**: content/guides_news.json (topics → our pages + press links; peers list). Add only links you have opened; title as published, outlet, date, one line in our own words. Peer quotes only with the person's written consent; until then the page shows "Coming soon" cards and an invite. Rebuild with tools/make_others.py.
- **Terms consent** (js/nav.js, TV = 1): signed-in members see a one-time "Before you continue" pop-up until they tick and accept the Disclaimer, Terms and Privacy policy; stored in subscribers.terms_version / terms_accepted_at and logged in terms_consents with the login email, date, time and device (RPCs my_terms, accept_terms; owner views: admin_members terms columns, admin_consents → "Download consent log" on /admin/). The homepage sign-in form has a required tick box that records consent automatically after sign-in. If the Disclaimer or Terms change materially, raise TV to 2 so everyone accepts again.

- **Price change (23 Dec 2026, 21:20)**: Founding Pass ₹49/month (first 1,000; then ₹69/month as Atlas Pass), Founding Plus ₹99/month. Chai ₹5 and pay-as-you-go ₹9 unchanged. Wallet pays ₹49 for a Founding month. Earlier ₹19/₹25/₹59 figures in this file are superseded.
- **Early bird (23 Dec 2026, 21:25)**: no "for life" or "first 1,000" anywhere. Founding Pass is ₹49/month as an early-bird price for subscriptions started by 31 Mar 2027 (IST); from 1 Apr 2027 new subscriptions bill ₹69/month (pay function switches by date, EARLY_BIRD_END). The 1,000-spot counter is replaced by an early-bird countdown on the Join page. Only exception kept: members who joined before 23 Dec 2026 were promised unlimited reading.
- **Press feed** (content/press_feed.json): homepage "In the press" runner and "From the press" cards on /ipo-news/, /subscription/, /ipo-listing-performance/, /ipo-allotment-status/, /reviews/, /anchor-investors/, /brokers/, /upcoming-ipo/, /reports/ (js/nav.js reads the file live; tags pick the items). Refreshed twice a day (11:23 and 19:23 IST) by the scheduled task "IPO Atlas: press reading list refresh". Publisher URLs only, headline as published, one line in our own words, no GMP figures, no views of our own. NDTV Profit and BusinessLine pages are blocked for direct fetching here; use search results only, never work around a block.
- **Telegram channel**: https://t.me/ipoatlasin (created 23 Dec 2026). Linked in every footer, on the Join page, in the owner dashboard (ready-to-post messages) and as sameAs in page structured data.
- **Autopay (24 Dec 2026)**: Chai, Founding and Founding Plus are monthly Razorpay Subscriptions (UPI Autopay, card or netbanking e-mandate; pre-debit notice from the bank/UPI app). Pay as you go (₹9) stays one-time. subscribers.autopay_status = active / halted / cancelled / paused, kept by rzp-webhook (subscription.* events) and the pay function. Members turn it off from My account → Membership ("Turn off Autopay" → pay {action:"cancel"}, stops at the end of the paid month; works even while payments are not live). Razorpay dashboard must have Subscriptions enabled and the webhook must send subscription.activated, charged, halted, pending, paused, resumed, cancelled and completed as well as payment.authorized and payment.captured.

## Firm email (24 Dec 2026)
- Zoho Mail Free on ipoatlas.in: users pritthish@, anirban@, subir@; group contact@ (anyone can send; delivers to all three).
- DNS at Hostinger: MX mx/mx2/mx3.zoho.in (10/20/50), SPF TXT @ "v=spf1 include:zohomail.in ~all", DKIM TXT zmail._domainkey, DMARC TXT _dmarc p=none (reports to pritthish@). Never add a second SPF or DMARC record; edit the existing one.
- Keep Resend records (resend._domainkey, send, rsend) and GitHub records (4 A records, www CNAME) untouched.
- Public contact everywhere = contact@ipoatlas.in. The owner/admin login stays snsassociates845@gmail.com (private.is_owner) — do not change that.
- Footer (24 Dec 2026): every public page, including all /ipo/ pages (make_pages.py FTBLOCK = homepage ftcss + chrome.FOOT) and premium.html, uses the same full footer. Don't reintroduce the short one-line footer.
- Member menu (24 Dec 2026): when the member bar shows, the top "My dashboard" button (.mbar.hasmb .join.mem) and the homepage "My account" button (#signin, kept in the page because index.html reads its text) are hidden; the gold tag in the member bar is the one dashboard link. Never put display:...!important on .join, or the hide stops working and the menu overlaps.
- Firm logo (24 Dec 2026): Sinha & Sinha Associates S/S logo as vector files in /assets/ (ss-logo.svg navy+gold, ss-logo-light.svg for dark backgrounds, ss-mark.svg monogram only). Used in every footer (light), About intro (#firm) and Services #firm card. The IPO Atlas wordmark stays the site brand; the firm logo appears only where the firm is named.
- firm@ipoatlas.in is the contact for professional services only (Services #firm card and the enquiry box). Everything else uses contact@ipoatlas.in.
- Homepage (24 Dec 2026): the boxed "Educational scores only" notice sits right under the hero intro paragraph, above the buttons (same text and style as premium.html). The member plan pill in nav.js uses class "nplan"; never use class "plan" in nav.js, because the homepage scoreboard (#teaser) is a .plan element and was being removed.
- Typography (24 Dec 2026): all body text (body, .sdisc boxes, .small notes) is justified with automatic hyphenation (chrome.NAVCSS for generated pages; <style id="justify"> in index.html and premium.html). Menus, the member bar and the footer stay left-aligned. Any element with its own text-align (e.g. centred headings or buttons) keeps it.

## Payments live (27 Dec 2026)
- Razorpay live keys in Supabase secrets; site_config payments.live = true (testers list kept). Live webhook → rzp-webhook (10 events), secret re-synced 27 Dec 00:38 IST and verified with a live ₹9 payment (webhook 200, recorded by the webhook itself).
- All "Payments are being set up / open soon" notices removed (Join page, homepage strip, IPO-page join box, menu note, toasts). Don't reintroduce them.
- rzp-webhook v8: trims the secret and logs only the secret length on a mismatch. A proposed API-verified fallback (/home/claude/rzp-webhook-proposed.ts) was blocked by auto mode and needs the user's explicit approval before deploying.
- Test payments on the firm account: ₹49 Founding (Autopay then turned off; access to 27 Jan 2027) and ₹9 pay-as-you-go.

## Log book (27 Dec 2026)
- Every change to IPO Atlas gets a row in the log book Sheet: https://claude.ai/artifact/RGyDe8AxUi8ijXGm1rcBgm (columns: #, Date, Area, What was done, Status, Notes). Status is one of Done, In progress, Pending (you), On hold. When a pending item is finished, change its status rather than adding a duplicate.
- The log book has two sheets: "Log" for work done in chat sessions, and "Scheduled tasks" for automatic runs (columns #, Date, Task, What was done, Status Done/Failed/Pending (you), Notes). Scheduled tasks write only to "Scheduled tasks".

## 29 Dec 2026 menu and member pages
- Top menu order: ⌂ Home, About us, IPO, Others, ★ IPO Analysis (Full analysis + All IPOs + Compare + Reviews), Calculators, Reports, Learn (Soon). Then search, then the nav.js "who" chip: "Sign in" for visitors, "Signed in as <first name>" for members (links to /my/profile/). The old .join button is hidden by .mbar.haswho.
- Member bar (second header) shows only on /my/ pages. Profile at /my/profile/ (js/profile.js, table public.profiles with own-row RLS).
- Homepage loads analysis.js and shows real scores to signed-in members. After a payment, join.js clears the cached plan and reloads pages that showed locks.
- /learn/ is "Available soon".
- Signed-in members: "Signed in as <name> ▾" opens a dropdown (My profile, My dashboard, Your plan + upgrade, Sign out); the current page has a ● bullet. The plan/upgrade chip shows only for visitors; members see their plan inside the dropdown.
- "Keep me signed in on this device" (sign-in box and reviews page): unticked stores ia_keep=0 plus a session cookie ia_live; nav.js signs the member out on the next visit after the browser is closed.
- /my/ member bar: "My dashboard" is a normal tab (no separate Dashboard tab); the active tab lights up, including #news/#watch etc.
- Name chip: full name (first + last) once the profile is saved; the email otherwise.
- Dashboard: /my/ shows a brief card per section; each section has its own page (/my/news/, /my/watchlist/, /my/applications/, /my/portfolio/, /my/membership/, /my/study-packs/) via <div id="my" data-tab="...">. Old /my/#watch style links redirect.
- Website errors are reported by nav.js to public.site_errors (insert-only, no personal data) for the "Bugs" sheet. Log book now also has "Members" (private member records) and "Bugs" sheets.

## 29 Dec 2026 new look (deep teal and coral) is LIVE
- All colours and type live in ONE file: css/theme.css (change :root values to restyle the site). tools/apply_menu.py adds it to every page twice (end of <head> and end of <body>, so it wins over page styles). Bump THEME_V in tools/chrome.py when theme.css changes; every page generator (make_pages, make_more, make_others) and apply_menu add the theme through chrome.themed(). Always run apply_menu.py after building pages.
- Fonts: Newsreader (headings) + IBM Plex Sans (text). No decorative emojis in UI text (keep ✓ ✗ ★ ☰ ❚ ↗).
- Homepage hero: live news headline + "This week on the IPO calendar" strip built from data.json (script in index.html before analysis.js). Old scoreboard (#teaser) removed; members still see real scores in the unlocked analysis table.
- Design reference canvas: https://claude.ai/artifact/BjAYHAD6jMwEXeMyXDKy7C ; project doc claude/redesign-wine-and-pearl.md.
- Body paragraphs stay justified (owner's request).

## Dates: NSE holidays and stored timetables
- `holidays.json` holds NSE trading holidays from the NSE circular; `tools/make_when.py` turns it into `js/when.js`, used by every page. Add each new year's list from the NSE circular (December) and rerun `python3 tools/make_when.py`.
- Never work out a date by counting calendar days around a holiday. Allotment, refund and listing dates are trading days (T+1, T+2, T+3 from close). Anchor bidding is the trading day before opening unless the exchange circular says otherwise.
- Store the real dates in `financials.json` → `t`: `anc` (anchor bidding, from the anchor allocation circular or news citing it), `O`, `C`, `A` (basis of allotment), `L`. Anchor lock-ins run 30 and 90 days from `A`. The audit fails if any stored date falls on a weekend or NSE holiday.

## Plans
- `content/plans.json` is the one plan list. The homepage plan cards are built from it by `tools/apply_menu.py`; the audit fails if the Join page or the homepage disagree with it. Change plans there first, then the Join page (`tools/make_more.py`).

## Ratio method (one basis for every IPO; matches the glossary on the scores page)
- `pe` = post-issue market cap at the upper band ÷ latest full-year PAT (restated). If you quote pre-issue EPS P/E from the RHP, put it in `note` as well, labelled "pre-issue".
- `pb` = post-issue market cap ÷ (latest reported net worth + fresh issue amount).
- `roe` = latest full-year PAT ÷ closing net worth of that year.
- `growth` = year-on-year PAT growth for the latest full year; `sales`/`pat` = that year's figures.
- Before publishing, run `python3 tools/factcheck.py <full data.json>`; it must report 0 items (it checks these against financials.json and the retail lot minimum).
- factcheck.py also fails when `market.nifty_date` is more than 2 trading days old, or when the "Index trend" read does not name that same date (added 30 Dec 2026: the Nifty figure was moved to 29 Dec but the five reads still described 24 Dec). Whenever you change any market figure, rewrite all five `market.manual` reads and their `v` scores the same run.

## Dobbie and the three-tier rule (owner's instruction, 30 Dec 2026)

**Owner's standard for every problem (2 Jan 2027, word for word in spirit): do not just report.** Identify the problem,
find the root cause, fix it, re-run what failed, add the lesson and a check so it is caught next time (LESSONS.md), and
only then report: what was wrong, what was learnt, that it is fixed. A failed run is re-run after the fix, not left for
the owner. Only a decision that is his (money, plans, legal text, payments) or a step that needs his own hands goes to
the Owner desk, with the exact steps.
IPO Atlas is run by **Dobbie**, the set of scheduled tasks whose names start with "Dobbie:".
1. **Dobbie manages the site**: news, prices, dates, analysis, pages, checks and fixes.
2. **Claude (the "Dobbie manager" task) manages Dobbie's work**: reviews every change Dobbie made, re-checks figures against sources, corrects mistakes, and keeps Dobbie's instructions right.
3. **The owner is told only when something needs the owner's attention.** Dobbie never messages the owner; it records anything that needs the owner as "Needs owner" on the Bugs sheet, and the manager decides and tells the owner. (Exception: if the site is down or a publish has broken pages and cannot be fixed, the Dobbie task may message the owner directly.)

### Quality standard: no errors
This is an educational site; students and first-time investors learn from it. Every word and figure must be accurate, crisp, true and current. Word by word:
- **Accurate**: every figure from a named source; issue facts (price band, lot, dates, registrar, subscription, listing) agree in two independent sources, exchange notice or RHP first; ratios follow the Ratio method; every price dated (cmp_at).
- **True**: say only what the sources show. No guesses presented as facts, no invented quotes, no GMP, no buy/sell/apply advice, nothing that makes IPO Atlas sound SEBI-registered.
- **Crisp**: plain English a student can follow; short sentences; explain a term the first time it appears; no padding.
- **Current**: nothing out of date is shown as current: prices refreshed every trading day, market reads within 2 trading days, wording that the calendar has overtaken fixed the same hour, news older than 7 days moved to Learnings.
- **Checked before it goes live**: audit.py 0 errors, factcheck.py 0 items, explaincheck.js 0 problems, qa.py clean, before every push. When unsure, leave the old (dated) figure and log it rather than publish a doubtful one.
- **Corrected fast**: any error found is fixed in the master data, the members' data and the site in the same run, and logged on the Bugs sheet.

## Explainers: what it is, how it is worked out, why it matters (30 Dec 2026, owner's "Change 5")
- Every ratio and test on IPO pages has an explainer: tap a price tile, each of the 14 power points, the Atlas score and the listing outlook, or a ratio name in the yearly table. Each shows (1) what it is, (2) the formula plus the company's own figures, (3) why it matters in general and for this IPO.
- Definitions live in `content/metrics.json` (one source for the site, the guide /guides/ipo-ratios-explained/ and the checks). After editing it run `python3 tools/make_explain.py` (writes js/explain.js and the guide). Thresholds there must match js/analysis.js and premium.html.
- Worked figures are built in js/analysis.js (`WK`) and js/study.js (`SWK`) from data.json and financials.json. Each recomputes the number on screen from the stored inputs; if they disagree the panel shows the definition only.
- Before every push run `node tools/explaincheck.js <full data.json>`; it must report 0 problems. A problem means the stored inputs do not reproduce a figure on the page (for example PAT stored as 70 while P/E was worked from 70.28). Fix the data from the offer document; never loosen the check.
- Store offer-document figures in financials.json and the upcoming row (pat, sales) at the precision the source gives (2 decimals in ₹ crore), so every worked line can be reproduced by a reader with a calculator.
- `market.gsec` and `market.gsec_date` (10-year G-sec) feed justified P/B and earnings yield; refresh them at least weekly from a named source.

## Learning from mistakes (owner, 30 Dec 2026): read LESSONS.md before every run
- LESSONS.md holds every mistake found so far, its root cause, the check that now catches it, and nine principles (P1 to P9). Apply the principles to new situations, not only to the listed cases.
- Whenever Dobbie or the manager finds an error: fix it from the primary source, find the root cause, add a permanent automated check (and prove it fails on the old data), sweep every company for the same kind of mistake, write the lesson in LESSONS.md, and log it. Never loosen a check to make it pass.
- Checks before every push: `python3 tools/audit.py` (0 errors), `python3 tools/factcheck.py <full data.json>` (0 items), `node tools/explaincheck.js <full data.json>` (0 problems), `python3 tools/qa.py --quick` (clean).
- factcheck.py tolerances are display rounding only. It also checks P/B, that peer P/E is the median of the offer-document peers with a "Median of N RHP peers" label, and that the 10-year G-sec (market.gsec, market.gsec_date) is no more than 2 trading days old. Refresh the G-sec from a named source with the first hourly run from 18:07 on each trading day (the government bond market closes at 5 pm, so the 4:07 pm run only has the previous close); store the closing yield and its date. factcheck.py also fails when any market.manual read names dates and none is within 2 trading days (LESSONS L11): rewrite all five reads with the day's facts.
- Demand test: neutral (0.5) until bidding opens; from the first exchange figure onwards it is scored from live subscription data, so scores update every hourly run through the bidding days. Never leave a stale subscription figure in place during bidding hours.
- Research and improve: when a rule, method or source may have changed (a SEBI circular, an exchange timetable, a definition), research it from the primary source, update the rule with the source named, and log it. The weekly research run also reads LESSONS.md for any kind of mistake that has happened twice and proposes a stronger check.

## Learn page: "Learning from the press" (30 Dec 2026)
- The Learn page shows the 4 newest press articles as pointer cards, then every stored article in topic tabs (js/nav.js, from content/press_feed.json).
- Every item in press_feed.json must have a `topic`: trends (the bigger picture), rules (rules and regulators), apply (applying and allotment), issues (new issues explained), demand (demand and anchor books), listing (listing day and after), views (what analysts said). Pick the one that best fits what a reader learns from the article. audit.py fails on a missing or unknown topic, a duplicate link, or a missing title, outlet, link or 'why'.
- Keep at most 60 items; when trimming, drop the oldest news-of-the-day items first and keep articles that explain how things work (rules, applying, trends).

## Guides batch (Dobbie weekly research, 30 Dec 2026)
- New guides /guides/ipo-allotment-refund-listing-timeline/ (T+1, T+2, T+3 with SEBI cut-off times) and /guides/retail-vs-hni-quota/ (categories, cut-off price, allotment). Both load js/guides.js (live examples from data.json); its next-trading-day helper now uses the NSE holiday list in js/when.js (IA.addTD). Bump ?v= on js/guides.js in make_others.py when it changes.
- Every guide carries Article JSON-LD and a visible "Facts last checked" date from GREVIEWED in make_others.py. Change a guide's date only after rechecking its facts against the sources named in it.

## Brand and logo (set 30 Dec 2026 by the owner — do not change)
- The logo is the banded globe mark with the "IPOatlas" wordmark (IPO in Plex SemiBold, atlas in Plex Regular), in Teal #0E7C86 / dark teal #0A5F67 with one Coral #F2725E band; wordmark Deep Sea #0E3B40, or white on dark backgrounds.
- All logo files live in brand/ and the site icons at the root (favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og.png, manifest.webmanifest). Rebuild them only with `python3 tools/make_brand.py --png`; never hand-edit, recolour, stretch or re-letter them.
- Header logo size: mark 38px / wordmark 23px on desktop, 32/19 on phones, 28/15–26/14 on very small phones. It must never wrap the menu onto a second line: check at 1366, 390 and 360 px wide after any header change.
- Sharing images for IPO pages (og/ipo/*.png) come from tools/og_images.py and must carry the white logo.
- Any change to the logo itself needs the owner's approval.

## IPO page v2, issue facts and the Atlas score (Change 6, set 31 Dec 2026 with the owner)
**The page.** Every /ipo/<slug>/ page is built by tools/make_pages.py and drawn by js/ipo2.js (style css/ipo2.css): key-fact tiles, "The IPO in 60 seconds", a jump bar and chapters (Dates, The issue, Demand with the demand meter, Anchors, Use of money, Financials with the full study one tap away, Score for members, Views, Sector, Notes, More). A chapter appears only when its data exists. Every box opens a plain-words sheet (one line a child can follow, the working as a table, why it matters). Never hand-edit pages; change the data or the scripts.

**issues.json (offer-document issue facts), one entry per IPO.**
- As soon as the RHP and price band are out: `fv`, `price` (upper band), `fresh` {sh, cr} or null, `ofs` {sh, cr, sellers [[name, Promoter/Other, shares, ₹ cr]]}, `pre_sh`, `post_sh` (exact counts from two sources, e.g. HDFC Sky and Chittorgarh/m.Stock), `res` [[anchor|qib|bnii|snii|retail|emp, shares]], `max_allottees`, `obj` [[plain-words use, ₹ cr or null]] (labels read after "for", e.g. "Capital spending on …", "Repaying part of …"), `prom` {pre, post}, `kpi` {p, roce, ebitda_m} as stated in the RHP, `ocf` {p, v, src} (latest full-year operating cash flow), `top10` {p, v, top1, src} (top-10 customers' share), `lm`, `reg`, `src`. Add EBITDA as `E` in financials.json, aligned with `p`.
- After the anchor day: `anchor` {date, cr, sh, cat [[Mutual funds|Insurance companies|AIFs|Foreign portfolio investors|NBFCs|…, ₹ cr]], list [[name, shares, ₹ cr]]}; `anchor: null` when the issue has no anchor book.
- After the close, at 17:45 IST or later: `sub` {at, apps, cat [[key, times, shares offered, shares bid]], nii [times, offered, bid], total [times, offered, bid], days [[label, QIB, NII, retail, total]]}; it must equal financials.json `d` and data.json `sub` (LESSONS L15).
- `views_ext` [[house, Apply|May apply|Neutral|Avoid|Not rated]]: ratings as listed by trackers (shown to everyone, owner's decision 31 Dec 2026). Our own read notes stay in the full data `views` (members).
- Checks before publishing: `python3 tools/issuecheck.py` (sums, shares × price, promoter dilution, day-wise never falls, final = day 3) and `node tools/explaincheck.js <full data.json>`; audit.py runs issuecheck too. A figure that fails is fixed from the source, never forced.

**The Atlas score.** 14 power points in 4 groups of 25 (business strength, safety, price, demand and backing), computed only by js/score2.js and used by the IPO pages, premium.html and compare. The word is "power points" (owner, 31 Dec 2026); never "tests". Zero-points and ten-points are set in js/score2.js and described in content/metrics.json (pp_*); change them only with the owner's approval and together. A missing figure scores a neutral 5 and says so; fill `ocf`, `top10`, `kpi` and the anchor book so fewer points are neutral.

## Score before listing (owner, 2 Jan 2027)

- When an IPO moves from upcoming to listed, its Atlas score is frozen from the last pre-listing data with
  `tools/freeze_score.py --old OLD --new NEW` and stored on the listed row as `pre: {score, band, on, m:"14pp"}`.
  It is worked out once and never recomputed, even if financials or the method change later.
- The home table shows it in the Atlas score column as "<score> · <band>, before listing" beside the listing result.
  Members see the number; visitors see the Members lock, as for current IPOs. `pre` is members' data: make_public.py
  drops it and keeps only `pre_on` (the date).
- IPOs that listed before 31 Dec 2026 (when the 14-power-point score began) have no frozen score and read "listed before
  the score began". Never backfill them: their detailed issue data (issues.json) was never collected, so a score worked
  out now would not be the score they had.
- publish_gate.py step 2b fails when a newly listed IPO has no `pre`.

## Home page v2 and ratio naming (31 Dec 2026, owner-approved)
- The home page's main block (headline, IPO journey board, "This fortnight's IPOs" table, 6-month scoreboard, market score, "Learn one thing in 60 seconds", tasks, promises) is built by `tools/make_home.py` from `tools/home_body.tpl` between `<!--home2-->` and `<!--/home2-->` in index.html. `make_pages.py` runs it at the end of every build, so never edit that block by hand.
- Its data: data.json (upcoming, listed, pipeline, free_sample market readings), financials.json (`d` final subscription, `t.A` allotment date), issues.json and each built IPO page (company value). The P/E is the same figure as the IPO page tile (company value ÷ latest full-year profit). Bidding / allotment / listing stages are worked out in the reader's browser in IST from the stored dates.
- The plans section, FAQ, sign-in box and GMP note on index.html are still hand-kept; plan cards still come from content/plans.json via apply_menu.py.
- **Ratio rule (owner):** every worked calculation's final row names the ratio, e.g. "Value ÷ profit = P/E ratio", "Borrowing ÷ net worth = debt to equity". audit.py fails on a result row with "÷" and no " = <name>" in js/ipo2.js or js/analysis.js. Follow the same rule in study.js, make_explain.py examples and power-point working (score2.js adds the name).
- **Launch offer (owner, 31 Dec 2026):** members who joined before 23 Dec 2026 19:15 IST: free for life; joined 23–31 Dec 2026: free until **31 Mar 2027**; joining from 1 Jan 2027: free until **31 Jan 2027**. Enforced by record_view() from site_config paywall (since, early_before = 2027-01-01, launch_until_early = 31 Mar, launch_until = 31 Jan); record_view returns each member's own launch_until, which analysis.js shows. The ₹49 early-bird price for members who join by 31 Mar 2027 is unchanged.

## Dobbie's operating checklist (owner, 31 Dec 2026): read this first, every run
Owner's words: "No compromise on any updates, checks, audits of any kind, figure or news or anything else. Presentation of data and data accuracy with educational value should be of top priority."

**A. Before EVERY push (all must be clean; never loosen a check to pass)**
0. (2 Jan 2027, AUTOMATION.md, LESSONS L30) Follow the run steps in AUTOMATION.md section 2: preflight, take the lock, record provenance (prov.json) for every changed figure, then `python3 tools/publish_gate.py --old <OLD full data.json> --new <NEW full data.json> --prov <prov.json>` runs items 1-5 below plus the change gate and the calculator tests in one go. Only `PUBLISH GATE: PASS` allows a push. High-stakes changes (listing price, final subscription, new band, lot or dates, new SEBI approval) also need the independent check in AUTOMATION.md section 2, step 7.
1. `python3 tools/audit.py` → 0 errors (includes issuecheck, retired wording, ratio-name rule, listing-gain wording, L15 closing-time rule).
2. `python3 tools/factcheck.py <full data.json>` → 0 items.
3. `python3 tools/issuecheck.py` → 0 problems; `node tools/explaincheck.js <full data.json>` → 0 problems.
4. With `python3 -m http.server 8765` running: `python3 tools/qa.py --quick` → 0 problems.
5. `python3 tools/sweep.py` → 0 problems: opens every IPO page on a phone, taps every key-fact and health tile, and cross-checks every home-page row and lesson against that company's own page. Run `--home` alone only on a run that changed nothing but prices.
If anything fails: fix the source data (also in the private artifact and Supabase so the next run does not undo it), rebuild, re-run everything. If you cannot make it clean, publish nothing and put it on the Bugs sheet.

**B. An IPO's life: what Dobbie fills, and when (two independent sources for every figure; RHP or exchange first)**
| Stage | Where | What |
|---|---|---|
| DRHP filed / SEBI approved | data.json pipeline, financials.json | stage + date + source; restated financials (p, R or O, P, N, B, A, E) only when two sources agree; leave a series out rather than guess (the page explains it) |
| Price band / RHP | data.json upcoming, financials.json t, issues.json, lead-managers.json, about.json | band, lot, dates (t.O, t.C, t.A, t.L, t.anc), registrar, lead managers; issues.json fv, price, fresh, ofs (+ sellers), pre_sh, post_sh, res, max_allottees, obj, prom, kpi (p, roce, ebitda_m), ocf, top10, lm, reg, src |
| Anchor day | issues.json anchor | date, ₹ cr, shares, categories, full list (sums must match) |
| Bidding days | data.json sub, updates.json | intraday readings labelled with the time ("so far") |
| Close (17:45 IST or later) | financials.json d + d_at, issues.json sub, data.json sub | exchanges' final count; apps; day-wise; never earlier than 17:45 (L15) |
| Before listing | issues.json views_ext | brokerage ratings as listed by trackers |
| Listing day and after | data.json listed | issue, lg (NSE opening price, L18), cmp with cmp_at, ret |
The home page, journey board and lessons update themselves from these files on every `make_pages.py` run; never hand-edit the `<!--home2-->` block.

**C. Presentation standard (every page, every figure)**
- Plain words a school student can follow; short sentences; left-aligned text; amounts in ₹ (₹ cr, ₹ lakh), never "INR" or "Rs" in visible text.
- Every number carries its time and source ("as of 30 Dec close", "read 17:54", "RHP"). Intraday figures are labelled intraday / "so far".
- Never show NaN, undefined, Infinity, a blank where a number should be, or a figure you could not confirm. Missing data gets a plain note ("we publish it once checked sources agree"), never a guess (L19).
- Every ratio or figure a reader can tap explains: what it is, how it is worked out with this company's own numbers in a small table, and why it matters. The final row names the ratio ("Value ÷ profit = P/E ratio").
- One definition per figure, everywhere: P/E = company value at the upper band (post-issue shares) ÷ latest full-year profit; listing gain = NSE opening price vs issue price; return = latest close vs issue price; demand = exchanges' final count; allotment chance = "at least about 1 in (retail times subscribed)".
- No GMP, no tips, no buy/sell/apply advice; IPO Atlas is not SEBI-registered.

**D. Educational value**: when you add or change a figure, ask "would a first-time investor understand what this number means and why it matters?" If not, add or fix its explainer (content/metrics.json via tools/make_explain.py, or the sheet in js/ipo2.js) before publishing.

**E. Learning loop**: every error, whoever finds it, gets: fix from the primary source, root cause, a permanent automated check proven on the old data, a sweep of every company and page for the same kind of mistake, a LESSONS.md entry, a Log row. The same kind of mistake twice means a stronger check and a tighter rule.
