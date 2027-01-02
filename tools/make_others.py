import re
"""Builds /buyback/, /rights-issue/, /ncd/, /ofs/, /subscription/, /about/, /disclaimer/, /contact/, /privacy/, /terms/."""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
from chrome import page, esc, themed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = json.load(open(os.path.join(ROOT, "others.json")))
EMAIL = "contact@ipoatlas.in"
OPERATOR = "Sinha & Sinha Associates"


def d(s):
    if not s: return "TBA"
    return datetime.date.fromisoformat(s).strftime("%d %b %Y")


def rs(v, dec=2):
    if v is None: return "TBA"
    # a price a share: whole rupees, or exactly two decimals (₹4.60, not ₹4.6), as on the IPO pages (L42)
    return "₹" + (f"{v:,.{dec}f}" if isinstance(v, float) and v != int(v) else f"{int(v):,}")


def cr(v):
    return "TBA" if v is None else f"₹{v:,.2f}".rstrip("0").rstrip(".") + " cr"


def per(o,c):
    return "TBA" if not o and not c else f"{d(o)} – {d(c)}"


def pill(o, c, default="Announced"):
    return f'<span class="spill up" data-open="{o or ""}" data-close="{c or ""}" data-def="{default}">{default}</span>'


def write(rel, html):
    p = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(themed(re.sub(r"(?<![A-Za-z])Rs\.? ?(?=\d)", "₹", html)))


asof = d(O["updated_at"][:10])
NOTE = f'<p class="small">Compiled from company filings and the news sources named on each row. Last checked {asof}. Always confirm dates and prices in the company\'s offer document before acting.</p>'
pages = []

# ---------- Buyback ----------
# an open-market buyback has no record date at all, so "TBA" would promise one; list order: open, upcoming, announced, closed
_today = (datetime.datetime.utcnow() + datetime.timedelta(hours=5, minutes=30)).date().isoformat()
def _yrs(k):   # the years the listed rows cover, for page titles ("2026 and 2027"), never typed by hand (L41)
    return " and ".join(sorted({str(r[x])[:4] for r in O[k] for x in ("open", "close", "nonretail", "retail") if r.get(x)}))
def _bbkey(r):
    o, c = r["open"], r["close"]
    g = 2 if not o else 3 if c and c < _today else 1 if o > _today else 0
    return (g, c or "9999") if g != 3 else (3, "".join(chr(255 - ord(x)) for x in c))
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td>{esc(r['type'])}</td>
<td class="num">{rs(r['price'])}</td><td class="num">{cr(r['size'])}</td><td class="num">{'None (open market)' if r['type'] == 'Open market' and not r['record'] else d(r['record'])}</td>
<td class="num">{per(r['open'],r['close'])}</td><td>{pill(r['open'], r['close'], 'Record date set' if r['record'] else 'Announced')}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in sorted(O["buyback"], key=_bbkey))
body = f"""<div class="stats"><div><b>{len(O['buyback'])}</b><span>buybacks tracked</span></div>
<div><b>{sum(1 for r in O['buyback'] if r['type']=='Tender offer')}</b><span>tender offers</span></div>
<div><b>{cr(sum(r['size'] for r in O['buyback']))}</b><span>total buyback value</span></div></div>
<div class="card scroll"><table><thead><tr><th>Company</th><th>Type</th><th>Buyback price</th><th>Size</th><th>Record date</th><th>Offer period</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>How a buyback works</h2>
<div class="card"><p><b>Tender offer:</b> the company offers to buy shares at a fixed price, usually above the market price. Only people holding shares on the <b>record date</b> can take part. Because the company buys a fixed number of shares, it may accept only part of what you offer (the "acceptance ratio"); retail holders (holding up to ₹2 lakh of the shares) have a reserved 15% of the offer.</p>
<p><b>Open market:</b> the company buys through the stock exchange over a period of weeks, up to a maximum price. There is no record date and nothing to apply for.</p>
<p class="small">Tax: since Budget 2026, buyback proceeds are taxed as capital gains for the shareholder (between October 2024 and then they were taxed as dividends). Check with your tax adviser.</p></div>"""
write("buyback/index.html", page("buyback/", f"Share buybacks in India {_yrs('buyback')}: price, record date, offer period | IPO Atlas",
      "Current and upcoming share buybacks on NSE and BSE: buyback price, size, record date and tender period.",
      "Share buybacks", "Tender-offer and open-market buybacks: the price, the size, the record date and the offer window.", body, "Others · Buyback"))
pages.append("buyback/")

# ---------- Rights ----------
# closed issues go last and are not "being raised"; an unknown last day to sell is "Not confirmed", never "TBA" (L41)
_closed = lambda r: bool(r["close"] and r["close"] < _today)
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td class="num">{rs(r['price'])}</td>
<td>{esc(r['ratio'])}</td><td class="num">{cr(r['size'])}</td><td class="num">{d(r['record'])}</td><td class="num">{per(r['open'],r['close'])}</td>
<td class="num">{d(r['renounce']) if r['renounce'] else 'Not confirmed'}</td><td>{pill(r['open'], r['close'])}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in sorted(O["rights"], key=_bbkey))
body = f"""<div class="stats"><div><b>{len(O['rights'])}</b><span>rights issues tracked</span></div>
<div><b>{sum(1 for r in O['rights'] if not _closed(r))}</b><span>open or upcoming</span></div>
<div><b>{cr(round(sum(r['size'] for r in O['rights'] if not _closed(r)), 2))}</b><span>planned by open and upcoming issues</span></div></div>
<div class="card scroll"><table><thead><tr><th>Company</th><th>Rights price</th><th>Ratio</th><th>Size</th><th>Record date</th><th>Issue period</th><th>Last day to sell rights</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>Rights issue calculator</h2>
<div class="card"><p class="small">How many rights shares you can apply for, what it costs, and the average price you'd end up holding at.</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
<label>Shares you hold<br><input id="rh" type="number" value="100" style="width:100%;padding:8px"></label>
<label>Your average buy price (₹)<br><input id="rb" type="number" value="400" style="width:100%;padding:8px"></label>
<label>Ratio: rights shares<br><input id="ra" type="number" value="3" style="width:100%;padding:8px"></label>
<label>for every … held<br><input id="rr" type="number" value="2" style="width:100%;padding:8px"></label>
<label>Rights price (₹)<br><input id="rp" type="number" value="311.40" style="width:100%;padding:8px"></label></div>
<p id="rout" style="font-size:16px;margin-top:12px"></p></div>
<script>(function(){{const g=i=>+document.getElementById(i).value||0;function c(){{const h=g('rh'),b=g('rb'),a=g('ra'),r=g('rr'),p=g('rp');if(!r){{return}}const n=Math.floor(h*a/r),cost=n*p,avg=(h*b+cost)/(h+n||1);
document.getElementById('rout').innerHTML=`You can apply for <b>${{n.toLocaleString('en-IN')}}</b> rights shares, costing <b>₹${{cost.toLocaleString('en-IN',{{maximumFractionDigits:0}})}}</b>. Your holding becomes ${{(h+n).toLocaleString('en-IN')}} shares at an average of <b>₹${{avg.toFixed(2)}}</b>.`}}
['rh','rb','ra','rr','rp'].forEach(i=>document.getElementById(i).addEventListener('input',c));c()}})();</script>
<h2>What a rights issue means</h2>
<div class="card"><p>A listed company offers new shares to its existing shareholders, in proportion to what they hold on the record date, usually at a discount to the market price. The entitlement (the "RE") is credited to your demat account. You can apply, sell the entitlement on the exchange by the last day to sell rights (called the renunciation date), or let it lapse. If you do nothing, you get no money for the entitlement and your share of the company shrinks.</p></div>"""
write("rights-issue/index.html", page("rights-issue/", f"Rights issues in India {_yrs('rights')}: price, ratio, record date | IPO Atlas",
      "Current and upcoming rights issues on NSE and BSE: rights price, entitlement ratio, record date, issue and renunciation dates, with a calculator.",
      "Rights issues", "New shares offered to existing shareholders: the price, the ratio, and every date that matters.", body, "Others · Rights issue"))
pages.append("rights-issue/")

# ---------- NCD ----------
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td>{esc(r['yield'])}</td><td>{esc(r['tenure'])}</td>
<td>{esc(r['rating'] or 'See offer document')}</td><td class="num">{cr(r['size'])}</td><td class="num">{per(r['open'],r['close'])}</td>
<td>{pill(r['open'], r['close'])}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in sorted(O["ncd"], key=_bbkey))
body = f"""<div class="card scroll"><table><thead><tr><th>Issuer</th><th>Effective yield</th><th>Tenure</th><th>Credit rating</th><th>Issue size</th><th>Issue period</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>Reading an NCD issue</h2>
<div class="card"><p>A non-convertible debenture is a bond: you lend the company money for a fixed term and receive interest. Each issue has several <b>series</b> with different tenures and payout frequencies (monthly, annual, or all at maturity). The <b>credit rating</b> is the agency's view of how likely you are to be repaid: AAA is strongest, A and below carry noticeably more risk. Higher yields usually mean higher risk.</p>
<p>NCDs are listed, but trading volumes are often thin, so selling before maturity can be hard. They carry <b>no deposit insurance</b> and no government guarantee. Interest is taxed at your slab rate.</p></div>"""
write("ncd/index.html", page("ncd/", f"NCD public issues in India {_yrs('ncd')}: yield, rating, dates | IPO Atlas",
      "Current and upcoming NCD (non-convertible debenture) public issues: effective yield, tenure, credit rating, size and issue dates.",
      "NCD issues", "Corporate bond issues open to the public: the yield, the rating and the dates.", body, "Others · NCD"))
pages.append("ncd/")

# ---------- OFS ----------
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td>{esc(r['seller'])}</td><td class="num">{rs(r['floor'])}</td>
<td>{esc(r['stake'])}</td><td>{esc(r['size'])}</td><td class="num">{d(r['nonretail'])}</td><td class="num">{d(r['retail'])}</td>
<td>{pill(r['nonretail'], r['retail'] or r['nonretail'])}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in O["ofs"])
body = f"""<div class="card scroll"><table><thead><tr><th>Company</th><th>Seller</th><th>Floor price</th><th>Stake offered</th><th>Size</th><th>Non-retail day</th><th>Retail day</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>How an OFS works</h2>
<div class="card"><p>In an offer for sale, a promoter (often the Government of India) sells part of its stake in an already-listed company through the stock exchange. Non-institutional and institutional investors bid on day one; retail investors bid on day two. The <b>floor price</b> is the minimum bid and is usually at a discount to the market price. At least 10% of the offer is reserved for retail investors, who can bid at the cut-off price. The company itself receives no money: the proceeds go to the seller.</p></div>"""
write("ofs/index.html", page("ofs/", f"Offer for sale (OFS) in India {_yrs('ofs')}: floor price, dates | IPO Atlas",
      "Promoter and government stake sales through the stock exchange (OFS): floor price, stake, size, and retail and non-retail dates.",
      "Offer for sale (OFS)", "Promoter and government stake sales on the exchange: floor price, stake and the two bidding days.", body, "Others · OFS"))
pages.append("ofs/")

# ---------- Live subscription ----------
body = """<div class="stats" id="substats"></div>
<div class="card scroll"><table><thead><tr><th>IPO</th><th>Bidding window</th><th>Status</th><th>Times subscribed (total)</th><th style="min-width:200px">Demand</th></tr></thead><tbody id="subbody"><tr><td colspan="5">Loading…</td></tr></tbody></table></div>
<p class="small" id="subasof"></p>
<div class="lock"><b>Category-wise demand (QIB, NII, retail), the demand test and how it feeds the IPO score</b> are in the full analysis, free for members. <a href="/#pricing">Join free →</a></div>
<h2>What subscription numbers tell you</h2>
<div class="card"><p>"Times subscribed" compares the shares bid for with the shares on offer. 10× means bids for ten times the available shares. Strong institutional (QIB) demand is usually the most telling sign, because these are professional investors who have read the prospectus closely. Very high retail demand means your chance of getting an allotment falls: allotment is by lottery among retail applicants when an issue is oversubscribed.</p></div>
<script>
document.addEventListener('ipodata',()=>{const D=window.__D,e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const t=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10),f=s=>s?new Date(s+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}):'TBA';
 const hr=new Date(Date.now()+5.5*3600e3).getUTCHours();
 const st=u=>!u.open?'Announced':t<u.open?'Upcoming':(!u.close||t<u.close||(t===u.close&&hr<17))?'Open':(u.listing&&t>=u.listing)?'Listed':'Closed';
 const L=D.upcoming.map(u=>({...u,s:st(u)})).filter(u=>u.s!=='Announced').sort((a,b)=>({Open:0,Closed:1,Upcoming:2,Listed:3}[a.s]-{Open:0,Closed:1,Upcoming:2,Listed:3}[b.s])||String(a.open).localeCompare(String(b.open)));
 const mx=Math.max(1,...L.map(u=>u.sub||0));
 document.getElementById('subbody').innerHTML=L.map(u=>{const cls=u.s==='Open'?'open':u.s==='Upcoming'?'up':'closed';
  const w=u.sub?Math.max(3,Math.log10(1+u.sub)/Math.log10(1+mx)*100):0;
  return `<tr><td><a href="/ipo/${String(u.name).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}/"><b>${e(u.name)}</b></a><div class="small">${e(u.sector)}</div></td><td class="num">${f(u.open)} – ${f(u.close)}</td>
  <td><span class="spill ${cls}">${u.s==='Open'?'<i></i>':''}${u.s}</span></td><td class="num"><b style="font-size:17px">${u.sub!=null?(+u.sub).toFixed(2)+'×':'—'}</b></td>
  <td>${u.sub!=null?`<div style="background:#eef1f0;border-radius:6px;height:12px"><div style="width:${w}%;height:12px;border-radius:6px;background:linear-gradient(90deg,#3FA586,#d9a441)"></div></div>`:(u.s==='Open'?'<span class="small">First figures by this evening</span>':u.s==='Closed'?'<span class="small">Final count awaited</span>':'<span class="small">Bidding not started</span>')}</td></tr>`}).join('');
 const op=L.filter(u=>u.s==='Open'),sb=L.filter(u=>u.sub!=null);
 document.getElementById('substats').innerHTML=`<div><b>${op.length}</b><span>open for bidding today</span></div><div><b>${sb.length?Math.max(...sb.map(u=>u.sub)).toFixed(1)+'×':'—'}</b><span>highest demand (${sb.length?e(sb.sort((a,b)=>b.sub-a.sub)[0].name):'—'})</span></div><div><b>${sb.filter(u=>u.sub>=10).length}</b><span>issues above 10×</span></div>`;
 document.getElementById('subasof').textContent='Figures as of '+(window.IA?IA.fmtTime(D.updated_at||D.as_of):(D.updated_at||D.as_of))+'. '+(op.length?'Updated through the day while issues are open; closed issues show their closing figure.':'No issue is open for bidding now: these are closing figures, counted by the exchanges after bidding ended.')+' Bar length uses a log scale so small and huge numbers both stay readable.';
});
</script>"""
write("subscription/index.html", page("subscription/", "Live IPO subscription status today | IPO Atlas",
      "Live subscription status for open and recently closed Indian mainboard IPOs: times subscribed, bidding window and demand.",
      "Live IPO subscription", "How many times each open and recently closed IPO has been subscribed, updated through the day.", body, "IPO · Live subscription"))
pages.append("subscription/")

# ---------- Company pages ----------
CO = {
 "about": ("About IPO Atlas", "Who runs IPO Atlas: Sinha & Sinha Associates, a Kolkata firm of a Company Secretary, a Chartered Accountant and a Cost & Management Accountant.",
  f"""<div class="card ab-intro" id="firm"><img src="/assets/ss-logo.svg" alt="Sinha &amp; Sinha Associates, Financial Consultants" width="280" height="68" style="display:block;height:68px;width:auto;margin:0 0 14px"><p style="margin:0;font-size:17px;line-height:1.7">IPO Atlas is built and run by <b>Sinha &amp; Sinha Associates</b>, a Kolkata firm that brings together <b>banking, audit and corporate compliance</b>. Between us we have sat on every side of an IPO: the lender appraising the company, the auditor signing its accounts, the analyst rating its credit, and the Company Secretary taking it through SEBI and the stock exchanges. IPO Atlas is that experience turned into one clear, honest place to study every Indian IPO.</p></div>
<div class="card" style="margin:14px 0;background:#f6fbf9;border-color:#cfe6dd"><p style="margin:0;font-size:15px;line-height:1.65"><b>An investor-education platform.</b> IPO Atlas exists to help people understand how Indian IPOs and other listed securities work, including buybacks, rights issues, offers for sale and NCDs. It does not deal in securities, manage money or take bids. Its content is prepared in good faith, to the best of our knowledge, from offer documents, stock exchange disclosures, the Companies Act and SEBI regulations, circulars and guidelines, other applicable laws, and the published views of market professionals, as they stand at the time of writing. We work to keep it accurate and current, but rules, data and market conditions change, and we cannot guarantee that every item is complete, error-free or up to date. Nothing on IPO Atlas is an offer, a solicitation, a recommendation or investment advice. <a href="/disclaimer/">Full disclaimer</a></p></div>
<div class="pillars"><div><span></span><b>Banking &amp; credit</b><small>Appraising companies the way lenders and rating agencies do</small></div><div><span></span><b>Audit &amp; accounting</b><small>Reading financial statements line by line, across industries</small></div><div><span></span><b>Compliance &amp; governance</b><small>SEBI, stock exchange and company law, from the inside</small></div></div>
<h2 id="team">The team</h2>
<div class="team">
 <div class="tm"><div class="mono">PS</div><div><h3>CS Pritthish Sinha</h3><div class="role">Founding Partner · Company Secretary <span class="yrs">13+ years</span></div>
  <p>A Company Secretary with more than <b>13 years</b> of experience across corporate governance, securities-law compliance and the underwriting of retail assets, namely Business Loans (BL) and LACR products. As Company Secretary at organisations including <b>Constantia Flexibles</b> and <b>Manikaran Power Limited</b>, he has overseen board and shareholder processes, SEBI and stock-exchange compliance, and statutory filings under the Companies Act.</p>
  <p>In banking, he rose from <b>Credit Manager at HDFC Bank</b> to <b>Area Credit Manager at IndusInd Bank</b> in under two years, leading a credit team underwriting retail assets, BL and LACR products, across eastern India. Today he advises clients on secretarial, legal, financial-analysis and banking matters, and sets the standard IPO Atlas follows: read every offer document the way a regulator and a lender would.</p>
  <div class="tags"><span>Corporate governance</span><span>SEBI ICDR &amp; LODR</span><span>Secretarial &amp; ROC</span><span>Retail asset underwriting</span></div></div></div>
 <div class="tm"><div class="mono">AS</div><div><h3>CA Anirban Sinha</h3><div class="role">Partner · Chartered Accountant <span class="yrs">11 years</span></div>
  <p>A Chartered Accountant with <b>11 years</b> of experience across consulting, healthcare and banking. His career spans leading hospital groups, including <b>Fortis</b> and <b>Apollo Gleneagles</b>, and banking at <b>HDFC Bank</b>, giving him first-hand insight into how large organisations report, fund and control their finances.</p>
  <p>He leads the firm's audit, assurance and tax practice, and brings an auditor's discipline to every IPO study on the site: testing what the numbers show, and noting what they leave out.</p>
  <div class="tags"><span>Audit &amp; assurance</span><span>Tax &amp; GST</span><span>Healthcare finance</span><span>Banking</span></div></div></div>
 <div class="tm"><div class="mono">SS</div><div><h3>CMA Subir Singh</h3><div class="role">Partner · Financial Strategy <span class="yrs">12 years</span></div>
  <p>A Cost &amp; Management Accountant with <b>12 years</b> of experience in credit, ratings and banking. At <b>CRISIL</b> and <b>HSBC</b>, he assessed the financial strength of businesses across a broad range of industries.</p>
  <p>He leads the firm's financial-planning work and shapes the valuation and risk lens of IPO Atlas: how a company's debt, cash flows and pricing stand against its peers.</p>
  <div class="tags"><span>Credit &amp; ratings</span><span>Financial analysis</span><span>Cost &amp; management accounting</span><span>Financial planning</span></div></div></div>
</div>
<div class="card exp"><span class="small"><b class="cy">36+ years</b> of combined experience across</span><div>HDFC Bank · IndusInd Bank · HSBC · CRISIL · Fortis · Apollo Gleneagles · Constantia Flexibles · Manikaran Power</div><p class="small" style="margin:8px 0 0">Names show where the team has worked. They are not clients or endorsements of IPO Atlas.</p></div>
<h2>What we believe</h2>
<div class="card"><ul style="margin:0;padding-left:20px;line-height:1.9"><li><b>Show the working.</b> Every score, ratio and chart on IPO Atlas can be traced back to the offer document or exchange data.</li><li><b>No grey market numbers.</b> We follow SEBI's advisories and use offer documents and exchange filings, with every news source named.</li><li><b>Independent.</b> We never take money to feature or rate an IPO, and our analysis is kept separate from any client work.</li><li><b>Plain language.</b> If a first-time investor can't follow it, we haven't explained it well enough.</li></ul></div>
<h2>What's free, and what's not</h2>
<div class="card"><p style="margin:0">The calendar, pipeline, live subscription, company studies, listed-IPO tracker and tools are free for everyone. The full analysis of each IPO (Atlas score from 14 power points, price check and listing outlook) is free with a member account. The Expert Panel, coming soon, will be the only paid service. The firm's professional services are listed on the <a href="/services/#firm">Services</a> page.</p></div>
<div class="card"><b>Important</b><p class="small" style="margin:4px 0 0">IPO Atlas and Sinha &amp; Sinha Associates are not registered with SEBI as an investment adviser or research analyst, and do not give personalised investment advice or recommend specific shares, IPOs or funds. Everything on this site is information and education. Contact: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p></div>
<style>.ab-intro{{border-left:4px solid #d9a441}}.pillars{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:16px 0}}.pillars div{{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px}}.pillars span{{font-size:24px}}.pillars b{{display:block;margin:6px 0 2px;font-size:16px}}.pillars small{{color:var(--mute)}}
.team{{display:grid;gap:16px;margin-top:12px}}.tm{{display:grid;grid-template-columns:96px minmax(0,1fr);gap:20px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px}}
.mono{{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;font:700 32px 'Source Serif 4',Georgia,serif;color:#f3c56b;background:radial-gradient(circle at 30% 25%,#1d4a42,#0d2b27);box-shadow:0 0 0 3px #fff,0 0 0 5px #d9a441}}
.tm h3{{margin:0;font:700 22px 'Source Serif 4',Georgia,serif}}.role{{color:#a8701a;font-weight:600;font-size:14px;margin:2px 0 8px}}.tm p{{margin:8px 0;line-height:1.7}}
.yrs{{display:inline-block;margin-left:8px;background:#0d2b27;color:#f3c56b;border-radius:12px;padding:2px 9px;font-size:12px;font-weight:700;vertical-align:1px}}.exp .cy{{color:#f3c56b;font-size:15px}}.tags{{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}}.tags span{{background:var(--mintS);color:#1f6b55;border-radius:14px;padding:4px 10px;font-size:12.5px;font-weight:600}}
.exp{{background:linear-gradient(135deg,#0d2b27,#16443d);color:#e8f4f0;border:0}}.exp .small{{color:#a9cdc1!important}}.exp div{{font:600 16px Inter,sans-serif;color:#fff;margin-top:6px;line-height:1.7}}
@media(max-width:600px){{.tm{{grid-template-columns:1fr;text-align:left}}.mono{{width:72px;height:72px;font-size:24px}}}}</style>"""),
 "contact": ("Contact us", "How to reach IPO Atlas.",
  f"""<div class="card"><p>Questions, corrections or feedback? We read everything.</p>
<p style="font-size:18px"><a href="mailto:{EMAIL}"><b>{EMAIL}</b></a></p>
<p><b>Spotted a wrong number?</b> Tell us the IPO name and the figure; we check corrections against the offer document and fix them quickly.</p>
<p><b>Advertising and partnerships:</b> write to the same address with "Partnership" in the subject. We never sell placement inside our analysis or scores.</p>
<p class="small">Operated by {OPERATOR}, Kolkata, West Bengal, India.</p></div>"""),
 "disclaimer": ("Disclaimer", "Important information about the content on IPO Atlas.",
  f"""<div class="card"><p id="education"><b>An investor-education platform.</b> IPO Atlas exists to help people understand how Indian IPOs and other listed securities work, including buybacks, rights issues, offers for sale and NCDs. It does not deal in securities, manage money or take bids. Its content is prepared in good faith, to the best of our knowledge, from offer documents, stock exchange disclosures, the Companies Act and SEBI regulations, circulars and guidelines, other applicable laws, and the published views of market professionals, as they stand at the time of writing. We work to keep it accurate and current, but rules, data and market conditions change, and we cannot guarantee that every item is complete, error-free or up to date. Nothing on IPO Atlas is an offer, a solicitation, a recommendation or investment advice.</p>
<p><b>Not investment advice.</b> Everything on IPO Atlas, including scores, price checks and listing outlooks, is general information and education. It is not a recommendation to buy, sell or hold any security, and it does not consider your personal finances or goals.</p>
<p id="scores"><b>Educational scores only.</b> The scores, levels and listing outlooks on IPO Atlas are learning tools. They apply a fixed, published method to public information so readers can see how an IPO may be studied. They are not investment research, a rating, a recommendation or advice of any kind, and must not be read, relied on or used as a reason to apply for, buy, hold or sell any security. IPO Atlas is not registered with SEBI as a research analyst or investment adviser. Read the offer document, make your own decision and, if you need advice, consult a SEBI-registered adviser.</p>
<p><b>Not SEBI-registered.</b> IPO Atlas and its operator, {OPERATOR}, are not registered with the Securities and Exchange Board of India as an investment adviser or research analyst.</p>
<p><b>Accuracy.</b> Data comes from offer documents, stock exchange filings and reputable news sources, which we name. Figures may be delayed or contain errors, and dates and prices can change. Always confirm with the official offer document (DRHP, RHP, letter of offer) and the stock exchanges before acting.</p>
<p><b>Risk.</b> Investing in securities involves risk, including the loss of capital. Past listing performance does not predict future results.</p>
<p><b>No GMP.</b> We do not publish or use grey market premium figures.</p>
<p>Questions: <a href="mailto:{EMAIL}">{EMAIL}</a></p></div>"""),
 "refund": ("Refund and cancellation policy", "How cancellations and refunds work for IPO Atlas paid features.",
  f"""<div class="card"><p class="small">Last updated 22 December 2026. Operator: {OPERATOR}, Kolkata, India.</p>
<p><b>Free features.</b> Browsing and member sign-up are free, and members get 3 full analyses free. The full analysis is free for everyone until 31 January 2027 (launch offer); members who joined before 23 December 2026 keep unlimited reading, as promised at the time, and members who joined from 23 to 31 December 2026 keep the full analysis free until 31 March 2027. Nothing is charged without your clear confirmation at checkout.</p>
<p><b>Chai Pass (₹5/month).</b> Unlocks unlimited reading immediately for the month paid, so that month is not refundable once active, except for a duplicate or failed payment. Cancel any time to stop the next renewal.</p>

<div id="voucher"><p><b>★ ₹500 service voucher (Founding Plus): terms and conditions.</b></p><ol>
<li>Available to members with an active, paid Founding Plus plan.</li>
<li>One voucher of ₹500 for every 12 months of membership, usable from the first paid month. Unused vouchers lapse at the end of each 12-month period and do not carry over.</li>
<li>To use it, quote your IPO Atlas Member No. when you send an enquiry on the <a href="/services/">Services page</a>, before the engagement is confirmed. ₹500 is taken off the professional fee of that service.</li>
<li>It applies to Sinha &amp; Sinha Associates' professional fees only, not to government or statutory fees, taxes or out-of-pocket costs.</li>
<li>It cannot be exchanged for cash, transferred, split across services or combined with another discount.</li>
<li>If the plan is cancelled or lapses, an unused voucher ends with it.</li>
<li>Sinha &amp; Sinha Associates may decline an engagement under its professional rules; the voucher then stays unused for that period.</li></ol></div>
<p><b>Wallet credit.</b> Referral credit is a promotional balance for IPO Atlas features. It is not cash, cannot be withdrawn or transferred, and is not refundable.</p>
<p><b>Pay as you go (₹9, one time).</b> Gives 2 IPO picks, to be used within 30 days of payment. Each picked IPO includes its Study Pack, full analysis and allotment alert, and stays unlocked until that IPO lists (for an IPO that has already listed, 30 days from the pick). A pick is final: it cannot be changed or moved to another company, and new IPOs need a new payment. Unused picks lapse after 30 days. Because access is delivered instantly, the payment is not refundable once a pick is used; if an alert is not sent because of our error, or a picked IPO is withdrawn before allotment, we refund the ₹9 in full.</p>
<p><b>Founding Pass (₹49/month early-bird price for members who join by 31 March 2027; ₹69/month from 1 April 2027) and Founding Plus (₹99/month).</b> All plans are billed monthly through Autopay: UPI Autopay, a card or a netbanking e-mandate, set up once at checkout. Your bank or UPI app sends a pre-debit notice before each renewal. Pay as you go (₹9) is a one-time payment and never renews. You can turn off Autopay any time from My account → Membership ("Turn off Autopay"), from your UPI app's mandate settings, or by writing to us. Cancelling stops the next renewal; you keep access until the end of the month already paid. No partial refunds for a month already started. The Founding Pass includes 5 Study Packs and 5 allotment alerts a calendar month; unused ones do not carry over.</p>
<p><b>Duplicate or failed payments.</b> If you are charged twice or a payment fails but money is debited, write to us with the transaction reference and we refund it within 7 working days.</p>
<p><b>How refunds are paid.</b> To the original payment method, through our payment gateway. Banks may take 5–7 working days to show it.</p>
<p>Contact: <a href="mailto:{EMAIL}">{EMAIL}</a></p></div>"""),
 "delivery": ("Delivery policy", "How IPO Atlas delivers its digital services after payment.",
  f"""<div class="card"><p class="small">Last updated 22 December 2026. Operator: {OPERATOR}, Kolkata, India.</p>
<p><b>Nothing is shipped.</b> IPO Atlas sells digital services only. No physical goods are delivered.</p>
<p><b>Instant access.</b> The Chai Pass, Founding / Atlas Pass and Founding Plus (with its numbered Member Card) are activated on your IPO Atlas account as soon as the payment is confirmed, usually within a minute. You sign in with the same email you paid with.</p>
<p><b>Study Packs</b> download in your browser immediately as a designed PDF.</p>
<p><b>Allotment alerts</b> are emailed on the allotment date of the IPO you chose (after 6 pm IST), with a listing-day reminder on the listing morning.</p>
<p><b>Didn't get access?</b> Write to <a href="mailto:{EMAIL}">{EMAIL}</a> with your payment reference and we will fix it within one working day, or refund you as set out in our <a href="/refund/">refund policy</a>.</p></div>"""),
 "privacy": ("Privacy policy", "How IPO Atlas handles your personal information.",
  f"""<div class="card"><p class="small">Last updated 22 December 2026. Operator: {OPERATOR}, Kolkata, India.</p>
<p><b>What we collect.</b> If you join as a member, we store your email address so you can sign in. If you fill in your profile, we also store the first name, last name, date of birth and education you enter; only you can see them, and you can change or clear them on your profile page at any time. To fix faults, the site also records technical error messages (the page, the error text and the browser type), without your name or email. If you join the Expert Panel waitlist, we store that request. If you write a review, we store it with the name and city you choose to show. If you send a service enquiry, we store your name, contact details and message, and use them only to reply to that enquiry. We do not collect payment details on this site.</p>
<p><b>What your browser keeps.</b> The site stores small items in your browser (for example the date of your last visit, so we can show what changed). These stay on your device.</p>
<p><b>Who processes it.</b> Sign-in and member data are stored with Supabase (our database provider). The site is hosted on GitHub Pages. Sign-in emails are sent through our email provider. We do not sell your data or share it for advertising.</p>
<p><b>Professional services.</b> Service enquiries go to Sinha &amp; Sinha Associates, the firm that runs IPO Atlas, and are handled under the firm's professional confidentiality obligations.</p>
<p><b>Payments.</b> When paid features open, payments are handled by a regulated payment gateway. We receive a payment confirmation and reference, never your card number or UPI PIN.</p>
<p><b>Visit counts.</b> To see how many people use IPO Atlas, each page view is counted anonymously: the page address, the referring website, the type of device (phone, tablet or desktop) and a random visitor number stored in your browser. We do not use advertising or tracking cookies, and we do not store IP addresses for this. You can clear the number any time by clearing your browser's site data.</p>
<p><b>Your choices.</b> You can ask us to delete your account and email at any time by writing to <a href="mailto:{EMAIL}">{EMAIL}</a>. We'll confirm once it's done.</p>
<p><b>Changes.</b> If this policy changes, we'll update the date above.</p></div>"""),
 "terms": ("Terms of use", "The terms for using IPO Atlas.",
  f"""<div class="card"><p class="small">Last updated 29 December 2026. IPO Atlas is operated by {OPERATOR}, Kolkata, India.</p>
<p><b>Using the site.</b> You may use IPO Atlas for your personal, non-commercial information. Please don't copy our data or analysis in bulk, scrape the site, or republish it without permission.</p>
<p><b>Membership and paid plans.</b> Free membership needs a working email address; keep your sign-in to yourself, and we may close accounts that are misused. Some features need a paid plan (Chai Pass, Founding Pass, Founding Plus) or a one-time Pay as you go payment. Prices are shown before you pay. Monthly plans renew automatically through Autopay (UPI Autopay, card or netbanking e-mandate) until you cancel; your bank or UPI app sends a notice before each renewal. You can cancel any time from My account → Membership or your UPI app; access continues until the end of the month already paid. Refunds, duplicate payments and cancellations follow our <a href="/refund/">Refund and cancellation policy</a>. We will give at least 30 days' notice of any price change for an existing plan, and the early-bird price stays for Founding Members for as long as they remain members. Paid plans give access to educational tools and analysis only; they do not make IPO Atlas an investment adviser.</p>
<p><b>No advice.</b> Content is information and education only, as set out in the <a href="/disclaimer/">disclaimer</a>. This applies equally to paid plans and the free daily score. You are responsible for your own investment decisions.</p>
<p><b>Liability.</b> We work hard to keep the data accurate but give no guarantee. To the extent the law allows, we are not liable for losses arising from use of the site.</p>
<p><b>Law.</b> These terms are governed by the laws of India, with courts in Kolkata having jurisdiction.</p>
<p>Questions: <a href="mailto:{EMAIL}">{EMAIL}</a></p></div>"""),
}
for slug, (h1, sub, body) in CO.items():
    write(f"{slug}/index.html", page(f"{slug}/", f"{h1} | IPO Atlas", sub, h1, sub, body, "Company"))
    pages.append(f"{slug}/")
print("built", pages)

# ---------------- Guides (evergreen answers to urgent IPO questions) ----------------
GCSS = "<style>.gd p,.gd li{font-size:15.5px;line-height:1.65;color:#2f4a44}.gd h2{font:700 21px 'Source Serif 4',Georgia,serif;color:#0d2b27;margin:22px 0 8px}.gd ol,.gd ul{padding-left:22px}.gd .tip{background:#e3f4ec;border-left:4px solid #3FA586;border-radius:8px;padding:10px 14px}.gd .warn{background:#fff8e8;border-left:4px solid #d9a441;border-radius:8px;padding:10px 14px}.gl a{display:block;padding:14px 0;border-bottom:1px solid #eef3f1;text-decoration:none}.gl b{color:#0d2b27;font-size:16px}.gl span{display:block;color:#5b6f69;font-size:14px}</style>"
GFOOT = '<p class="small" style="margin-top:20px">Reviewed by the IPO Atlas team (Sinha &amp; Sinha Associates, Kolkata). Information and education only, not investment advice. IPO Atlas is not registered with SEBI and does not publish GMP. Rules and timelines can change; the exchange, your bank and the registrar have the final word.</p>'
GUIDES = [
 ("upi-mandate-not-received", "UPI mandate not received for an IPO? What to do, step by step",
  "Applied for an IPO but no UPI mandate request arrived? Why it happens, how long to wait, and the exact steps to fix it before bidding closes.",
  "UPI mandate not received", "Why the request may not have arrived, how long to wait, and what to do before bidding closes.",
  """<div class="card gd"><p class="tip"><b>Short answer:</b> a UPI mandate is your permission for the bank to block the bid amount in your account until allotment. The request usually arrives within minutes, but it can take a few hours on busy days. Your bid is not final until you <b>approve the mandate in your UPI app</b> before the cut-off (5 pm on the closing day). If nothing arrives, check the UPI ID and your app's "pending requests", then re-apply, or bid through your bank's net banking instead (called ASBA: the bank blocks the money itself, so no mandate is needed).</p>
<h2>1. Check these first</h2><ol><li><b>The UPI ID you entered</b> in the broker app must be exactly the one linked to your bank (for example name@okhdfcbank). One wrong letter and the request goes nowhere.</li><li><b>Pending requests</b>: open your UPI app (BHIM, PhonePe, Google Pay, Paytm or your bank's app) and look under "Mandates", "Pending" or "Collect requests", not only notifications.</li><li><b>The bank account</b> must be in the same name as the PAN used for the bid, and must support UPI mandates (most do; some co-operative banks don't).</li><li><b>Your limit</b>: UPI IPO bids are allowed up to ₹5 lakh per application.</li></ol>
<h2>2. How long to wait</h2><p>Requests normally arrive within a few minutes. On the last day of a popular IPO, the sponsor bank (the bank that sends the UPI requests for the issue) can be slow; allow up to a few hours, but don't wait until the last hour. The mandate must be approved by <b>5 pm on the closing day</b>.</p>
<h2>3. If it still hasn't arrived</h2><ol><li>Cancel the bid in your broker app (if it shows as pending) and <b>apply again</b>, carefully re-typing the UPI ID.</li><li>Or apply through your bank's <b>net banking (ASBA)</b>: no mandate is needed, the bank blocks the money directly.</li><li>If money was blocked but you can't see a bid, keep the screenshot and contact your broker; blocked funds are released after allotment if you are not allotted.</li></ol>
<p class="warn"><b>Don't</b> approve a mandate for an amount or company you don't recognise, and never share your UPI PIN with anyone claiming to help with an IPO.</p>
<p>Next: check dates and lot size on the <a href="/upcoming-ipo/">IPO calendar</a>, or the <a href="/brokers/">broker vs bank guide</a>.</p>""" + GFOOT),
 ("ipo-allotment-no-record-found", "IPO allotment status shows “No record found”? What it means",
  "Seeing “No record found” on the registrar's IPO allotment page? The common reasons, how to search correctly, and when to worry.",
  "“No record found” in IPO allotment", "What the message usually means, how to search correctly, and what to do next.",
  """<div class="card gd"><p class="tip"><b>Short answer:</b> it usually means the search details don't match the application (wrong PAN, wrong IPO picked, or the registrar hasn't uploaded the file yet), or the bid never reached the exchange because the UPI mandate wasn't approved. It does <b>not</b> by itself mean you were rejected.</p>
<h2>1. Check you're on the right page</h2><ol><li>Find the <b>registrar</b> (the firm that handles the allotment) named for that IPO on our <a href="/ipo-allotment-status/">allotment status page</a>. Common ones are KFin Technologies, MUFG Intime and Bigshare Services; the <a href="/registrars/">registrars page</a> lists the others.</li><li>Pick the exact company from the list. Some registrars list the IPO only after the basis of allotment is final, usually the evening of allotment day.</li></ol>
<h2>2. Search the right way</h2><ul><li>Use the <b>PAN of the applicant</b>, not of the account holder if different.</li><li>Or search by <b>application number</b> or <b>DP ID / client ID</b>, exactly as shown in your broker's order book.</li><li>Try the <b>BSE</b> and <b>NSE</b> allotment pages too; they show bids received by each exchange.</li></ul>
<h2>3. If it still says no record</h2><ol><li>Check your broker's order book: if the status is "mandate pending" or "failed", the bid didn't go through, and no money is blocked.</li><li>Check your bank: if money is blocked, the bid exists; wait a few hours and search again, or ask the registrar with your application number.</li><li>Money not allotted is released by the refund day (one working day after allotment under the T+3 timetable).</li></ol>
<p>See every live IPO's dates on <a href="/ipos-this-week/">IPOs this week</a>.</p>""" + GFOOT),
 ("how-to-judge-an-ipo-without-gmp", "How to judge an IPO without GMP: five checks from the offer document",
  "SEBI has told regulated firms to stop sharing grey market premium. Here are five checks you can do yourself from the IPO's offer document and exchange data.",
  "How to judge an IPO without GMP", "Five checks you can do yourself, from the offer document and exchange data, in about ten minutes.",
  """<div class="card gd"><p class="tip"><b>Why this matters:</b> in November and December 2026 SEBI cautioned regulated intermediaries against sharing grey market premium (GMP) figures and asked them to stop. GMP is unofficial, unregulated and easy to move. These five checks use only published facts.</p>
<h2>1. Where does the money go?</h2><p>The offer document splits the issue into a <b>fresh issue</b> (money to the company) and an <b>offer for sale</b> (money to existing shareholders). A mostly-OFS issue raises nothing for the business itself.</p>
<h2>2. Is the business growing, and is profit real?</h2><p>Look at revenue and profit for the last three years in the restated financials. Check how much of profit comes from <b>other income</b> (interest, one-off gains) rather than the business. On IPO Atlas, the full financial study on each IPO page shows this split once the offer-document figures are in.</p>
<h2>3. What does it cost compared with listed peers?</h2><p>The offer document lists peers with their P/E. Compare the IPO's price-to-earnings at the upper band with those peers, using the same year's earnings.</p>
<h2>4. Who is bidding?</h2><p>Exchange subscription data shows demand from qualified institutions (QIB), non-institutional investors (NII) and retail, day by day. Institutional demand is published by the exchanges; GMP is not.</p>
<h2>5. What does the company itself say could go wrong?</h2><p>Read the <b>risk factors</b> section: customer concentration, pending cases, related-party dealings, debt and cash flow. The company discloses these in its offer document, and the lead managers check it before filing.</p>
<p class="warn">These checks are for understanding a company, not a recommendation to apply or avoid. Read the offer document before investing.</p>
<p>Try it on a live IPO from the <a href="/upcoming-ipo/">IPO calendar</a>, or see how past IPOs did in the <a href="/reports/">IPO Report Card</a>.</p>""" + GFOOT),
 ("ipo-allotment-refund-listing-timeline", "IPO timeline after bidding closes: allotment (T+1), refund and demat credit (T+2), listing (T+3)",
  "What happens each day after an IPO closes under SEBI's T+3 timetable: when allotment is decided, when blocked money is released, when shares reach your demat account, and when they list.",
  "IPO timeline: T+1, T+2, T+3", "What happens each working day after bidding closes, and the cut-off times in SEBI's timetable.",
  """<div class="card gd"><p class="tip"><b>Short answer:</b> since 1 December 2023, every mainboard IPO must list within <b>three working days</b> of closing. Call the closing day <b>T</b>. Allotment is decided on <b>T+1</b>, money for bids that were not allotted is released and allotted shares reach demat accounts on <b>T+2</b>, and the shares list on <b>T+3</b>. Working days are exchange trading days, so weekends and NSE holidays are not counted.</p>
<div data-g="t3"></div>
<h2>1. Day by day</h2>
<div class="gtw"><table><tr><th>Day</th><th>What happens</th><th>Cut-off in SEBI's timetable</th></tr>
<tr><td><b>T</b><br>closing day</td><td>Bidding ends. Retail bids can be changed or cancelled until the close; QIB and NII bidders cannot withdraw or lower a bid once placed.</td><td>4 pm for QIB and NII bids; 5 pm for retail and reserved categories. UPI mandates must be approved by 5 pm.</td></tr>
<tr><td><b>T+1</b></td><td>The registrar and the exchange finalise the <b>basis of allotment</b>. Registrar sites usually show your status in the evening.</td><td>Basis of allotment by 6 pm; exchange approval by 9 pm.</td></tr>
<tr><td><b>T+2</b></td><td>Money blocked for bids that were not allotted is released. Allotted shares are credited to demat accounts.</td><td>Unblocking by 4 pm; demat credit by 6 pm.</td></tr>
<tr><td><b>T+3</b></td><td>Listing day: the shares start trading on NSE and BSE.</td><td>Normal trading starts at 10 am, after a special pre-open session that sets the opening price.</td></tr></table></div>
<p class="warn"><b>Earlier cut-offs:</b> banks and brokers often stop taking bids before the exchange closes, sometimes by early afternoon on the closing day. Check your app's cut-off, not only the exchange's.</p>
<h2>2. Why the dates move</h2><p>The count is in <b>working days</b>. If a weekend or an NSE trading holiday falls after closing, each later step moves by a day. For example, an IPO that closes on a Thursday lists on the following Tuesday, not on Sunday. Each IPO's offer document and its page on IPO Atlas show the dates for that issue.</p>
<h2>3. If you were not allotted</h2><p>You do not need to do anything. The amount blocked in your bank account is released on T+2. If it is still blocked after that, ask your bank first, then the registrar, quoting your application number.</p>
<h2>4. If you were allotted</h2><p>The shares appear in your demat account on T+2, and you can see them in your broker's holdings, but you can sell them only from listing day (T+3). The issue price is the final price fixed within the band; if you bid at the cut-off price and the final price is lower than the top of the band, the difference is released with the rest of the blocked amount.</p>
<p class="small">Sources: SEBI circular of 9 August 2023 on reducing the listing timeline to T+3 (voluntary from 1 September 2023, mandatory from 1 December 2023), and SEBI's T+3 timetable as set out in its board papers; closing times also as published by Chittorgarh; the bar on QIB and NII bidders withdrawing or lowering bids is in SEBI's ICDR Regulations, 2018.</p>
<p>See the dates for every open issue on <a href="/ipos-this-week/">IPOs this week</a>, and registrar links on the <a href="/ipo-allotment-status/">allotment status page</a>.</p>
<script src="/js/guides.js?v=1231g" defer></script>""" + GFOOT),
 ("retail-vs-hni-quota", "Retail, HNI (NII) and QIB quotas in an IPO: how much you can apply for and how shares are allotted",
  "Who counts as retail, small HNI, big HNI and QIB in an Indian IPO, how much each can bid, what share of the issue each gets, and how allotment works when an IPO is oversubscribed.",
  "Retail, HNI and QIB quotas", "Who can bid how much, what share of the issue each group gets, and how shares are allotted when demand is high.",
  """<div class="card gd"><p class="tip"><b>Short answer:</b> every mainboard IPO is split into investor categories. <b>Retail</b> individuals bid up to ₹2 lakh. <b>Non-institutional investors</b> (NII, often called HNI) bid more than ₹2 lakh. <b>Qualified institutional buyers</b> (QIB) are institutions such as mutual funds, banks and insurers. When the retail portion is oversubscribed, as many applicants as possible get one lot each, chosen by a computerised draw.</p>
<h2>1. The categories</h2>
<div class="gtw"><table><tr><th>Category</th><th>Who</th><th>Bid size</th><th>Share of the issue*</th></tr>
<tr><td><b>Retail</b> (RII)</td><td>Individuals</td><td>Up to ₹2 lakh</td><td>At least 35%</td></tr>
<tr><td><b>Small NII</b> (sNII)</td><td>Individuals, HUFs, companies, trusts and others that are not QIBs</td><td>Above ₹2 lakh, up to ₹10 lakh</td><td rowspan="2">At least 15% in all: one-third for small NII, two-thirds for big NII</td></tr>
<tr><td><b>Big NII</b> (bNII)</td><td>Same as above</td><td>Above ₹10 lakh</td></tr>
<tr><td><b>QIB</b></td><td>Mutual funds, banks, insurers, pension funds, registered foreign investors</td><td>No upper limit</td><td>Not more than 50%</td></tr></table></div>
<p class="small">*For companies that meet SEBI's profit track-record test (Regulation 6(1) of the ICDR Regulations). A company that lists without that track record, under Regulation 6(2), must allot at least 75% to QIBs, and not more than 15% to NIIs and 10% to retail. Some IPOs also set aside shares for employees or for shareholders of a parent company; the offer document says so.</p>
<h2>2. How much money you need</h2><p>One lot costs the lot size times the top of the price band. Retail investors can apply for as many lots as fit within ₹2 lakh. For example, if one lot costs ₹14,800, retail can apply for up to 13 lots (₹1,92,400); 14 lots (₹2,07,200) is above ₹2 lakh, so that bid counts as small NII.</p>
<div data-g="quota"></div>
<h2>3. The cut-off price</h2><p>Retail investors (and the employee and shareholder categories) can tick <b>cut-off</b>: they agree to pay the final price, wherever it is fixed within the band. The amount blocked is worked out at the top of the band, and any difference is released after allotment. NIIs and QIBs cannot bid at the cut-off; they bid at a stated price, and they cannot withdraw or lower a bid once placed.</p>
<h2>4. How shares are allotted when demand is high</h2><ul>
<li><b>Retail:</b> SEBI's rules aim to give the minimum lot to as many retail applicants as possible. If there are more applicants than lots, a computerised draw decides who gets one lot. Bidding for more lots does not add extra entries to the draw, and only one application per PAN is valid. Shares left after every successful applicant has one lot are shared out in proportion to bids.</li>
<li><b>NII:</b> since 2022, each NII applicant is to get at least the minimum NII application (just above ₹2 lakh), subject to availability, with any shares left shared out in proportion. When there are more applicants than such blocks, a draw decides.</li>
<li><b>QIB:</b> allotted in proportion to bids. Up to 60% of the QIB portion can go to <b>anchor investors</b> one working day before the issue opens. From 30 November 2025, 40% of the anchor portion is reserved: 33% for mutual funds and 7% for insurers and pension funds. Anchor shares are locked in: half for 30 days and the rest for 90 days after allotment (see the <a href="/anchor-investors/">anchor lock-in calendar</a>).</li></ul>
<p class="warn">Subscription figures show how much demand there was in each category, but they do not tell you your own chance of allotment exactly: that depends on the number of applications, not only the amount bid. The registrar's basis of allotment, published after T+1, gives the final figures.</p>
<p class="small">Sources: SEBI (Issue of Capital and Disclosure Requirements) Regulations, 2018, as amended, including the 2022 changes to NII allotment and the anchor changes reported by Business Standard (6 November 2025); category limits as also published by Chittorgarh.</p>
<p>Track demand by category on the <a href="/subscription/">live subscription page</a>, or work out your amount with the <a href="/calculators/#app">application calculator</a>.</p>
<script src="/js/guides.js?v=1231g" defer></script>""" + GFOOT),
]
import json as _json, datetime as _dt
try: GN = _json.load(open(os.path.join(ROOT, "content", "guides_news.json")))
except Exception: GN = {"topics": [], "peers": []}
def _dfmt(d):
    try: return _dt.date.fromisoformat(d).strftime("%d %b %Y")
    except Exception: return ""
def _press(items):
    return "".join(f'<li><a href="{esc(x["url"])}" target="_blank" rel="noopener">{esc(x["title"])}</a><span class="pmeta">{esc(x["outlet"])}{" · " + _dfmt(x["date"]) if x.get("date") else ""}</span><span class="pwhy">{esc(x["why"])}</span></li>' for x in items)
_CUT7 = ((_dt.datetime.now(_dt.timezone.utc) + _dt.timedelta(hours=5, minutes=30)).date() - _dt.timedelta(days=7)).isoformat()
def _press2(items):
    """Last 7 days first (newest first); older items go under a Learnings heading."""
    its = sorted(items, key=lambda x: x.get("date") or "", reverse=True)
    fr = [x for x in its if (x.get("date") or "") >= _CUT7]; ol = [x for x in its if (x.get("date") or "") < _CUT7]
    h = _press(fr) if fr else '<li class="pnone"><span class="pwhy">No new reporting on this topic in the last 7 days.</span></li>'
    if ol: h += '<li class="plh"><b>Learnings from earlier coverage</b><span class="pwhy">Older than a week, kept because they explain how things work.</span></li>' + _press(ol)
    return h
GTOPIC = {"upi-mandate-not-received": "apply", "ipo-allotment-no-record-found": "apply", "how-to-judge-an-ipo-without-gmp": "gmp", "ipo-allotment-refund-listing-timeline": "apply", "retail-vs-hni-quota": "apply"}
GCSS += "<style>.press .plh{border-top:2px solid #CFE9EB;margin-top:6px;padding-top:14px}.press .plh b{font:600 15px 'IBM Plex Sans',sans-serif;color:#0A5F67}</style>"
GCSS += "<style>.press{list-style:none;padding:0;margin:0}.press li{padding:12px 0;border-bottom:1px solid #eef3f1}.press li:last-child{border:0}.press a{font-weight:700;color:#0d2b27;text-decoration:none}.press a:hover{text-decoration:underline}.press a:after{content:' ↗';color:#3FA586;font-weight:400}.pmeta{display:block;font:600 12px Inter,sans-serif;color:#1f7a63;margin-top:3px;letter-spacing:.02em}.pwhy{display:block;color:#5b6f69;font-size:14px;margin-top:2px}.gtop{display:grid;grid-template-columns:1fr 1.6fr;gap:22px;align-items:start}.gtop h2{margin-top:0}.ours a{display:block;padding:9px 12px;margin:0 0 8px;border:1px solid #d9e4e0;border-radius:10px;text-decoration:none;color:#0d2b27;font-weight:600;background:#f6fbf9}.ours a:hover{border-color:#3FA586}.ours b{display:block;font:700 11px Inter,sans-serif;letter-spacing:.08em;color:#5b6f69;margin-bottom:8px}.gjump{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.gjump a{border:1px solid #d9e4e0;border-radius:18px;padding:6px 12px;font:600 13px Inter,sans-serif;text-decoration:none;color:#0d2b27;background:#fff}.peer{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.peer>div{border:1px dashed #c9d8d3;border-radius:14px;padding:16px;background:#fbfdfc}.peer .pq{font:italic 400 15px/1.5 'Source Serif 4',Georgia,serif;color:#2f4a44}.peer .pn{font:700 13px Inter,sans-serif;margin-top:10px}.peer .pr{font-size:12.5px;color:#5b6f69}.soon{display:inline-block;font:700 10.5px Inter,sans-serif;letter-spacing:.06em;background:#fff3d6;color:#8a5f12;border-radius:10px;padding:2px 8px;margin-bottom:8px}@media(max-width:860px){.gtop,.peer{grid-template-columns:1fr}}</style>"
# Date each guide's facts were last checked against its sources (change it only when you recheck the guide).
GREVIEWED = {"upi-mandate-not-received": "2026-12-30", "ipo-allotment-no-record-found": "2026-12-30", "how-to-judge-an-ipo-without-gmp": "2026-12-30",
             "ipo-allotment-refund-listing-timeline": "2026-12-30", "retail-vs-hni-quota": "2026-12-30"}
GCSS += "<style>.gtw{overflow-x:auto;margin:8px 0 14px}.gtw table,.glive table{border-collapse:collapse;width:100%;font-size:14.5px}.gtw th,.gtw td,.glive th,.glive td{border-bottom:1px solid #DDEDEF;padding:9px 10px;text-align:left;vertical-align:top}.gtw th,.glive th{background:#E8F6F7;color:#122B30;font-weight:600}.glive{border:1px solid #CFE9EB;border-radius:10px;padding:12px 16px;margin:14px 0;background:#fff}.glt{font:600 13px 'IBM Plex Sans',sans-serif;color:#0A5F67;letter-spacing:.02em;margin-bottom:6px}.glt i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#F2725E;margin-right:7px}.gls{font-size:13px!important;color:#4F676D!important;margin:8px 0 0}.gtl{padding-left:20px}.gtl li{margin:6px 0}.gtl b{display:block;color:#122B30}.gtl span{color:#47636A}.grev{font-size:13px;color:#4F676D;margin:14px 0 0}</style>"
def _guide_ld(gslug, title, desc, rev):
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": title[:110], "description": desc,
          "mainEntityOfPage": f"https://ipoatlas.in/guides/{gslug}/", "inLanguage": "en-IN", "dateModified": rev,
          "author": {"@type": "Organization", "name": "IPO Atlas (Sinha & Sinha Associates)", "url": "https://ipoatlas.in/about/"},
          "publisher": {"@type": "Organization", "name": "IPO Atlas", "url": "https://ipoatlas.in/"}}
    return '<script type="application/ld+json">' + _json.dumps(ld, ensure_ascii=False) + '</script>'
# Guide press lists also take matching-topic items from the daily press feed, so "last 7 days" is true (QA 1 Jan 2027).
try: _PF = _json.load(open(os.path.join(ROOT, "content", "press_feed.json"))).get("items", [])
except Exception: _PF = []
for _t0 in GN["topics"]:
    _seen = {x.get("url") for x in _t0.get("press", [])}
    _add = [x for x in _PF if x.get("topic") == _t0["id"] and x.get("date") and x.get("url") not in _seen and x.get("title") and x.get("outlet") and x.get("why")]
    if _add: _t0["press"] = list(_t0.get("press", [])) + _add
for gslug, title, desc, h1, sub, body in GUIDES:
    _t = next((t for t in GN["topics"] if t["id"] == GTOPIC.get(gslug)), None)
    _rev = GREVIEWED.get(gslug)
    if _rev:
        body = body.replace(GFOOT, f'<p class="grev">Facts last checked against their sources on {_dfmt(_rev)}.</p>' + GFOOT)
    if _t and _t.get("press"):
        body = body.replace(GFOOT, '<h2>Read more in the press</h2><p class="small">Reporting from the last 7 days comes first; older pieces sit under Learnings. Links open the original source.</p><ul class="press">' + _press2(_t["press"]) + "</ul>" + GFOOT)
    write(f"guides/{gslug}/index.html", page(f"guides/{gslug}/", title + " | IPO Atlas", desc, h1, sub, GCSS + body, "Guides", _guide_ld(gslug, title, desc, _rev) if _rev else ""))
    pages.append(f"guides/{gslug}/")
_tp = GN["topics"]
_jump = '<div class="gjump">' + "".join(f'<a href="#{t["id"]}">{esc(t["title"])}</a>' for t in _tp) + '<a href="#peers">Advice from industry peers</a></div>'
_secs = "".join(f'''<div class="card" id="{t["id"]}" style="margin-bottom:16px"><div class="gtop"><div><h2>{esc(t["title"])}</h2><div class="ours"><b>ON IPO ATLAS</b>{"".join(f'<a href="{u}">{esc(n)} →</a>' for n, u in t.get("ours", []))}</div></div><div><b style="font:700 11px Inter,sans-serif;letter-spacing:.08em;color:#5b6f69">IN THE PRESS</b><ul class="press">{_press2(t.get("press", []))}</ul></div></div></div>''' for t in _tp)
_peers = GN.get("peers") or []
if _peers:
    _pc = "".join(f'<div><div class="pq">&ldquo;{esc(x["quote"])}&rdquo;</div><div class="pn">{esc(x["name"])}</div><div class="pr">{esc(x.get("role", ""))}</div></div>' for x in _peers)
else:
    _pc = "".join(f'<div><span class="soon">COMING SOON</span><div class="pq">{q}</div><div class="pr" style="margin-top:10px">{r}</div></div>' for q, r in [
        ("Practical advice for first-time IPO applicants, from people who read offer documents for a living.", "Chartered accountants and company secretaries"),
        ("What analysts and fund managers look at before an issue opens, and what they ignore.", "Market analysts and research heads"),
        ("Lessons from the desk: common mistakes investors make around allotment and listing day.", "Brokers and registrar professionals")])
write("guides/index.html", page("guides/", "IPO guides: UPI mandate, allotment, GMP, listing gains, lock-ins and tax | IPO Atlas",
    "Plain answers to the questions IPO investors ask most, with hand-picked reporting from Business Standard, SEBI notices and more, reviewed by a Company Secretary, a Chartered Accountant and a Cost Accountant.",
    "IPO guides", "Plain answers to the questions IPO investors ask most, with the best reporting on each topic from the financial press and SEBI.",
    GCSS + '<div class="card" style="margin-bottom:16px"><h2 style="margin-top:0"><a href="/guides/ipo-ratios-explained/" style="color:inherit">IPO ratios explained</a></h2><p style="margin:0">P/E, peer P/E, P/B, justified P/B, PEG, ROE, debt to equity, margins and the 14 power points behind the Atlas score: what each one is, how it is worked out, and why it matters, with a worked example for every one. <a href="/guides/ipo-ratios-explained/">Read the guide</a></p></div>' + _jump + _secs + f'''<div class="card" id="peers"><h2 style="margin-top:0">Advice from industry peers</h2><p class="small">Short, practical pointers from practising professionals. Shared in their personal capacity; not investment advice and not a recommendation to buy or sell any security.</p><div class="peer">{_pc}</div>
<p class="small" style="margin-top:14px">Are you a CA, CS, CMA, analyst or market professional? <a href="mailto:{EMAIL}?subject=Advice%20for%20IPO%20Atlas%20guides">Send us a 2–3 line tip</a> with your name and designation; we publish only with your written consent.</p></div>''' + GFOOT, "Guides"))
pages.append("guides/")

# ---------------- Free IPO calendar widget for blogs and websites ----------------
WIDGET = r"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>IPO calendar · IPO Atlas</title>
<style>body{margin:0;font:14px/1.4 Inter,system-ui,sans-serif;color:#12302b;background:#fff}.w{border:1px solid #d9e4e0;border-radius:12px;overflow:hidden}.h{background:#0d2b27;color:#fff;padding:10px 12px;display:flex;justify-content:space-between;align-items:center}.h b{font-family:Georgia,serif;font-size:16px}.h b i{color:#d9a441;font-style:normal}.h small{color:#a9cdc1}.r{display:flex;justify-content:space-between;gap:8px;padding:9px 12px;border-top:1px solid #eef3f1;text-decoration:none;color:#12302b}.r:hover{background:#f3f8f6}.r b{display:block;font-size:14px}.r span{color:#5b6f69;font-size:12.5px}.t{font-size:11.5px;font-weight:700;border-radius:10px;padding:2px 8px;white-space:nowrap;align-self:center}.open{background:#e3f4ec;color:#1f7a63}.up{background:#fff3d6;color:#8a5f12}.cl{background:#eef1f0;color:#5b6f69}.f{padding:8px 12px;font-size:11.5px;color:#5b6f69;border-top:1px solid #eef3f1}.f a{color:#1f7a63}</style></head><body>
<div class="w"><div class="h"><b>IPO <i>Atlas</i> · IPO calendar</b><small id="u"></small></div><div id="l">Loading…</div><div class="f">Data from offer documents and exchange filings · no GMP · <a href="https://ipoatlas.in/?utm_source=widget" target="_blank" rel="noopener">ipoatlas.in</a></div></div>
<script>
var sl=function(s){return String(s).toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")},es=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var t=new Date(Date.now()+5.5*36e5).toISOString().slice(0,10),fm=function(s){if(!/^\d{4}-\d\d-\d\d$/.test(s||""))return"TBA";var d=new Date(s+"T00:00:00");return d.getDate()+" "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]};
fetch("/data.json",{cache:"no-cache"}).then(function(r){return r.json()}).then(function(D){var n=+(new URLSearchParams(location.search).get("n")||6);
var L=(D.upcoming||[]).filter(function(u){return !u.listing||u.listing>=t}).map(function(u){var st=!u.open?"Announced":t<u.open?"Upcoming":t<=u.close?"Open":"Closed";return{u:u,st:st}}).sort(function(a,b){var o={Open:0,Upcoming:1,Closed:2,Announced:3};return o[a.st]-o[b.st]||String(a.u.open).localeCompare(String(b.u.open))}).slice(0,n);
document.getElementById("u").textContent="Updated "+String(D.updated_at||"").slice(0,10);
document.getElementById("l").innerHTML=L.length?L.map(function(x){var u=x.u;return'<a class="r" target="_blank" rel="noopener" href="https://ipoatlas.in/ipo/'+sl(u.name)+'/?utm_source=widget"><div><b>'+es(u.name)+'</b><span>'+fm(u.open)+" – "+fm(u.close)+(u.band?" · "+es(u.band.replace("Rs ","₹")):"")+(u.lot?" · lot "+u.lot:"")+'</span></div><span class="t '+(x.st==="Open"?"open":x.st==="Upcoming"?"up":"cl")+'">'+x.st+"</span></a>"}).join(""):'<div class="r">No IPOs on the calendar right now.</div>'}).catch(function(){document.getElementById("l").innerHTML='<div class="r">Calendar unavailable. <a href="https://ipoatlas.in/upcoming-ipo/">Open IPO Atlas</a></div>'});
</script></body></html>"""
write("widget/calendar.html", WIDGET)
_embed = '&lt;iframe src="https://ipoatlas.in/widget/calendar.html?n=6" width="100%" height="420" style="border:0;max-width:420px" loading="lazy" title="IPO calendar by IPO Atlas"&gt;&lt;/iframe&gt;'
write("widget/index.html", page("widget/", "Free IPO calendar widget for your website or blog | IPO Atlas",
    "Add a free, always-updated Indian IPO calendar to your website or blog with one line of code. Open, upcoming and closed issues, price band and lot size.",
    "Free IPO calendar widget", "One line of code puts an always-updated IPO calendar on your website or blog. Free, no sign-up, no GMP.",
    '<div class="card" style="display:grid;grid-template-columns:1fr 1fr;gap:20px"><div><h3 style="margin-top:0">Copy this code</h3><textarea readonly style="width:100%;height:110px;font:13px monospace;padding:10px;border:1px solid #d9e4e0;border-radius:8px" onclick="this.select()">' + _embed + '</textarea>'
    '<p class="small">Change <code>n=6</code> to show more or fewer IPOs. The widget updates itself from IPO Atlas data; each IPO links to its page on ipoatlas.in.</p><p class="small">Free to use on any website or blog that is not misleading and does not show grey market premium alongside it. Please keep the IPO Atlas credit line.</p></div>'
    '<div><h3 style="margin-top:0">Preview</h3><iframe src="/widget/calendar.html?n=6" width="100%" height="420" style="border:0" title="IPO calendar preview"></iframe></div></div><style>@media(max-width:760px){.card[style*="grid"]{grid-template-columns:1fr!important}}</style>', "Tools"))
pages.append("widget/")
print("guides and widget ok")
