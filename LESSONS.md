# IPO Atlas lessons register

Dobbie reads this file before every run, together with UPDATE_RULES.md. Every mistake found on the site, by anyone, gets an entry here in the same run it is fixed. The owner's standard: no errors. A mistake that is fixed but not learned from will come back.

## The learning loop (do all six steps, every time)
1. **Fix** the error from the primary source (offer document, exchange, SEBI, RBI), and name the source in the commit.
2. **Find the root cause**: why the wrong figure got onto the site, and why no check caught it.
3. **Add a permanent check** to tools/factcheck.py, tools/explaincheck.js, tools/audit.py or tools/qa.py that would have caught it. Re-run the check on the old data to prove it fails there.
4. **Sweep for the same kind of mistake** across every company and page, not only the one found.
5. **Write the lesson** below (number, date, what happened, root cause, fix, check, principle) and add a line to UPDATE_RULES.md if a working rule changes.
6. **Log it** in the log book. Dobbie's manager tells the owner only if a decision is needed.

Never loosen a check to make it pass. Fix the data.

## Principles (apply them to new situations, not only to the cases below)
- **P1 Reproducible.** Every number on the site must be reproducible from stored inputs, by a reader with a calculator. Store source figures at the precision the source gives (₹ crore to 2 decimals).
- **P2 Labels come from data.** Any label or sentence that describes a number ("median of 5 peers", "52% below", "fell 2.8%") is generated from the data or checked against it. Never hand-typed.
- **P3 Every input is dated.** Every external input (prices, Nifty, G-sec, subscription, peer P/Es) carries its date, has a freshness limit, and a check fails when it is stale.
- **P4 Missing is not a result.** Missing or not-yet-available data is shown as missing or scored neutral, never as a pass or a fail.
- **P5 Tight tolerances.** A check's tolerance is display rounding, nothing wider. A loose tolerance hides errors.
- **P6 One method, everywhere.** A ratio is worked out one way (UPDATE_RULES.md "Ratio method") on every page, in the app and in the Study Pack.
- **P7 Smallest safe change to live data.** Read the record before writing, change only what is needed, read it back after. Prefer regenerating a record with its standard script.
- **P8 Physical limits are checks.** Where a quantity can only move one way (bids during bidding, a cumulative count) or must sit inside a range (overall between its categories), the check enforces it, because two sources can agree and still be wrong.
- **P9 Signs before ratios.** A growth rate, ratio or multiple (P/E, ROE, profit growth) is shown only when its inputs have the signs it assumes; a loss, or a swing between loss and profit, is described in words (L17).

## Lessons

**L1 · 30 Dec 2026 · Stored figures rounded, checks too loose**
- What happened: Transline's FY26 profit was stored as ₹70 cr (offer document ₹70.28 cr) and the yearly table had ₹70.3 / ₹48.3 cr. The PAT margin showed 14.3% (correct 14.4%) and the figures did not reproduce the 45.4% growth shown.
- Root cause: figures were rounded at data entry; factcheck.py allowed PAT off by up to ₹1 cr, growth by 3 points and ROE by 4 points, so the mismatch passed.
- Fix: exact figures restored (₹70.28, 48.33, 35.47, −2.27 cr), confirmed in three sources.
- Check: factcheck.py tolerances cut to display rounding; P/B now checked; explaincheck.js reproduces all 891 worked figures on every run.
- Principles: P1, P5.

**L2 · 30 Dec 2026 · Hand-typed label did not match the number**
- What happened: Oswal Cables' peer P/E 38.6 was labelled "KEI / Apar / Universal Cables", but it is the median of five offer-document peers. Shriram had the same fault.
- Root cause: the label was typed by hand, not generated from the peer table.
- Fix: labels now read "Median of 5 RHP peers: …"; the tile text is generated from the data.
- Check: factcheck.py fails unless peer P/E equals the median of the peer table and the label starts "Median of N".
- Principle: P2.

**L3 · 30 Dec 2026 · Stale input with no freshness limit**
- What happened: the 10-year G-sec yield (7.27%, 24 Dec) fed justified P/B and earnings yield while 7.30% (29 Dec) was available. Oswal's justified P/B showed 3.36 instead of 3.33.
- Root cause: no rule said when to refresh it and no check looked at its date.
- Fix: updated to 7.30% (29 Dec), source named.
- Check: factcheck.py fails when market.gsec_date is missing or more than 2 trading days old. It is refreshed with the 4:07 pm closing run.
- Principle: P3.

**L4 · 30 Dec 2026 · Missing data scored as a fail**
- What happened: before bidding opened, the Demand test scored Fail (0) because there were no bids yet, which reads as a judgement on the company.
- Root cause: the test treated "no data" the same as "weak demand".
- Fix (owner's decision): neutral (0.5) until bidding opens, then re-scored from live exchange data every hourly run through the bidding days. Same change in js/analysis.js and premium.html.
- Check: explaincheck.js runs every panel with subscription data removed; the panel must say it is neutral.
- Principle: P4.

**L5 · 30 Dec 2026 · A live-data write added a key to the wrong record**
- What happened: a targeted update meant for premium_data 'full' also ran on 'current', which has a different shape, and added an empty "upcoming" list to it. Caught by reading the record back; 'current' was regenerated with make_premium.py.
- Root cause: jsonb_set creates missing keys by default, and the update did not filter by record shape.
- Fix and check: use jsonb_set(..., false), filter on the record's shape, read back after every write; regenerate 'current' with make_premium.py rather than editing it.
- Principle: P7.

**L6 · 30 Dec 2026 · Market reads older than the figures beside them**
- What happened: the five market reads described 24 Dec while the Nifty figure was for 29 Dec (found by Dobbie's manager).
- Check: factcheck.py fails when nifty_date is more than 2 trading days old or the Index trend read does not name that date.
- Principle: P3.

**L7 · 29 Dec 2026 · Ratios worked out on different bases**
- What happened: Oswal's P/E showed 69.3 (pre-issue earnings) in one place and its P/B 14.6; on the site's method they are 79.6 and 4.8. Shriram and Transline ratios also differed.
- Root cause: figures copied from different sources that use different bases.
- Fix: one ratio method written into UPDATE_RULES.md; all ratios recomputed.
- Check: factcheck.py recomputes P/E, P/B, ROE, growth and D/E from financials.json.
- Principle: P6.

**L8 · 29 Dec 2026 · Prices stuck at an old close**
- What happened: about 100 listed prices stayed at the 28 Dec close because the evening update was waiting for approval.
- Fix: every price carries cmp_at; the 5:23 pm refresh runs without waiting for approval.
- Check: audit.py warns when prices are older than the last trading close.
- Principle: P3.

**L9 · 30 Dec 2026 · "Open for bidding" after the 5 pm close**
- What happened: on the closing day, IPO pages, the homepage headline and the guides kept saying "Open for bidding" / "Bidding closes today, 5 pm" until midnight, because they compared dates only.
- Fix: the status script (tools/make_pages.py), the homepage strip and js/guides.js treat an issue as closed from 5 pm IST on its closing date.
- Check: audit.py now uses the same 5 pm rule, so it no longer warns on correct "Closed" text and still warns if the data says closed while bidding is open.
- Principle: P3.

**L10 · 30 Dec 2026 · Closing subscription left at a 4 pm reading after the close**
- What happened: at 6:40 pm on the closing day, Oswal Cables still showed 5.67x (a 4:09 pm reading) as its subscription, with no closing figures in financials.json `d`, although two trackers (IPO Nex, IPO Decode) agreed on 5.89x at the close (found by Dobbie's manager). The IPO page's newest update still said "Bidding closes at 5 pm".
- Root cause: the hourly rule to refresh subscription applies only "while an IPO is open for bidding". At 5:25 pm the second source was missing, so the figure was rightly held back, but once the status turned "Closed" no rule said to come back for it, and the 5:23 pm full refresh did not publish.
- Fix: 5.89x (QIB 1.44x, NII 14.01x, retail 4.89x) from IPO Nex and IPO Decode; HDFC Sky's 6.08x at 4:59 pm named alongside it. Stored in data.json, financials.json `d`, updates.json, the market read and both premium_data rows.
- Check: audit.py fails from 7 pm IST on the closing day if `d` is missing or `sub`/`qib` differ from it (AUDIT_NOW=2026-12-30T19:05+05:30 on the old data gives the error). Swept the three calendar IPOs; Transline and Shriram Food were already filled.
- Principles: P3, P4 (a missing figure is chased, not left standing as the latest).
- Same review: L8 said audit.py warns once prices are older than the last close, but it only warned after 4 days (Bug #30). Now it warns on every price older than the last NSE close (today's from 4 pm IST) and fails on prices more than 4 days older; hourly runs from 18:07 refresh closing prices if the 5:23 pm refresh has not. The 5:23 pm task cannot push to GitHub (Bug #23, second time): needs the owner.

**L11 · 30 Dec 2026 · Stale inputs, third time: one freshness rule for every market read**
- What happened: stale inputs reached the site three times today (L3 G-sec, L6 market reads, L8/L10 prices and closing subscription). The weekly research run proposed one combined freshness check. Also, the G-sec stayed at 29 Dec all evening because the rule tied its refresh to the 4:07 pm run, before the bond market's 5 pm close.
- Fix: G-sec moved to 7.27% at the 30 Dec close (Trading Economics; NewsBytes 7.2707%) in master data, site and premium 'full'.
- Check: factcheck.py now fails when any market.manual read names dates and none is within 2 trading days (a test copy with the Macro risk read dated 24 Dec fails; current data passes). With the existing Nifty, G-sec, price and closing-subscription checks, every dated input now has a freshness limit.
- Rule change: the G-sec is refreshed by the first hourly run from 18:07 (closing yield), not the 4:07 pm run.
- Principle: P3.

**L12 · 31 Dec 2026 · Premium market news kept items more than 7 days old**
- What happened: the premium page's market news (`market.news`) still showed four items dated 21–23 Dec on 31 Dec. Two read as current but were overtaken: Brent "near $93" (it settled at $89.37 on 29 Dec) and Sagar Defence's "thin subscription so far" (it closed and listed on 30 Dec). Found by the 01:50 QA sweep.
- Root cause: the rule said "the 8 most recent items", and the hourly runs only add items when there is new market news; nothing removed items once they aged past 7 days, and L11's freshness check covered `market.manual` but not `market.news`.
- Fix: four 21–23 Dec items replaced with 28–30 Dec items (Business Today, Business Standard x2, ETV Bharat); the 24 Dec Nifty item's "issues opening 28 Dec" now reads in the past tense. Master data, premium 'full' and site updated.
- Check: factcheck.py fails on any `market.news` item older than 7 days (the 30 Dec master data gives 4 items; the fixed data gives 0). Fewer than 8 items is fine in a quiet week; an old item is not.
- Principle: P3 (every dated input has a freshness limit).

**L13 · 31 Dec 2026 · Averages and calendar steps that read as more than the data shows**
- What happened: on Shriram Food Industry's page, "In plain words" said profit "grew 49% a year … so margins widened" and all six health checks passed, while FY26 profit fell 24% on flat sales (margin 3.1% to 2.4%). The IPO timeline also showed Allotment as done from midnight on allotment day (registrar status comes only in the evening), and on a closing day it showed "Closes" as done before the 5 pm close.
- Root cause: the summary and checks compare the first and last full years only, with no period in the label and nothing about the latest year; the timeline marked a step done when its date arrived, ignoring the time of day (the same fault as L9, in a different script).
- Fix (js/study.js v=1231a): when the latest full year's profit fell, the summary adds "But in FY26 alone profit fell N% …"; the three trend checks now name their period ("Sales higher (FY24 to FY26)"); a timeline step counts as done only after its IST cut-off (anchor/close 5 pm, opens/listing 10 am, allotment/demat 6 pm).
- Check: both are generated from the data (P2) and rendered on every IPO page that qa.py loads; explaincheck.js 0 problems.
- Principle: P2 (labels say exactly what the number covers), and L9's 5 pm rule now applies to every date-driven label.

**L14 · 31 Dec 2026 · Closing subscription stored below a reading taken before the close (second fault on the same figure)**
- What happened: Oswal Cables' closing subscription was stored as 5.89x (QIB 1.44x, NII 14.01x, retail 4.89x) on the evening of 30 Dec, on two small trackers (IPO Nex, IPO Decode) that agreed with each other. HDFC Sky had already shown 6.08x (QIB 1.46x, NII 14.59x) at 4:59:54 pm, and Chittorgarh's post-close reading at 5:54 pm was 6.09x (QIB 1.46x, NII 14.59x, retail 5.09x). Found by Dobbie's manager re-verifying the figure; the 5.89x was entered by the manager's own 30 Dec review (L10).
- Root cause: the rule "store the pair that agrees" let two lesser trackers outvote better sources, and nothing checked that the closing figure was at least as high as the readings already published. Bids only add up during bidding, so a close below an earlier reading is impossible.
- Fix: 6.09x (QIB 1.46x, NII 14.59x, retail 5.09x) from Chittorgarh 5:54 pm, HDFC Sky 6.08x at 4:59 pm named; master data, financials.json `d`, a Correction item in updates.json, the Institutional appetite read and both premium_data rows. Score unchanged (QIB above 1x, overall above 3x either way).
- Check: audit.py fails when any closing figure in financials.json `d` (overall, QIB, NII or retail) is below a reading published earlier in updates.json, including the second sources named in `src` (the 30 Dec data gives the error; current data passes). Swept all 119 companies with closing figures: no other case.
- Rule change: a closing figure needs two sources from the Coverage list or the exchange, and must be at least every earlier reading; if a named source shows a higher figure, the close is rechecked, not stored.
- Principles: P3, P5 and the new P8.

### L15 (31 Dec 2026): closing subscription read before the exchanges' final count
- What happened: Shriram Food Industry's closing subscription was stored as 12.51x (retail 7.34x), read from IPO Nex at 5:03 pm on 30 Dec. The exchanges' final count at 5:54 pm was 12.53x (retail 7.36x). Found by the manager while comparing competitor pages for the owner.
- Root cause: bids placed up to 5 pm are still being added to the BSE + NSE count until about 5:45 pm, so a 5:03 pm reading is not final. L14's check (close never below an earlier reading) cannot catch a reading that is a little low but higher than every earlier one.
- Fix: 12.53x (QIB 23.03x, NII 24.68x, retail 7.36x) from the exchange final count via Chittorgarh, 5:54 pm; master data, financials.json `d`, public data.json, both premium_data rows, and a Correction item in updates.json. Score unchanged.
- Check: financials.json now records `d_at`, the time the closing figure was read. audit.py fails from 7 pm on the closing day if `d_at` is missing or earlier than 17:45 IST on the closing day (the old data gives the error; current data passes). Swept the three calendar IPOs: Oswal 17:54 and Transline 17:55 are final.
- Rule change: the closing figure is the exchanges' final count read at 17:45 IST or later (Chittorgarh's live report or BSE/NSE), with `d_at` stored. Any earlier reading is a "near close" item only.
- Principles: P3, P8.

## L16 · 31 Dec 2026 · Retired wording survived a rename
- What happened: after the score changed to 14 power points, "Nine-test scores" was still on the home page hero, the services page and the compare page. The owner spotted it on review.
- Root cause: the sweep searched for "nine tests" only; the hyphenated "Nine-test" (and a copy inside the make_more.py generator) slipped through, and nothing checked the built site as a whole.
- Fix: all three corrected at the source (index.html, make_more.py, compare.js, v4.py).
- Check: audit.py now scans every built HTML, JS and JSON file for any spelling of the retired wording (nine/9, space, hyphen or non-breaking hyphen, test/check/checkpoint) and fails. Proven on a planted line.
- Rule change: when a term is renamed, add an audit pattern for the old term in every spelling before calling the change done, and fix generators, not just their output.
- Principles: P3, P8.

**L17 · 31 Dec 2026 · A change in a loss shown as a profit rise or fall**
- What happened: the new IPO page (Change 6, js/ipo2.js) headed the Financials chapter "Sales up N% and profit up/down N%", working the percentage on signed profits. For loss-making companies this was wrong: Razorpay read "profit down 68%" when its loss narrowed from ₹1,225.25 cr to ₹391.94 cr; Travelstack (loss ₹6.3 cr to profit ₹43.2 cr) and MV Electrosystems (profit to loss) read as large percentage falls. 27 company pages had a loss in one of the two latest full years. Found by Dobbie's manager reading the Razorpay page after the hourly run added it.
- Root cause: (new ÷ old − 1) is only a growth rate when both figures are positive; the script did not check signs. study.js already handled this (L13), but the new script was written separately, and no check looked at loss-making companies (qa.py --quick loaded the first 12 IPO pages only).
- Fix: js/ipo2.js v=1231e says "the loss narrowed/widened N%", "a loss turned into a profit" or "a profit turned into a loss", and leaves profit out when a year is missing. The Study Pack's Excel "Profit growth" is blank when either year is a loss (js/pack.js).
- Check: qa.py fails when an IPO page says "profit up/down N%" while either of the two latest full-year profits is zero or a loss, and --quick now also loads every such page (old ipo2.js: Razorpay and Travelstack fail; new: 0). Swept all 27 pages: all read correctly.
- Principle: P2 (a label must say exactly what the number is). New: P9 Signs before ratios: a percentage change, ratio or multiple is shown only when the inputs have the signs it assumes; otherwise say it in words.
## L18 · 31 Dec 2026 · A fixed label came back in a new script
- What happened: on the new IPO pages (js/ipo2.js, Change 6), the listing tile read "close on listing day vs issue", its sheet said the gain is "measured at the day's close" with a "Listing-day close" row, and "The IPO in 60 seconds" read "Listed at ₹142, +7.7% on day one" for Supreet Chemicals (₹142 is the issue price; it opened at ₹153). The stored `lg` is worked from the NSE opening price (UPDATE_RULES), the same fault fixed in js/study.js on 30 Dec (Bug #20). Found by Dobbie's read-through.
- Root cause: the 30 Dec fix changed one script's label but added no check, so the rewrite in ipo2.js repeated it.
- Fix (js/ipo2.js v=1231d): tile "Listing gain · NSE opening price vs issue"; sheet "Listing price (NSE opening), worked out from the gain ~₹153.0"; 60-second line "Issue price ₹142; opened +7.7% on listing day".
- Check: audit.py fails if any js file describes the listing gain as a closing-price figure (proved on the old ipo2.js: 3 errors).
- Principles: P2 (labels say exactly what the number is), P3 (every fix gets a check).

## L19 · 31 Dec 2026 · A page crashed when a company had no sales series
- What happened: Torrent Gas (added to the pipeline at 14:15) has profit and net worth but no sales, because two sources disagree on sales and the rule is to publish only agreed figures. The IPO page's financials chapter assumed sales always exist and stopped with a script error; with a partial fix it showed "₹NaN cr" and "NaN×". Caught by the pre-publish sweep of all IPO pages, before going live.
- Root cause: ipo2.js read F.R and F.B without checking they exist.
- Fix: missing series default to empty; the heading falls back to profit; debt to equity and ROE are shown only when their inputs exist; with no sales, a "Profit by year" table appears with a note saying sales follow once sources agree.
- Check: the pre-publish sweep opens every key-fact and financial sheet on all IPO pages and fails on script errors, NaN, undefined, Infinity or a ratio row without its name.
- Rule change: every new field a page reads must have a missing-data path, shown as a plain note, never a blank or NaN.
- Principles: P3, P8.

## L20 · 31 Dec 2026 · Undated price in a quick answer; stray sector label
- What happened: every listed IPO page's quick answer "How has X performed since listing?" gave "the latest price of ₹507.6" with no date, while the tiles above say "as of 30 Dec close". Hindustan Coca-Cola Holdings was filed under sector "Consumer", which matches no other company, so sector groupings would split it off.
- Root cause: the FAQ text in make_pages.py was written before the "every price dated" rule and was not swept when px_when() was added; sector labels were free text with no list.
- Fix: the answer now reads "At ₹507.60, as of 30 Dec close (our latest stored price, not live) …" (also in the FAQ structured data); sector set to "Consumer & retail" in master, members' and public data.
- Check: audit.py fails on any sector outside the site's 13 labels (proved: 1 error on the old data).
- Principles: P2 (every number carries its time), P3 (every fix gets a check).

## L21 · 31 Dec 2026 · A lapsed SEBI approval still shown in the pipeline; approvals with no date
- What happened: Dhariwal Buildtech was listed as "SEBI approved" although SEBI's observations (15 Dec 2025, Chittorgarh; Free Press Journal 15–19 Dec batch) ran out after 12 months on 15 Dec 2026 without the issue opening. Eight "SEBI approved" entries had no approval date and cited weak pages (multibagg.ai, ipo360, ceoreviewmagazine, eletsonline); Zepto's date was stored as 1 May 2026 against 4–8 May (YourStory, Entrackr). Found by Dobbie's manager while checking a Zepto date query the hourly run left for review.
- Root cause: the rule "drop entries whose SEBI approval has lapsed (12 months)" could not be applied to entries with no date, and nothing checked either the date or the lapse. Entries were added from round-up pages rather than the Coverage sources.
- Fix: Dhariwal Buildtech removed; approval dates from two sources each for Avaada Electro, AGS Health, Sembcorp Green Infra, Chartered Speed (runs out 2 Jan 2027), Bonbloc Technologies, Arjun Jewellers, PhonePe and Zepto; sources replaced with Coverage-list pages; Chartered Speed's sector set to Other (bus operator, not a vehicle maker).
- Check: factcheck.py fails on any "SEBI approved" pipeline entry without an ISO approval date, and on an approval older than 12 months (18 months when the note says the confidential pre-filing route) (old data: 8 items; fixed data: 0). Swept all 28 pipeline entries.
- Rule change: a pipeline entry's date is the date of SEBI's observations (or the DRHP filing date) from two Coverage-list sources; the note says when the approval runs out if that is within 3 months, and whether the company used the confidential route.
- Principles: P3 (every dated input has a limit), P4 (an unknown date is not a pass).

## L22 · 31 Dec 2026 · A last traded price stored as the day's close
- What happened: the 6:07 pm hourly run stored all 116 listed prices as the "31 Dec close" from ipoguru's performance pages read at 3:54 pm. Those pages show a "CMP" with no time, which at 3:54 pm is the last traded price, not NSE's closing price (worked from the last half hour of trade). Carlsberg India showed ₹510.05; its 31 Dec close was ₹511.25 (INDmoney 4:01 pm, Jainam). Found by Dobbie's manager re-verifying prices. Relabelling the prices with their reading time then showed "NaN undefined" on the home page table, because its date helper could not read a price stamped with a time (the format UPDATE_RULES allows for intraday prices); qa.py caught it before publishing.
- Root cause: the Prices rule says "use the date the source shows", but the source showed no date or time, and nothing recorded when the prices were read. The home page v2 script was written and tested only with date-only prices.
- Fix: all 116 prices kept but labelled "as of 31 Dec, 3:54 PM IST" until a run reads the closes; market.px_read added; home page date helper reads the first 10 characters (tools/home_body.tpl).
- Check: factcheck.py fails when listed prices are stored as a day's close and market.px_read is missing or earlier than 16:00 IST that day (old data fails; fixed data passes); audit.py warns after 16:00 on any of today's prices that still carry a reading time, so the evening hourly runs re-read the close. qa.py's NaN check covers the home table with timed prices.
- Rule change: a closing price is read at or after 16:00 IST from a page that labels it the close (or the previous close the next morning); record the reading time in market.px_read. A CMP read earlier is stored with its time.
- Principles: P1, P3, and from L19: every format the rules allow must have a working display path.

## L23 · 31 Dec 2026 · A daily job that nobody's task pointed to
- What happened: others.json (buybacks, rights issues, NCDs, OFS) was last refreshed on 22 Dec, nine days ago, and still held three OFS rows from Feb–Aug 2026 (IRFC, Coal India, LIC), against the rule to drop rows closed more than 60 days ago. Found by Dobbie's manager while covering for the 5:23 pm refresh, which left no trace today.
- Root cause: the 5:23 pm task follows the "Full refresh" steps, but the others.json work was written in a separate section and was not one of those steps; no check looked at the file's age or its old rows.
- Fix: the three old OFS rows dropped and /ofs/ rebuilt. New items since 22 Dec are not yet researched: the 5:23 pm refresh does it from 1 Jan (audit warns until then).
- Check: audit.py warns when others.json is more than 2 days old and fails on any row closed more than 60 days ago (old file: 3 errors; fixed: 0).
- Rule change: "Full refresh" step 6 now names the others.json refresh.
- Principles: P3 (every dated input has a freshness limit). Also from this review: read every check's own result line before pushing; a chained command that greps the output can hide a failed check (a broken /ipo/ link was live for six minutes).

## L24 · 31 Dec 2026 · A market read named only part of the cause of a move, and quoted an unconfirmed figure
- What happened: the Macro risk read (written by the 18:07 run) said Brent was "up about 5–6% after fresh Houthi strikes on Riyadh", citing "Trading Economics about $89.1". Reuters (via EnergyNow, 31 Dec) put Brent at $89.46, up 6.1% on the March contract, and named reports that the US is weighing new strikes on Iran as the main driver, with Houthi attacks on Saudi Arabia alongside; early-day reports with the Houthi news alone showed a rise of 2–4%. The Trading Economics figure could not be confirmed. The same sentence was in the 18:07 changes entry. Found by Dobbie's manager re-verifying market figures. Score unchanged (0.5).
- Root cause: the cause of the move was taken from one early-day headline and kept after later reports named a bigger driver; no rule said a cause must be named by two sources, and nothing checked that the reads match the stored market figures.
- Fix: read and changes entry reworded with both causes and the Reuters figure (master data, members' 'full', site).
- Check: factcheck.py now fails when the Index trend read does not name market.nifty, when the Macro risk read names no Brent price within 2% of market.crude, or when the Macro risk score does not follow the Brent bands (planted mismatches give 3 items; current data 0). A cause cannot be checked by script, so the rule below covers it.
- Rule change: a market read or news line names the cause of a move only when two Coverage-list or wire sources name it, and uses the latest report of the day, not the first headline.
- Principles: P2 (a read must match its figure), true wording (Quality standard).

## L25 · 1 Jan 2027 · A pipeline entry built on aggregator pages missed a disclosed fact; weak sources had survived L21
- What happened: the 09:07 hourly run added Himalayan Bio Organic Foods (pre-DRHP, 31 Dec) from Whalesbook and Tulsian News and said "size and structure not disclosed", although the parent, Sarveshwar Foods, had told BSE on 28 Dec that it plans to sell shares worth up to ₹30 cr in the offer for sale (Ventura Securities, Sarveshwar's BSE filing). A sweep found two more entries still resting on weak pages: MSEDCL (socialnews.xyz) and Flipkart (ceoreviewmagazine, a round-up page that L21 said had been replaced). Found by Dobbie's manager re-verifying the new entry.
- Root cause: L21's rule on sources was written for SEBI-approved entries and had no check, so weak pages stayed on other stages and a new one came in; aggregators repeat a headline without the filing's details.
- Fix: Himalayan note gives the parent's planned OFS, source Ventura; MSEDCL source Chanakya Nipothi; Flipkart note and source Inc42 (deferred to 2028; Zerodha agrees). Correction item in updates.json. Master data, members' 'full' and site updated.
- Check: factcheck.py fails on any pipeline or calendar entry whose source is a known round-up, AI-summary or aggregator page (multibagg, ipo360, ceoreviewmagazine, eletsonline, whalesbook, tulsian, socialnews.xyz, newkerala, thereader.ai) (old data: 3 items; fixed: 0). Add a domain to the list whenever one is found.
- Rule change: a new pipeline entry cites a Coverage-list outlet, a broker page or the filing itself, and for a listed parent's subsidiary the parent's own exchange filing is read for size and structure.
- Principles: true and complete wording; P3 (every fix gets a check).
- Same review, own slip caught: the members' 'current' row was written from a retyped copy of premium.json and one value (Shriram peer P/E 11.5) became null; the read-back caught it and it was fixed within minutes. Write Supabase rows from the generated file's exact text and compare the read-back with the file (P7).

## L26 · 1 Jan 2027 · A doubled word, and a "nothing new" line that was not true
- What happened: the IPO calendar (/upcoming-ipo/) read "IPO Atlas uses uses offer documents". Every guide's press box said "No new reporting on this topic in the last 7 days" although the press feed held two 31 Dec allotment-check articles on the same topic, because the guides read only the hand-kept list in content/guides_news.json. Pipeline pages showed "Proposed size: Not set / from the draft" and bare dashes for sales and profit.
- Root cause: no check looked for repeated words in page text; the guide press lists and the daily press feed were two separate lists, so a statement about "the last 7 days" was made from only one of them.
- Fix: word removed (tools/make_pages.py); guide press lists now also take the press feed's items with the same topic (tools/make_others.py); pipeline tiles read "Not disclosed · added once disclosed" and "Not yet · added once sources agree" (js/ipo2.js v=0101c); the allotment guide names registrars as examples and links the full registrars list.
- Check: audit.py fails on a doubled word in any page's visible text (old page: 1 error; fixed: 0).
- Principles: P2 (a line must match its data); a claim such as "nothing new" must be worked out from every list that feeds the page.

## L27 · 1 Jan 2027 · Last traded prices left standing after the close; no symbols for three new listings
- What happened: at 13:41 on 1 Jan, 55 of the 116 listed prices were still 31 Dec's 3:54 pm last traded prices (ipoguru), labelled with that time. The 22:07 run on 31 Dec set 61 prices to the close and left the rest; the 12:07 run on 1 Jan, which should refresh every price, changed nothing; and audit.py showed 0 warnings, so no run saw the gap. Supreet Chemicals, Sagar Defence Engineering and Krishna Buildspace (listed 30 Dec) had no NSE symbol, so their pages had no "live price" link. Found by Dobbie's manager.
- Root cause: L22's warning only fired for prices with a reading time from *today* after 16:00; at midnight those 55 prices became "yesterday's" and passed silently (the same stale-input fault as L3, L6, L8, L11: a freshness check with a gap in time). The listing-day rule to add symbols had no check.
- Fix: all 55 set to the 31 Dec close, read on 1 Jan as the previous close (Dhan, INDmoney, 5paisa, Angel One, Samco, HDFC Sky, ICICI Direct, Groww, Upstox; INDmoney's 4:01 pm price after the close for Hero Motors, Rays of Belief and Skyways; every move under 6%); market.px_read 1 Jan 14:10; symbols SUPREET, SDE, KBUILD (Groww, Tickertape, Lemonn, Univest). Master data, members' 'full' (read back, hash matches) and site.
- Check: audit.py warns on any price with a reading time from the last close day or earlier, whatever the hour (old data: 55 flagged; fixed: 0), and fails on a listed IPO with no entry in symbols.json (old file: 3 errors; fixed: 0).
- Rule change: the morning runs (from 08:07) finish any price the evening runs left at a reading time, using the "previous close" on a dated quote page.
- Principles: P3 (a freshness limit must hold at every hour, not only the evening it was written for). Fourth stale-input lesson: every dated input now has a check that runs at any time of day.
- Follow-up (manager review 1 Jan 2027, 22:41): on 1 Jan the 16:07 run stored 107 prices as 3:30-4:38 pm readings and the 18:07-22:07 runs left them for the next morning, because the evening rule named only prices "dated before that day's close", not same-day reading times. Each label was true ("as of 1 Jan, 3:59 PM"), so no figure was wrong, but the gap could run through a weekend. Rule reworded to cover same-day reading times, and audit.py now fails (not only warns) when a reading time from an earlier day is still standing at 12:00 IST (proved: AUDIT_NOW=2027-01-02T12:30 on tonight's data gives the error; 09:30 and now pass).

## L28 · 1 Jan 2027 · Fourteen SEBI approvals missing from the pipeline, and a page claiming "every company"
- What happened: SEBI's own weekly processing status reports (13 Nov to 24 Dec 2026) list 27 draft documents that received observations or were withdrawn. Fourteen approved mainboard IPOs were not in the pipeline: Arohan Financial Services, Advanced Sys-Tek, Pristine Logistics & Infraprojects, Sterlite Electric, Gemini Edibles & Fats India, Gaurik Fashions, Beauty Garage, Emerald Jewel Industry India, Nobel Hygiene, MP Steel (India), Kataria Dhulchand Pannalal Jewellers, Madhur Iron & Steel (India), T.C. Terrytex and Maharashtra Oil Extractions. Razorpay's note did not say it used the confidential route (so its approval runs 18 months, not 12). Meanwhile /upcoming-ipo/ said it showed "every company in the SEBI pipeline", the home page "Every company from draft to listing" and premium.html "every mainboard IPO from the day its draft is filed". Third miss of the same kind on 1 Jan (the 17:07 run found four, the 18:40 review three), found by Dobbie's manager reading SEBI's reports.
- Root cause: runs looked for approvals in news searches, which report the bigger names and skip many small ones; nobody read SEBI's weekly list, and nothing compared it with the data. The coverage sentences were written as a goal, not checked against the data.
- Fix: all fourteen added (date from SEBI's report; description, size and structure from two named outlets where they agree, otherwise left out); Razorpay note names the confidential route; Tablespace note rewritten; coverage sentences now say what is true ("every IPO SEBI has cleared since 3 Nov 2026, and notable draft filings"). Filing items in updates.json. Master data, members' data and site.
- Check: new register content/sebi_register.json (every report read, every Section VI company, mapped to its name on the site). factcheck.py fails when a register company is missing from the data, when a pipeline date differs from SEBI's date, when a pre-filing (confidential) approval's note does not say so, or when the newest report read is more than 11 days old (old data: 15 items; fixed: 0).
- Rule change: the first hourly run after SEBI posts a new weekly processing status report (usually Friday or the following Monday; sebi.gov.in > Filings > Processing status) reads its Section VI into the register and adds each approval the same run. SEBI's report is the primary source for the observation date; size and structure still need two named outlets.
- Principles: P3 (a list that grows weekly needs a freshness limit), P2 (a coverage claim must match the data), true wording.

## L29 · 2 Jan 2027 · Three prices a full close behind, because the price list the runs copy does not carry them
- What happened: ArMee Infotech, Milky Mist Dairy Food and National Stock Exchange kept their 31 Dec close through 1 Jan and into 2 Jan. The 08:07 run on 2 Jan refreshed the other 107 prices from ipoguru's performance pages and noted these three "keep the 31 Dec close as before". Their 1 Jan closes were ₹346.75, ₹333.50 and ₹2,574.50 (returns −7.5%, +138.2%, +44.2%; were −9.7%, +131.5%, +42.7%). Found by Dobbie's manager from audit.py's warning.
- Root cause: the runs take prices from one list (ipoguru), which leaves out these three (NSE is BSE-only); nobody went to a quote page for them. audit.py only warned on a price one close behind and failed only after 4 days, so the warning could stand for days (the fifth stale-input lesson: L3, L6, L8/L11, L27).
- Fix: 1 Jan closes from two dated quote pages each (Tickertape and 5paisa; Equitymaster "Close" and 5paisa; INDmoney 4:01 pm and Bajaj Broking). Master data, members' data and site.
- Check: audit.py fails from 12:00 IST on any later day when a listed price is still dated before the last NSE close (proved: AUDIT_NOW=2027-01-02T12:30 on the old data gives the error for all three; fixed data 0).
- Rule change: a price missing from the list a run reads is looked up on two dated quote pages the same run; "keep as before" is not an outcome once a newer close exists.
- Principle: P3 (a freshness limit must fail, not only warn, once the runs that should fix it have passed).

## L30 · 2 Jan 2027 · A price from a page dated 1970, and fixes that kept arriving after publication
- What happened: on 1 Jan the 5:23 pm run stored National Stock Exchange at ₹2,574.50 from one Samco page whose header read "01-01-1970" and which showed no previous close; the 17:07 and 17:23 runs edited the master data within minutes of each other; seven SEBI approvals were found missing the same day; the 5:23 pm run could not publish at all (Bug #23). Each was caught, but only by a later review, after the data had been saved. Found by Dobbie's manager; owner asked for the system to be made "ironclad, once and for all".
- Root cause: the checks test the data, not where a changed figure came from, so a figure from a stale, undated or wrong page passes if it looks plausible; nothing stopped two runs writing at once; the 5:23 pm and on-demand tasks were created outside the IPO Atlas project, where the repository is not authorised.
- Fix: the NSE price was put back to its dated close (the 2 Jan review later set the 1 Jan close from two dated pages, L29).
- Check: tools/changegate.py refuses any changed figure without a provenance record whose sources carry the stored date, were read within 36 hours, are not aggregators, and are official or two sites (a one-page price needs a previous close equal to ours and a move under 10%). Proved on the 1 Jan runs: it passes the 23 good prices and blocks the NSE price; tools/test_changegate.py keeps 17 real cases. tools/publish_gate.py runs preflight (push access), the change gate and every existing check in one command. Supabase `run_lock` keeps one writer at a time.
- Rule change: AUTOMATION.md (run steps, provenance, task lineup, owner alerts); UPDATE_RULES checklist A step 0.
- Principles: P1 and P3 extended to sources (every figure is reproducible from stored evidence, and every source is dated); a fix that lands after publication is a check that ran too late.

## L31 · 2 Jan 2027 · The home page's news runner vanished for two days without any check noticing
- What happened: the "In the press" runner (latest headlines from content/press_feed.json, scrolling under the menu) was missing from the home page from 31 Dec to 2 Jan. The owner noticed. The feed itself was current (items dated 1 Jan) and topic pages still showed their press cards.
- Root cause: js/nav.js placed the runner right after the page's `<header>`; home page v2 (31 Dec) builds its menu as `<nav class="mbar">` and has no `<header>`, so the script found nothing and silently skipped the runner. No check looked for the runner.
- Fix: js/nav.js falls back to `nav.mbar` (then any `nav`, then the top of the page) when there is no `<header>`; nav.js version bumped to v=0102r on every page (tools/chrome.py and the built pages).
- Check: tools/sweep.py (home) fails when the press feed has news from the last 7 days but the home page shows no runner, at 1366 px and 390 px (proved: the old nav.js gives 2 problems; the fixed one 0).
- Principle: a feature that attaches itself to the page must fail loudly, not silently, when its anchor moves; every visible home-page feature needs a check that it is there (P2, L19).


## L32 · 2 Jan 2027 · "After its earlier approval lapsed": a cause and an order the dates do not support
- What happened: the 11:07 hourly run wrote that Chartered Speed filed its new draft on 31 Dec 2026 "after its earlier approval lapsed" (changes and market news). The earlier approval (2 Jan 2026) ran for 12 months, to 2 Jan 2027, so the draft was filed two days before it ran out. Neither source cited (Business Standard, PTI) says the approval had lapsed. The same run left the SEBI register without the 1 Jan report because "SEBI's site could not be opened". Found by Dobbie's manager.
- Root cause: the 02:10 sweep dropped the company as lapsed, and the next run joined that to the new filing in one sentence without comparing the two dates. No check compares wording with dates.
- Fix: wording corrected in the pipeline note, changes and news; a Correction item in updates.json. SEBI's report as on 1 Jan 2027 read from its PDF into the register (Royal Chain 1 Jan, Shreejikrupa Project 30 Dec: both match the site); Imarticus Learning, on that report as received 31 Dec, added.
- Check: content/sebi_register.json has a "lapsed" list (approved, ends). factcheck.py fails when a text says a company filed after its approval lapsed but its stored filing date is on or before the end date, and when a pipeline note says an approval lapsed with no dates on the list (old data: 2 items; fixed: 0).
- Rule change: words that put events in order ("after", "before", "since", "following") are written only after comparing both dates. SEBI's weekly report is opened through its PDF link (WebFetch on the status page gives the link, then WebFetch on the PDF).
- Principle: P2 (a sentence about order is a label on two dates).

## L33 · 2 Jan 2027 · Total income shown as "Latest sales" on pipeline pages
- What happened: on pipeline IPO pages the "Latest sales" tile, "The numbers" panel and the quick answer used total income (sales plus other income). Chartered Speed read "Latest sales ₹202.6 cr" above a chart showing ₹199 cr for the same period (sales ₹198.98 cr, total income ₹202.6 cr); Euro Safety Footwear ₹77.57 cr against ₹76.59 cr; PhonePe ₹4,174.5 cr against ₹3,918.5 cr. The quick answer also did not say that a period such as June 2026 is only part of a year. Found by Dobbie's manager reading the pages.
- Root cause: `R` in financials.json is total income by definition, but three places in js/ipo2.js and the quick answer and sharing image in tools/make_pages.py printed it under the word "sales" or "revenue". The chart and the full study already used `O` (revenue from operations).
- Fix: js/ipo2.js v=0102b and make_pages.py use `O` and say "sales"; when only total income is stored they say "total income". Part-year periods are called part year.
- Check: tools/qa.py (also with --quick) opens every pipeline page and fails when the tile's figure is not revenue from operations, or when total income is called sales (old script: Chartered Speed, Euro Safety Footwear and PhonePe fail; fixed: 0).
- Principles: P2, P6.

## L34 · 2 Jan 2027 · A return worked out without the share split; a guide card and a pipeline stage that passed the checks
- What happened: (1) on Waterways Leisure Tourism and Aastha Spintex, the "Return to date" explainer divided the latest price by the issue price (₹85.92 ÷ ₹808) under a result of +6.3%, which needs the 1:10 split, and the price chart drew a fall of 89%. (2) The guides index still advertised "the nine IPO Atlas tests" (the score has 14 power points). (3) Scripbox Wealth Managers was "DRHP filed" although its own note said the draft was a confidential pre-filing, the stage used for Pernod Ricard India and Jakson Powergen. Also, the live subscription page would have kept "Open" after 5 pm on a closing day (the L9 fault in a fourth script). Found by the QA sweep's read-through.
- Root cause: (1) tools/make_pages.py did not pass `adj` and `adj_note` to the page, so js/study.js's split handling never ran; Bug #69 fixed the table and quick answer only. (2) The retired-wording pattern expected "nine tests" with nothing in between. (3) No check compared the stage with the note.
- Fix: `adj` passed to the page; the explainer shows shares now held per IPO share and their value now; guide card reworded; Scripbox set to Pre-filing (Inc42, Entrackr); the subscription page uses the 5 pm IST rule and says when its figures are closing figures.
- Check: tools/sweep.py works out the return from the explainer's own rows on every listed page and fails when it is not the return shown (old pages: 2 problems); audit.py's pattern covers "nine IPO Atlas tests" (old page: 1 error); factcheck.py fails on a "DRHP filed" entry whose note says confidential or pre-filing with no updated draft (old data: 1 item).
- Principles: P1 (a shown working must reproduce its result), P2, P6.

## L34b · 2 Jan 2027 · The hand-started "update now" task could not publish
- What happened: the on-demand update run of 2 Jan 13:38 stopped at its first step (push refused), so nothing was published. The owner had to ask which chat needed what.
- Root cause: that task (and the old 5:23 pm refresh, Bug #23) had been created in a chat outside the IPO Atlas project, so its runs had no push access to the repository. Tasks created inside the project can push (the 13:07 hourly run did).
- Fix: the on-demand task was recreated inside the project (trig_013WtatjXfREqHjZCZqcK7ky) and the old one switched off; a test run was started at 13:58 and passed the push check (it took the run lock at 14:25).
- Check: AUTOMATION.md step 1 (preflight push check) stops any run that cannot push before it changes anything; the manager's step 1 now re-runs any failed task after fixing the cause and confirms the re-run passed before closing the Bugs row. Every Dobbie task must be created from a chat inside the IPO Atlas project (AUTOMATION.md section 4).
- Principle: fix the cause, re-run, confirm; a failure is closed only by a passing re-run, never by a report (owner's standard, 2 Jan 2027).

## L35 · 2 Jan 2027 · "not scored" on listed IPOs, and a wrong explanation of it
- What happened: the home table showed "not scored" in the Atlas score column for every listed IPO. The owner asked why. I first said each had a score on its IPO page; that was wrong: IPO pages stop showing the score once an IPO lists, and the score was never stored.
- Root cause: the home table (31 Dec) only scored current IPOs and used a label that reads as missing data; the pre-listing score was not kept anywhere when an IPO moved to listed. I answered from memory instead of checking the code.
- Fix: tools/freeze_score.py stores each IPO's score from its last pre-listing data when it moves to listed (never recomputed); the home table shows it "before listing" beside the result; earlier listings read "listed before the score began". Publish gate step 2b fails when a newly listed IPO has no frozen score.
- Check: publish_gate.py step 2b (freeze --check); tools/sweep.py (home) fails when any score cell says "not scored", or when an IPO with a frozen score reads "listed before the score began" (proved: the old label gives 20 problems; fixed 0).
- Principle: answer the owner from the code and data, not memory (P6); a label must say what is true, not hint at missing data.

## L36 · 2 Jan 2027 · Buyback size shown in the price column
- What happened: on /buyback/, five open-market rows had their columns shifted by one: DCW (price ₹40, size ₹27.59 cr), Prozone Realty (₹81, ₹91.12 cr), Panama Petrochem (₹105, ₹19.34 cr), Dalmia Bharat (₹700, ₹264.86 cr) and Emami (₹282, ₹167.42 cr). The "price" was the offer size in ₹ crore; the maximum prices are ₹58, ₹72, ₹570, ₹1,850 and ₹475. Emami's offer had also closed on 9 Oct 2026. Alldigi Tech's size read ₹40 cr (₹48 cr), and Medplus showed as open after it finished on 14 Dec. Found by the on-demand run of 2 Jan while refreshing others.json.
- Root cause: each row rested on one tracker. The offer size was typed as the price, and the size was then worked out from that wrong price, so the row agreed with itself. Nothing required a second source. Planned closing dates were never rechecked for early closure.
- Fix: every buyback row rechecked (IPO Guru with Chittorgarh, company filings or an outlet); Emami and Atul dropped; 8 buybacks, 4 rights issues and 3 NCDs added. Correction item in updates.json.
- Check: audit.py fails on any others.json row that rests on one source (old file: all five wrong rows, among others; fixed: 0). It also fails when price × the share count in the note differs from the size by more than 2%; that alone did not catch these five, because their size had been worked out from the wrong price.
- Rule change: every row names two sources (or the company's filing) that were compared for price, size and dates; buyback and rights rows state the share count where a source gives it, so the check can run; a window's planned closing date is rechecked for early closure on each refresh.
- Principles: P1 (an input must be stored as the source states it, not derived from another stored figure), P3.

## L37 · 2 Jan 2027 · Two pipeline pages stopped at old accounts after the company had filed newer ones
- What happened: PhonePe's page ended at the six months to September 2025 although its addendum of 8 Dec 2026 (SEBI) gave FY26 and the six months to September 2026 (first half-year profit, ₹201.16 cr). AGS Health's ended at March 2025, showed no borrowings and gave its approval 12 months, although its updated draft of 7 Aug 2026 (SEBI) showed ₹4,238.81 cr of borrowings, the issue split and the confidential route (18 months). NPCI's 31 Dec change to its UPI share limit, a risk in PhonePe's draft, was also missed. Found by the 18:07 hourly run.
- Root cause: enrichment looks only for companies with no entry in financials.json; nothing looked for newer filings by companies that already had one.
- Fix: both rebuilt from the documents on SEBI's site. AGS Health shows FY26 alone, because FY25 and FY24 were standalone accounts and FY26 is the whole group (a growth rate between them would mislead).
- Check: audit.py warns and names every pipeline company whose newest accounts are more than 12 months old (old data: PhonePe and AGS Health among them). It is a warning, not a failure, because some drafts have no newer accounts.
- Rule change: the first hourly run of each day reads SEBI's Filings > Public issues list (sebi.gov.in/sebiweb/home/HomeAction.do?doListing=yes&sid=3&ssid=15&smid=10; a plain download works) for new drafts, updated drafts and addenda, and updates the company the same run, whether or not it already has an entry.
- Principles: P3 (stored accounts need a freshness limit), P6 (never compare standalone with consolidated figures).
- Same review: PhonePe's study said of FY24, a loss year, that "that year's profit leaned on" other income (js/study.js, the L17 fault in another line). It now says the loss would have been larger without it; audit.py fails if the old fixed wording returns (old script: 1 error; fixed: 0). Principle P9.

## L38 · 2 Jan 2027 · A record date "TBA" that will never come, and words that no longer fit the page
- What happened: /buyback/ showed "TBA" as the record date of every open-market buyback, although the same page says an open-market buyback has no record date; closed offers were listed above open ones, and some share counts used Western commas (6,896,551). Pipeline IPO pages said the financial table was "below" the quick answers (since the new layout it is above them) and "Proposed size: Not disclosed" even when the draft gives the fresh issue and the number of shares on sale. The UPI mandate guide never said what a mandate or ASBA is. Found by the QA sweep's read-through.
- Root cause: one helper printed "TBA" for any empty date, whether unknown or not applicable; text that points to a place on the page was not reread when the layout changed.
- Fix: "None (open market)", rows ordered open, upcoming, announced, closed, Indian commas (tools/make_others.py, others.json); quick answer names the Financials section (tools/make_pages.py); tile reads "Total not set yet" (js/ipo2.js v=0102d); guide explains both terms.
- Check: audit.py fails on an open-market row with record date TBA and on Western commas in an others.json note (old page and file: errors; fixed: 0).
- Principle: "not known yet" and "does not apply" are different facts and need different words (P2); name a section, never "above" or "below".

## L39 · 2 Jan 2027 · Losses shown as negative profits; a lender's page left half empty; aggregators still named as sources
- What happened: (1) six loss-making pipeline pages (Zepto, Razorpay, Acko, Battery Smart, Cult.fit, Tablespace) showed "Latest profit ₹-5,905.2 cr": a loss called a profit, with the minus sign after the ₹. Full years read "period to 31-Mar-26". (2) Arohan Financial Services showed only profit and total assets, to March 2025, though its draft on SEBI's site gives every series to December 2025. (3) Five rows on the buyback, rights and OFS pages named Multibagg or a grey-market tracker as a source. Found by Dobbie's manager.
- Root cause: (1) the money helper in js/ipo2.js printed any sign after the ₹, and the tile label was fixed text (the L17 and P9 fault, in tiles this time). (2) The run compared news sites with each other, found no agreeing pair and left the figures out without opening the draft itself. (3) L25's list of weak sources was checked for the pipeline only, not for others.json.
- Fix: js/ipo2.js v=0102e ("Latest loss ₹5,905.19 cr", "year to 31-Mar-26", minus before ₹ everywhere); Arohan completed and Gaurik's total income added from their drafts on SEBI's site; the five rows re-sourced (Equity Bulls, Kotak Neo, IPO Guru, Free Press Journal, IPO Watch, IPOji).
- Check: tools/qa.py fails on a minus sign after ₹ on any page and on a loss called "Latest profit" (old script: all six pages fail; fixed: 0). audit.py fails on an aggregator or grey-market tracker named in others.json (old file: 5 errors; fixed: 0).
- Rule change: a series is left out for want of a second source only after the offer document on SEBI's site has been tried; that document counts alone. A weak-source list applies to every data file.
- Principles: P9 (signs before labels), P4, P6.
- Same review: the 14:07 run on 2 Jan found the lock busy and left its findings in the log book, but the 15:07 run read them only after its first publish, so Aggcon went out twice. Runs now read the last three "Scheduled tasks" rows before collecting (AUTOMATION.md step 3).

## L40 · 2 Jan 2027 · Two nearly equal margins rounded to different whole numbers
- What happened: once Arohan's full accounts were in, its study said "margins narrowed", kept "about ₹6 (FY23: kept ₹7)" and the chart showed 7% against 6%, while the year table gave 6.5% for both years. Found by Dobbie's manager reading the page before it was published.
- Root cause: js/study.js rounded every margin to a whole rupee, so 6.48 and 6.50 landed on different sides, and called any difference, however small, "narrowed" or "widened".
- Fix: margins keep one decimal in the summary, and in the chart when under 10%; when the two margins are within 0.1 point the summary and the explainer say "margins hardly changed" (js/study.js v=0102e).
- Check: tools/sweep.py opens the study on every IPO page and fails when the summary's margins are not in the year table, or when it says "narrowed" or "widened" beside two equal margins (old script: 137 mismatches; fixed: 0).
- Principles: P2, P5.

## L41 · 2 Jan 2027 · Pipeline pages that never said what the company does; rights issues already closed counted as "being raised"
- What happened: (1) 39 of 54 pipeline pages (e.g. Imarticus Learning, Royal Chain) did not say what the company does, although a checked note was stored for each. (2) Companies filed under "Other" were compared with "6 recent other IPOs ... from the same sector": companies under "Other" are unrelated, so there is no shared sector. (3) /rights-issue/ said ₹580.48 cr was the "total being raised", but ₹202.22 cr of it belonged to five issues that had closed; closed rows sat above open ones; two closed issues and one open one showed "TBA" as the last day to sell rights; and the buyback, rights and NCD page titles said only 2026 although rows run into 2027. Found by the QA sweep's read-through.
- Root cause: (1) the 31 Dec page layout stopped printing the old fact rows, and the note was only in them; no check asked whether each page still says what the company does. (2) "Other" is the absence of a sector but was treated as one. (3) the L38 fix was made on the buyback page only, and the year in the titles was typed by hand.
- Fix: a "What we know so far" chapter with the note and its source on every pipeline page; no sector record for "Other" (tools/make_pages.py, js/ipo2.js v=0102f). Rights page counts only open and upcoming issues, lists closed ones last and says "Not confirmed" where no two sources agree; titles take their years from the rows (tools/make_others.py). Last day to sell added for Om Metallogic (23 Dec 2026) and Womancart (11 Jan 2027), each from two sources.
- Check: qa.py fails when a pipeline page does not show its stored note, or shows a sector record for "Other" (old pages: 3 problems on two pages; fixed: 0). audit.py fails on a title that leaves out a year its rows cover, on "TBA" or "total being raised" on the rights page, and warns on a closed row above an open one (old pages: 5 errors, 1 warning; fixed: 0).
- Principles: P2, P4. When a page layout is replaced, list what the old one showed and account for every item; a fix made on one page is made on its sister pages in the same run.

## L42 · 2 Jan 2027 · Rights prices shown with one decimal, a fix never carried to the sister pages
- What happened: /rights-issue/ showed "₹4.6" (Avio Smart Market Stack) and "₹311.4" (JTL Defence), while every IPO page and table writes a price as ₹4.60. The figures were right; the format was not. Found by Dobbie's manager reading the page.
- Root cause: Bug #57 (1 Jan) set the two-decimal format in tools/make_pages.py and tools/chrome.py only; the buyback, rights and OFS pages have their own price helper in tools/make_others.py, which cut trailing zeros, and no check looked at the format.
- Fix: that helper writes whole rupees or exactly two decimals.
- Check: audit.py fails on a one-decimal price on the buyback, rights and OFS pages (old page: 2 errors; fixed: 0).
- Principles: P6 (one method, everywhere); L41's rule again: a fix made on one page is made on its sister pages in the same run.
