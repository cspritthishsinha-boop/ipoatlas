"""Builds /buyback/, /rights-issue/, /ncd/, /ofs/, /subscription/, /about/, /disclaimer/, /contact/, /privacy/, /terms/."""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
from chrome import page, esc

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = json.load(open(os.path.join(ROOT, "others.json")))
EMAIL = "snsassociates845@gmail.com"
OPERATOR = "Sinha & Sinha Associates"


def d(s):
    if not s: return "TBA"
    return datetime.date.fromisoformat(s).strftime("%d %b %Y")


def rs(v, dec=2):
    if v is None: return "TBA"
    return "₹" + (f"{v:,.{dec}f}".rstrip("0").rstrip(".") if isinstance(v, float) else f"{v:,}")


def cr(v):
    return "TBA" if v is None else f"₹{v:,.2f}".rstrip("0").rstrip(".") + " cr"


def per(o,c):
    return "TBA" if not o and not c else f"{d(o)} – {d(c)}"


def pill(o, c, default="Announced"):
    return f'<span class="spill up" data-open="{o or ""}" data-close="{c or ""}" data-def="{default}">{default}</span>'


def write(rel, html):
    p = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(html)


asof = d(O["updated_at"][:10])
NOTE = f'<p class="small">Compiled from company filings and the news sources named on each row. Last checked {asof}. Always confirm dates and prices in the company\'s offer document before acting.</p>'
pages = []

# ---------- Buyback ----------
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td>{esc(r['type'])}</td>
<td class="num">{rs(r['price'])}</td><td class="num">{cr(r['size'])}</td><td class="num">{d(r['record'])}</td>
<td class="num">{per(r['open'],r['close'])}</td><td>{pill(r['open'], r['close'], 'Record date set' if r['record'] else 'Announced')}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in O["buyback"])
body = f"""<div class="stats"><div><b>{len(O['buyback'])}</b><span>buybacks tracked</span></div>
<div><b>{sum(1 for r in O['buyback'] if r['type']=='Tender offer')}</b><span>tender offers</span></div>
<div><b>{cr(sum(r['size'] for r in O['buyback']))}</b><span>total buyback value</span></div></div>
<div class="card scroll"><table><thead><tr><th>Company</th><th>Type</th><th>Buyback price</th><th>Size</th><th>Record date</th><th>Offer period</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>How a buyback works</h2>
<div class="card"><p><b>Tender offer:</b> the company offers to buy shares at a fixed price, usually above the market price. Only people holding shares on the <b>record date</b> can take part. Because the company buys a fixed number of shares, it may accept only part of what you offer (the "acceptance ratio"); retail holders (holding up to ₹2 lakh of the shares) have a reserved 15% of the offer.</p>
<p><b>Open market:</b> the company buys through the stock exchange over a period of weeks, up to a maximum price. There is no record date and nothing to apply for.</p>
<p class="small">Tax: since Budget 2026, buyback proceeds are taxed as capital gains for the shareholder (between October 2024 and then they were taxed as dividends). Check with your tax adviser.</p></div>"""
write("buyback/index.html", page("buyback/", "Share buybacks in India 2026: price, record date, offer period | IPO Atlas",
      "Current and upcoming share buybacks on NSE and BSE: buyback price, size, record date and tender period.",
      "Share buybacks", "Tender-offer and open-market buybacks: the price, the size, the record date and the offer window.", body, "Others · Buyback"))
pages.append("buyback/")

# ---------- Rights ----------
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td class="num">{rs(r['price'])}</td>
<td>{esc(r['ratio'])}</td><td class="num">{cr(r['size'])}</td><td class="num">{d(r['record'])}</td><td class="num">{per(r['open'],r['close'])}</td>
<td class="num">{d(r['renounce'])}</td><td>{pill(r['open'], r['close'])}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in O["rights"])
body = f"""<div class="stats"><div><b>{len(O['rights'])}</b><span>rights issues tracked</span></div>
<div><b>{cr(sum(r['size'] for r in O['rights']))}</b><span>total being raised</span></div></div>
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
<div class="card"><p>A listed company offers new shares to its existing shareholders, in proportion to what they hold on the record date, usually at a discount to the market price. The entitlement (the "RE") is credited to your demat account. You can apply, sell the entitlement on the exchange before the renunciation deadline, or let it lapse. If you do nothing, your share of the company shrinks.</p></div>"""
write("rights-issue/index.html", page("rights-issue/", "Rights issues in India 2026: price, ratio, record date | IPO Atlas",
      "Current and upcoming rights issues on NSE and BSE: rights price, entitlement ratio, record date, issue and renunciation dates, with a calculator.",
      "Rights issues", "New shares offered to existing shareholders: the price, the ratio, and every date that matters.", body, "Others · Rights issue"))
pages.append("rights-issue/")

# ---------- NCD ----------
rows = "".join(f"""<tr><td><b>{esc(r['name'])}</b><div class="small">{esc(r['note'])}</div></td><td>{esc(r['yield'])}</td><td>{esc(r['tenure'])}</td>
<td>{esc(r['rating'] or 'See offer document')}</td><td class="num">{cr(r['size'])}</td><td class="num">{per(r['open'],r['close'])}</td>
<td>{pill(r['open'], r['close'])}</td><td class="small">{esc(r['source'])}</td></tr>""" for r in O["ncd"])
body = f"""<div class="card scroll"><table><thead><tr><th>Issuer</th><th>Effective yield</th><th>Tenure</th><th>Credit rating</th><th>Issue size</th><th>Issue period</th><th>Status</th><th>Source</th></tr></thead><tbody>{rows}</tbody></table></div>
{NOTE}
<h2>Reading an NCD issue</h2>
<div class="card"><p>A non-convertible debenture is a bond: you lend the company money for a fixed term and receive interest. Each issue has several <b>series</b> with different tenures and payout frequencies (monthly, annual, or all at maturity). The <b>credit rating</b> is the agency's view of how likely you are to be repaid: AAA is strongest, A and below carry noticeably more risk. Higher yields usually mean higher risk.</p>
<p>NCDs are listed, but trading volumes are often thin, so selling before maturity can be hard. They carry <b>no deposit insurance</b> and no government guarantee. Interest is taxed at your slab rate.</p></div>"""
write("ncd/index.html", page("ncd/", "NCD public issues in India 2026: yield, rating, dates | IPO Atlas",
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
write("ofs/index.html", page("ofs/", "Offer for sale (OFS) in India 2026: floor price, dates | IPO Atlas",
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
 const st=u=>!u.open?'Announced':t<u.open?'Upcoming':(!u.close||t<=u.close)?'Open':(u.listing&&t>=u.listing)?'Listed':'Closed';
 const L=D.upcoming.map(u=>({...u,s:st(u)})).filter(u=>u.s!=='Announced').sort((a,b)=>({Open:0,Closed:1,Upcoming:2,Listed:3}[a.s]-{Open:0,Closed:1,Upcoming:2,Listed:3}[b.s])||String(a.open).localeCompare(String(b.open)));
 const mx=Math.max(1,...L.map(u=>u.sub||0));
 document.getElementById('subbody').innerHTML=L.map(u=>{const cls=u.s==='Open'?'open':u.s==='Upcoming'?'up':'closed';
  const w=u.sub?Math.max(3,Math.log10(1+u.sub)/Math.log10(1+mx)*100):0;
  return `<tr><td><a href="/ipo/${String(u.name).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}/"><b>${e(u.name)}</b></a><div class="small">${e(u.sector)}</div></td><td class="num">${f(u.open)} – ${f(u.close)}</td>
  <td><span class="spill ${cls}">${u.s==='Open'?'<i></i>':''}${u.s}</span></td><td class="num"><b style="font-size:17px">${u.sub!=null?(+u.sub).toFixed(2)+'×':'—'}</b></td>
  <td>${u.sub!=null?`<div style="background:#eef1f0;border-radius:6px;height:12px"><div style="width:${w}%;height:12px;border-radius:6px;background:linear-gradient(90deg,#3FA586,#d9a441)"></div></div>`:(u.s==='Open'?'<span class="small">First figures by this evening</span>':'<span class="small">Bidding not started</span>')}</td></tr>`}).join('');
 const op=L.filter(u=>u.s==='Open'),sb=L.filter(u=>u.sub!=null);
 document.getElementById('substats').innerHTML=`<div><b>${op.length}</b><span>open for bidding today</span></div><div><b>${sb.length?Math.max(...sb.map(u=>u.sub)).toFixed(1)+'×':'—'}</b><span>highest demand (${sb.length?e(sb.sort((a,b)=>b.sub-a.sub)[0].name):'—'})</span></div><div><b>${sb.filter(u=>u.sub>=10).length}</b><span>issues above 10×</span></div>`;
 document.getElementById('subasof').textContent='Figures as of '+(D.updated_at||D.as_of)+'. Updated through the day while issues are open. Bar length uses a log scale so small and huge numbers both stay readable.';
});
</script>"""
write("subscription/index.html", page("subscription/", "Live IPO subscription status today | IPO Atlas",
      "Live subscription status for open and recently closed Indian mainboard IPOs: times subscribed, bidding window and demand.",
      "Live IPO subscription", "How many times each open and recently closed IPO has been subscribed, updated through the day.", body, "IPO · Live subscription"))
pages.append("subscription/")

# ---------- Company pages ----------
CO = {
 "about": ("About IPO Atlas", "Who runs IPO Atlas and what it does.",
  f"""<div class="card"><p>IPO Atlas tracks every Indian mainboard IPO from the day its draft papers reach SEBI to the day it lists, and then follows how it trades. The aim is simple: put the numbers that matter in one clear place, explain them in plain language, and show the working behind every calculation.</p>
<p>Alongside IPOs, we track buybacks, rights issues, NCD public issues and offers for sale, so the whole primary market is in one place.</p>
<p><b>What's free:</b> the calendar, the pipeline, live subscription, the listed-IPO tracker and the tools. <b>Free for members</b> (sign in with your email): the full analysis of each IPO. <b>Coming soon:</b> the paid Expert Panel.</p>
<p>IPO Atlas is operated by <b>{OPERATOR}</b>, Kolkata. Contact: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p></div>
<div class="card"><b>What we don't do</b><p>We don't publish grey market premium (GMP) figures, following SEBI's advisories. We don't take money to feature or rate an issue. We are not registered with SEBI as an investment adviser or research analyst, and nothing here is a recommendation to buy or sell.</p></div>"""),
 "contact": ("Contact us", "How to reach IPO Atlas.",
  f"""<div class="card"><p>Questions, corrections or feedback? We read everything.</p>
<p style="font-size:18px">📧 <a href="mailto:{EMAIL}"><b>{EMAIL}</b></a></p>
<p><b>Spotted a wrong number?</b> Tell us the IPO name and the figure; we check corrections against the offer document and fix them quickly.</p>
<p><b>Advertising and partnerships:</b> write to the same address with "Partnership" in the subject. We never sell placement inside our analysis or scores.</p>
<p class="small">Operated by {OPERATOR}, Kolkata, West Bengal, India.</p></div>"""),
 "disclaimer": ("Disclaimer", "Important information about the content on IPO Atlas.",
  f"""<div class="card"><p><b>Not investment advice.</b> Everything on IPO Atlas, including scores, price checks and listing outlooks, is general information and education. It is not a recommendation to buy, sell or hold any security, and it does not consider your personal finances or goals.</p>
<p><b>Not SEBI-registered.</b> IPO Atlas and its operator, {OPERATOR}, are not registered with the Securities and Exchange Board of India as an investment adviser or research analyst.</p>
<p><b>Accuracy.</b> Data comes from offer documents, stock exchange filings and reputable news sources, which we name. Figures may be delayed or contain errors, and dates and prices can change. Always confirm with the official offer document (DRHP, RHP, letter of offer) and the stock exchanges before acting.</p>
<p><b>Risk.</b> Investing in securities involves risk, including the loss of capital. Past listing performance does not predict future results.</p>
<p><b>No GMP.</b> We do not publish or use grey market premium figures.</p>
<p>Questions: <a href="mailto:{EMAIL}">{EMAIL}</a></p></div>"""),
 "privacy": ("Privacy policy", "How IPO Atlas handles your personal information.",
  f"""<div class="card"><p class="small">Last updated 22 December 2026. Operator: {OPERATOR}, Kolkata, India.</p>
<p><b>What we collect.</b> If you join as a member, we store your email address so you can sign in. If you join the Expert Panel waitlist, we store that request. If you write a review, we store it with the name and city you choose to show. If you send a service enquiry, we store your name, contact details and message, and use them only to reply to that enquiry. We do not collect payment details on this site.</p>
<p><b>What your browser keeps.</b> The site stores small items in your browser (for example the date of your last visit, so we can show what changed). These stay on your device.</p>
<p><b>Who processes it.</b> Sign-in and member data are stored with Supabase (our database provider). The site is hosted on GitHub Pages. Sign-in emails are sent through our email provider. We do not sell your data or share it for advertising.</p>
<p><b>Professional services.</b> Service enquiries go to Sinha &amp; Sinha Associates, the firm that runs IPO Atlas, and are handled under the firm's professional confidentiality obligations.</p>
<p><b>Your choices.</b> You can ask us to delete your account and email at any time by writing to <a href="mailto:{EMAIL}">{EMAIL}</a>. We'll confirm once it's done.</p>
<p><b>Changes.</b> If this policy changes, we'll update the date above.</p></div>"""),
 "terms": ("Terms of use", "The terms for using IPO Atlas.",
  f"""<div class="card"><p class="small">Last updated 22 December 2026. IPO Atlas is operated by {OPERATOR}, Kolkata, India.</p>
<p><b>Using the site.</b> You may use IPO Atlas for your personal, non-commercial information. Please don't copy our data or analysis in bulk, scrape the site, or republish it without permission.</p>
<p><b>Membership.</b> Membership is free and needs a working email address. Keep your sign-in to yourself; we may close accounts that are misused.</p>
<p><b>No advice.</b> Content is information and education only, as set out in the <a href="/disclaimer/">disclaimer</a>. You are responsible for your own investment decisions.</p>
<p><b>Liability.</b> We work hard to keep the data accurate but give no guarantee. To the extent the law allows, we are not liable for losses arising from use of the site.</p>
<p><b>Law.</b> These terms are governed by the laws of India, with courts in Kolkata having jurisdiction.</p>
<p>Questions: <a href="mailto:{EMAIL}">{EMAIL}</a></p></div>"""),
}
for slug, (h1, sub, body) in CO.items():
    write(f"{slug}/index.html", page(f"{slug}/", f"{h1} | IPO Atlas", sub, h1, sub, body, "Company"))
    pages.append(f"{slug}/")
print("built", pages)
