# IPO Atlas automation: how the site runs itself (set up 2 Jan 2027)

Owner's instruction, 2 Jan 2027: "Things need to work on their own through Claude and Dobbie and reach me only when
necessary. Data pulled from verified sites as soon as it is published, verified and checked for authenticity, every
calculation checked, news updated and the important items highlighted. Built ironclad, once and for all."

Every task reads this file together with UPDATE_RULES.md and LESSONS.md before it starts.

## 1. What went wrong before, and what now stops it

| Kind of mistake (lessons) | Why it kept happening | What now stops it |
|---|---|---|
| Stale prices and market figures (L3, L6, L8, L11, L22, L27, L29) | Figures were read off web pages whose copy could be hours old or undated | **Change gate**: a changed figure is refused unless each source's own date label carries the stored date, was read within 36 hours, and (for one-page prices) shows a previous close equal to ours |
| Figures from one weak or wrong page (L14, L15, L24, L25; NSE price 1 Jan) | A run could publish a figure with one source and nothing recorded | **Provenance**: every changed figure is stored with its sources (web address, time read, the page's own date label). No record, no publish |
| Missed filings and approvals (L21, L28; seven missed on 1 Jan) | Runs searched the news instead of reading SEBI's own weekly list | SEBI register check (L28) plus, once sebi.gov.in is allowed, a script that reads SEBI's report itself |
| A job nobody owned (L23), the 5:23 pm task unable to publish (Bug #23) | Tasks were set up in different places with different permissions | **Preflight**: every run checks push access first; all tasks live in the IPO Atlas project |
| Two tasks editing the data at once (1 Jan: 17:07 and 17:23 runs) | No lock | **Lock**: one run edits the master data at a time (Supabase `run_lock`) |
| Checks run one by one; a filtered command hid a failure (L23) | Each task ran its own list | **Publish gate**: one command runs every check and gives one PASS or FAIL |
| Wording and page slips (L9, L13, L16, L18, L20, L26) | Caught by sweeps after publishing | Same checks, now inside the gate before every push (qa, sweep, calculators) |

## 2. The run, step by step (every task that changes data)

1. **Preflight.** `git push --dry-run`. If refused: publish nothing to the site, put one "Needs owner" row on the Bugs
   sheet (only if no open row says the same), stop.
2. **Take the lock** (Supabase, project ykxbypjgkrcfuddtkwks):
   ```sql
   with l as (update public.run_lock set holder='<task name> <YYYY-MM-DD HH:MM>', since=now(), note='<job>'
              where id='master' and (holder is null or since < now() - interval '25 minutes') returning holder)
   select coalesce((select holder from l), 'BUSY') as got;
   ```
   `BUSY` means another run is editing: wait 2 minutes and try again, up to 5 times; then stop and log "skipped, lock busy".
   The press feed task does not touch the master data and does not take the lock.
3. **Read** the master data.json and prov.json from the private artifact (slug 7147058b-fb54-4a70-96cb-f5a12ed85758).
   Keep an untouched copy of data.json as OLD. Read the last three rows of the log book's "Scheduled tasks" sheet too: a run
   that was skipped or failed leaves its findings there, and this run finishes them first (LESSONS L39).
4. **Collect and write evidence.** For every figure you change, append a record to prov.json (section 3) at the moment
   you read the source: copy the page's own date/time label exactly into `shows`.
5. **Build**: when an IPO moved from upcoming to listed, FIRST run `python3 tools/freeze_score.py --old OLD --new NEW`
   (it stores the IPO's Atlas score from its last pre-listing data as `pre` on the listed row, once, never recomputed;
   owner, 2 Jan 2027). Then make_public, make_pages, apply_menu (and make_others, make_more when their inputs changed).
   The publish gate fails if a newly listed IPO has no frozen score.
6. **Publish gate**: `python3 tools/publish_gate.py --old OLD --new NEW --prov prov.json` (`--prices-only` when only
   prices changed). Anything but `PUBLISH GATE: PASS` means fix the data or the evidence and run it again. If it cannot be
   made to pass, publish nothing, log it, release the lock.
7. **Independent check for high-stakes changes.** Before publishing a new listing price, a final subscription figure, a
   new price band, lot size or issue dates, or a new SEBI approval, start a separate agent that has not seen your work.
   Give it only the claims (company, figure, date) and ask it to confirm each from its own sources. Publish only what it
   confirms; anything it cannot confirm stays as it was, and goes in the log.
8. **Publish in this order**: artifact (data.json and prov.json together; re-read and merge if it changed), Supabase
   premium rows (read back and compare), git commit and push.
9. **Release the lock**: `update public.run_lock set holder=null, since=null, note=null where id='master' and holder='<your holder>';`
10. **Log** per UPDATE_RULES.

## 3. Provenance (prov.json in the private artifact, next to data.json)

```json
{"records": [
  {"path": "listed/Carlsberg India/cmp", "value": 517.55, "at": "2027-01-01T16:38+05:30",
   "sources": [{"name": "Samco", "url": "https://www.samco.in/stocks/carlsberg-india-limited-share-price",
                "read_at": "2027-01-01T17:30+05:30", "shows": "updated on 01-01-2027 at 4:38 PM", "prev_close": 511.25}],
   "run": "Dobbie hourly 2027-01-01 17:07"}
]}
```
- `path`: `listed|upcoming|pipeline/<exact company name>/<field>`, or `market/<field>`. `at` only for prices (= cmp_at).
- One record per changed figure. A date stored with its figure (cmp_at, nifty_date, gsec_date) is proved by the figure's record.
- `shows` is the date or time the source itself prints, copied exactly. Never type today's date into it.
- `prev_close` (prices): the previous close the page shows. It proves the page is current and on the same exchange.
- A date-only close (cmp_at with no time) needs every source to label the price the close ("close" or "closing"), or to
  show it as the "previous close" the next morning. A price read after 16:00 without that label is stored with its reading
  time. "Market closed" is not a close label.
- Official sources count alone: sebi.gov.in, nseindia.com, bseindia.com, rbi.org.in, fbil.org.in, nsdl.co.in,
  cdslindia.com, the registrars' sites, and the offer document. Anything else needs two sites that agree, except a
  listed price that moved under 10% from a page whose previous close equals ours.
- Keep records for 14 days, then drop them (the log keeps the history).
- tools/changegate.py enforces all of this; tools/test_changegate.py holds the real cases it must keep catching.

## 4. Tasks (all created inside the IPO Atlas project, so all can publish)

| Task | When (IST) | Writes | Notes |
|---|---|---|---|
| Dobbie: hourly news, prices and checks | 08:07 to 22:07, hourly | master data, site | Takes over the 5:23 pm refresh's work on the 18:07 run (closing prices, five market reads, G-sec, others.json). Reads SEBI's weekly report on the first run after it is posted |
| Dobbie: news and headlines | every 3 hours | content/press_feed.json only | Tags each item; the rules in section 5 decide what is highlighted |
| Dobbie: full QA sweep | every 4 hours | fixes | Full qa.py, contrast, calculators, read-throughs |
| Dobbie's manager | 09:41, 13:41, 18:41, 22:41 | fixes, lessons | Also re-checks 5 provenance records per review against their pages |
| Dobbie: weekly research; weekly health | Wed 15:17; Sun 11:47 | improvements | As before |
| Dobbie: update now (on demand) | when the owner starts it | as hourly | Recreated inside the project |
| ~~Dobbie: 5:23 pm full refresh~~ | retired | | Its work moves to the 18:07 hourly run: one writer less at the busiest hour |

## 5. Highlights (what readers see first)

- **Important** news (pinned, highlighted): price band announced; issue opens or closes today; basis of allotment out;
  listing today; listing result (NSE opening price vs issue); SEBI approval of a large issue (₹1,000 cr or more); a SEBI
  or exchange rule change that affects IPO investors. Everything else is ordinary news.
- Each IPO page's **Important links** box: registrar allotment page, NSE and BSE issue pages, the RHP on SEBI's site, the
  UPI mandate guide. Links come from lead-managers.json and the issue record, never typed by hand; qa.py checks they resolve.
- Highlighted figures (home page, IPO page tiles) come only from data that passed the gate.

## 6. Who hears about what

- **Owner**: only Dobbie's manager messages the owner, one short message, and only for: a decision that is his (money,
  plans, legal text, payments, a method change that moves scores); a "Needs owner" row (for example, lost push access);
  the publish gate failing on two runs in a row for the same reason; the site down. Nothing else.
- Everything else goes in the log book (Log, Scheduled tasks and Bugs sheets).
- A problem is never just reported. Whoever finds it (Dobbie, the manager or a chat) identifies the cause, fixes it,
  re-runs what failed, writes the lesson and its check (LESSONS.md), then logs it. If a Dobbie run failed, the manager
  re-runs that task after the fix (fire it once) and confirms the re-run passed before closing the Bugs row.

## 7. Owner's one-time steps (status, 2 Jan 2027)

1. Done: tasks made inside the IPO Atlas project can push (hourly run of 2 Jan 13:07 pushed 7dc27129).
2. Done: the new task set is running (hourly, on-demand, manager, QA, news, weekly). The old on-demand, old hourly and
   5:23 pm tasks are switched off. Bug #76 (13:38 failure) came from the old on-demand task.
3. Done: sebi.gov.in and ipoatlas.in are reachable from the workspace.
4. Parked by the owner (2 Jan, decide later): licensed prices. NSE's end-of-day data for display on a website costs ₹1,00,000 a year per
   site plus tax (NSE Data & Analytics domestic pricing, March 2026; an app is a separate medium). Until then prices come
   from dated quote pages, guarded by the change gate, and always show "as of".
5. Done (owner confirmed 2 Jan): scheduled-task notifications are on.

## 8. Owner desk: the one list of what needs the owner

The "Owner desk" sheet (first tab of the log book) is the ONLY list of things waiting on the owner. Columns: # | Raised |
What needs you | Why | What to do (exact steps) | Status | Where it came from.
- Dobbie never writes there. Dobbie puts owner items on the Bugs sheet as "Needs owner".
- Dobbie's manager, on every review: copies each new "Needs owner" Bugs row to the Owner desk in plain words with exact
  steps; re-checks every open Owner desk row and sets it to "Done" (with the date) once it is resolved; never deletes rows.
- Any chat in the IPO Atlas project that finishes or opens an owner item updates the Owner desk in the same turn.
- The owner gives answers in one place: the main IPO Atlas chat (or any chat inside the IPO Atlas project; all of them
  read the same Owner desk, repo and log book).
