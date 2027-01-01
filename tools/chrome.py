"""Shared look for IPO Atlas's static sub-pages: head, ticker, dropdown menu, footer."""
import html, re

SITE = "https://ipoatlas.in"
esc = lambda s: html.escape(str(s if s is not None else ""))

CSS = """:root{--hd:#0d2b27;--ink:#12302b;--mute:#5b6f69;--mint:#3FA586;--mintS:#e4f3ee;--gold:#d9a441;--up:#1f9d6b;--dn:#d4553f;--line:#d9e4e0;--bg:#f6f9f8;--paper:#fff}
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg);line-height:1.55;font-feature-settings:"tnum" 1}
a{color:#1f7a63}
.tick{position:sticky;top:0;z-index:40;display:flex;align-items:center;height:40px;background:#07201c;color:#d8ebe4;border-bottom:1px solid rgba(217,164,65,.35);font:500 13px Inter,sans-serif;overflow:hidden}
.tlab{flex:none;display:flex;align-items:center;gap:7px;padding:0 14px;height:100%;background:#0b2d27;color:var(--gold);font-weight:700;letter-spacing:.12em;font-size:11.5px;border-right:1px solid rgba(217,164,65,.35)}
.tlab i{width:7px;height:7px;border-radius:50%;background:var(--gold)}
.tvp{flex:1;overflow:hidden;height:100%;mask-image:linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent)}
.ttrack{display:flex;width:max-content;height:100%;align-items:center;animation:tscroll 60s linear infinite!important}
.tick.tp .ttrack{animation-play-state:paused!important}
.tick .tpb{flex:none;width:34px;height:100%;border:0;border-left:1px solid rgba(217,164,65,.35);background:#0b2d27;color:#d9a441;font-size:11px;cursor:pointer}.tick .tpb:focus-visible{outline:2px solid #d9a441;outline-offset:-3px}
@media (hover:hover){.tick:hover .ttrack{animation-play-state:paused!important}}
@keyframes tscroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.ti{display:flex;align-items:center;gap:8px;padding:0 22px;white-space:nowrap;border-right:1px solid rgba(255,255,255,.08);color:inherit;text-decoration:none}.ti b{color:#fff;font-weight:600}
.ti .ch{font-weight:700;padding:2px 7px;border-radius:6px;font-size:12px}.ti .ch.u{color:#7fe0b5;background:rgba(31,157,107,.18)}.ti .ch.d{color:#ff9d8c;background:rgba(212,85,63,.18)}.ti .lg{color:#8fb3a8;font-size:12px}
@media (prefers-reduced-motion:reduce){.ttrack{animation-duration:120s!important}}
.dd>summary:after{content:" ▾";color:#8fb3a8}.dd[open]>summary,.dd>summary:hover{background:rgba(255,255,255,.08)}
header.ph{background:linear-gradient(135deg,#0d2b27,#143c36);color:#fff}header.ph .w{padding:26px 20px 30px}
header.ph h1{font-family:"Source Serif 4",Georgia,serif;font-size:34px;margin:6px 0 6px;color:#fff}header.ph p{color:#cfe3dc;margin:0;max-width:760px}
.crumb{color:#a9cdc1;font-size:13px}.crumb a{color:#a9cdc1}
.w{max-width:1100px;margin:0 auto;padding:20px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:18px;margin:16px 0}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:18px 0}.stats div{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:14px 16px}.stats b{display:block;font:700 26px "Source Serif 4",serif}.stats span{font-size:13px;color:var(--mute)}
.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14.5px}th{background:#0f5c4e;color:#fff;text-align:left;font-weight:600;padding:10px;white-space:nowrap}th:first-child{border-top-left-radius:10px}th:last-child{border-top-right-radius:10px}
td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}td.num{white-space:nowrap}
.spill{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;border-radius:20px;padding:3px 10px;white-space:nowrap}.spill.open{background:rgba(31,157,107,.12);color:var(--up)}.spill.open i{width:7px;height:7px;border-radius:50%;background:var(--up)}.spill.up{background:#fbefd9;color:#a8701a}.spill.closed{background:#eef1f0;color:var(--mute)}
.small{font-size:13px;color:var(--mute)}h2{font-family:"Source Serif 4",Georgia,serif;font-size:26px;margin:28px 0 6px}h2:after{content:"";display:block;width:44px;height:3px;margin-top:8px;border-radius:2px;background:linear-gradient(90deg,var(--mint),var(--gold))}
.tag{display:inline-block;background:var(--mintS);color:#1f6b55;border-radius:20px;padding:3px 10px;font-size:13px;font-weight:600}
.lock{background:linear-gradient(135deg,#11332e,#1d4a42);color:#e8f4f0;border-radius:14px;padding:20px;margin:16px 0}.lock b{color:#fff}.lock a{color:#f3c56b}
footer.ft{background:#0d2b27;color:#a9cdc1;font-size:13px;margin-top:40px}footer.ft .w{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px;padding:28px 20px}footer.ft a{color:#d8ebe4;text-decoration:none;display:block;margin:4px 0}footer.ft b{color:#fff}
@media (max-width:640px){header.ph h1{font-size:27px}}"""

FAV = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230d2b27'/%3E%3Cpath d='M8 22l6-7 4 4 6-9' stroke='%233FA586' stroke-width='3' fill='none'/%3E%3C/svg%3E"

NAVCSS = r"""
body,.sdisc,.small{text-align:justify;text-justify:inter-word;-webkit-hyphens:auto;hyphens:auto;overflow-wrap:break-word}h1,h2,h3,h4,h5,h6,td,th,label,input,button,select,textarea,nav,.mbar,.membar,.prun,footer.ft,.ft th,.ft td{text-align:left;-webkit-hyphens:manual;hyphens:manual}
.mbar{position:sticky;top:40px;z-index:45;background:#0d2b27;border-bottom:1px solid rgba(255,255,255,.08)}
.mbar .w{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:8px;padding:8px 20px;flex-wrap:wrap}
.mbar .brand{color:#fff;text-decoration:none;font:700 19px "Source Serif 4",Georgia,serif;margin-right:8px;white-space:nowrap;width:auto}.mbar .brand span{color:#d9a441}
.mitems{display:flex;align-items:center;gap:2px;flex:1}
.mbar .dd{position:relative}.mbar .dd>summary{list-style:none;cursor:pointer;color:#d8ebe4;font:600 14px Inter,sans-serif;padding:8px 10px;border-radius:8px;white-space:nowrap}.mbar .dd>summary::-webkit-details-marker{display:none}
.mbar .dd>summary:after{content:" ▾";color:#8fb3a8}.mbar .dd[open]>summary,.mbar .dd>summary:hover{background:rgba(255,255,255,.08)}
.mbar .dd .menu{position:absolute;left:0;top:100%;margin-top:6px;min-width:240px;background:#fff;border:1px solid #d9e4e0;border-radius:12px;box-shadow:0 14px 34px rgba(7,32,28,.18);padding:6px;z-index:60}
.mbar .dd .menu a{display:block;padding:9px 12px;border-radius:8px;color:#12302b;text-decoration:none;font:500 14px Inter,sans-serif}.mbar .dd .menu a:hover{background:#e4f3ee}.mbar .dd .menu a small{display:block;color:#5b6f69;font-size:12px;font-weight:400}
.mlink{color:#d8ebe4;text-decoration:none;font:600 14px Inter,sans-serif;padding:8px 10px;border-radius:8px;white-space:nowrap}.mlink:hover{background:rgba(255,255,255,.08)}
.gs{position:relative;width:230px}.gs input{width:100%;padding:8px 12px 8px 34px;border-radius:20px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239fc2b7' stroke-width='2'%3E%3Ccircle cx='7' cy='7' r='5'/%3E%3Cpath d='M11 11l4 4'/%3E%3C/svg%3E") no-repeat 12px center;color:#fff;font:14px Inter,sans-serif;outline:none}
.gs input:focus{border-color:#d9a441;background-color:rgba(255,255,255,.14)}.gs input::placeholder{color:#9fc2b7}
.gsr{position:absolute;right:0;top:calc(100% + 6px);width:min(380px,92vw);background:#fff;border:1px solid #d9e4e0;border-radius:12px;box-shadow:0 14px 34px rgba(7,32,28,.22);padding:6px;z-index:70}
@media(max-width:760px){.gs{position:static}.gsr{left:8px;right:8px;width:auto;top:calc(100% + 4px);max-height:min(70vh,460px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.gsr a{padding:11px 12px}}
.gsr a{display:block;padding:8px 10px;border-radius:8px;color:#12302b;text-decoration:none;font:600 14px Inter,sans-serif}.gsr a small{display:block;color:#5b6f69;font-size:12px;font-weight:400}.gsr a:hover,.gsr a.on{background:#e4f3ee}.gse{padding:10px;color:#5b6f69;font-size:14px}
.mbar .join{margin-left:4px;background:#3FA586;color:#fff;border:0;cursor:pointer;text-decoration:none;font:600 14px Inter,sans-serif;padding:8px 16px;border-radius:20px;white-space:nowrap}.mbar .join:hover{background:#358f74}
.mtog{display:none;background:transparent;border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:8px;padding:6px 10px;font-size:16px;cursor:pointer}
@media(max-width:960px){.mtog{display:inline-block}.mitems{display:none;order:9;flex-basis:100%;flex-direction:column;align-items:stretch;padding:6px 0}.mbar.mopen .mitems{display:flex}
 .mitems .dd .menu{position:static;box-shadow:none;margin:4px 0 8px}.gs{flex:1;width:auto;min-width:0}.mbar .brand{font-size:17px;margin-right:2px}.mbar .join{padding:7px 12px;font-size:13px}.mbar .w{padding:8px 12px}}
@media(max-width:1380px) and (min-width:961px){.gs{width:160px}.mlink,.mbar .dd>summary{padding:8px 7px}}
.mbar .dd.star>summary{color:#f3c56b}.mlink .soon{font:700 9px Inter,sans-serif;font-style:normal;letter-spacing:.05em;text-transform:uppercase;background:#f3c56b;color:#0d2b27;border-radius:8px;padding:1px 5px;margin-left:3px;vertical-align:2px}
.mlink.on,.mbar .dd>summary.on{background:rgba(255,255,255,.1);box-shadow:inset 0 -2px 0 #d9a441}
.mbar .who{display:inline-flex;flex-direction:column;justify-content:center;line-height:1.15;color:#fff;text-decoration:none;font:600 13.5px Inter,sans-serif;padding:6px 14px;border-radius:20px;border:1px solid rgba(217,164,65,.6);white-space:nowrap;max-width:190px}.mbar .who:hover{background:rgba(255,255,255,.08)}.mbar .who small{font:500 10px Inter,sans-serif;color:#9fc5b9;letter-spacing:.02em}.mbar .who b{overflow:hidden;text-overflow:ellipsis}.mbar .who.in{background:#3FA586;border-color:#3FA586}.mbar.haswho .join{display:none}
@media(max-width:960px){.mbar .who small{display:none}.mbar .who{padding:7px 12px;margin-left:auto}}
.btab{display:none}
@media(max-width:760px){.btab{position:fixed;left:0;right:0;bottom:0;z-index:50;display:grid;grid-template-columns:repeat(5,1fr);background:#0d2b27;border-top:1px solid rgba(217,164,65,.35);padding:6px 0 calc(6px + env(safe-area-inset-bottom))}
 .btab a{color:#cfe3dc;text-decoration:none;font:600 11px Inter,sans-serif;display:flex;flex-direction:column;align-items:center;gap:2px}.btab a span{font-size:18px;line-height:1.1}.btab a.on{color:#d9a441}body{padding-bottom:66px}}
"""

def menu(join):
    return MENU_T.replace("%JOIN%", join)

MENU_T = """<nav class="mbar" aria-label="Main"><div class="w">
 <a class="brand" href="/" aria-label="IPO Atlas home"><svg class="bm" viewBox="12 12 96 96" aria-hidden="true"><clipPath id="hdrm"><circle cx="60" cy="60" r="48"/></clipPath><g clip-path="url(#hdrm)"><rect x="12" y="12" width="96" height="10" rx="5.0" fill="#F2725E"/><rect x="12" y="26.6" width="78.7" height="10" rx="5.0" fill="#0E7C86"/><rect x="12" y="41.2" width="61.4" height="10" rx="5.0" fill="#0A5F67"/><rect x="12" y="55.8" width="86.4" height="10" rx="5.0" fill="#0E7C86"/><rect x="12" y="70.4" width="53.8" height="10" rx="5.0" fill="#0A5F67"/><rect x="12" y="85.0" width="71.0" height="10" rx="5.0" fill="#0E7C86"/><rect x="12" y="99.6" width="44.2" height="10" rx="5.0" fill="#0A5F67"/></g></svg><svg class="bw" viewBox="0 -71.8 374.4 73.8" aria-hidden="true"><path fill="currentColor" d="M37.0 0.0H5.300000000000001V-10.600000000000001H14.5V-59.2H5.300000000000001V-69.8H37.0V-59.2H27.700000000000003V-10.600000000000001H37.0Z M60.7 0.0H47.50000000000001V-69.8H78.9Q85.4 -69.8 90.0 -67.1Q94.60000000000001 -64.4 97.10000000000001 -59.550000000000004Q99.60000000000001 -54.7 99.60000000000001 -48.2Q99.60000000000001 -41.7 97.10000000000001 -36.85Q94.60000000000001 -32.0 90.0 -29.3Q85.4 -26.6 78.9 -26.6H60.7ZM60.7 -58.300000000000004V-38.0H77.70000000000002Q80.30000000000001 -38.0 82.10000000000001 -38.95Q83.9 -39.900000000000006 84.9 -41.650000000000006Q85.9 -43.400000000000006 85.9 -45.900000000000006V-50.5Q85.9 -53.1 84.9 -54.8Q83.9 -56.5 82.10000000000001 -57.400000000000006Q80.30000000000001 -58.300000000000004 77.70000000000002 -58.300000000000004Z M136.0 1.2000000000000002Q126.9 1.2000000000000002 120.0 -2.9Q113.10000000000001 -7.0 109.35000000000001 -15.05Q105.60000000000001 -23.1 105.60000000000001 -34.9Q105.60000000000001 -46.7 109.35000000000001 -54.75Q113.10000000000001 -62.800000000000004 120.0 -66.9Q126.9 -71.0 136.0 -71.0Q145.20000000000002 -71.0 152.05 -66.9Q158.9 -62.800000000000004 162.65 -54.75Q166.4 -46.7 166.4 -34.9Q166.4 -23.1 162.65 -15.05Q158.9 -7.0 152.05 -2.9Q145.20000000000002 1.2000000000000002 136.0 1.2000000000000002ZM136.0 -10.5Q141.10000000000002 -10.5 144.75 -12.8Q148.4 -15.100000000000001 150.4 -19.35Q152.4 -23.6 152.4 -29.5V-40.300000000000004Q152.4 -46.300000000000004 150.4 -50.5Q148.4 -54.7 144.75 -57.0Q141.10000000000002 -59.300000000000004 136.0 -59.300000000000004Q131.10000000000002 -59.300000000000004 127.4 -57.0Q123.7 -54.7 121.65 -50.5Q119.60000000000001 -46.300000000000004 119.60000000000001 -40.300000000000004V-29.5Q119.60000000000001 -23.6 121.65 -19.35Q123.7 -15.100000000000001 127.4 -12.8Q131.10000000000002 -10.5 136.0 -10.5Z"/><path fill="currentColor" d="M219.10000000000002 0.0H214.60000000000002Q211.40000000000003 0.0 209.40000000000003 -1.35Q207.40000000000003 -2.7 206.50000000000003 -5.1Q205.60000000000002 -7.5 205.60000000000002 -10.600000000000001V-11.3L208.70000000000002 -8.4H205.20000000000002Q203.60000000000002 -3.7 199.65000000000003 -1.25Q195.70000000000002 1.2000000000000002 190.3 1.2000000000000002Q182.10000000000002 1.2000000000000002 177.55 -3.0Q173.00000000000003 -7.2 173.00000000000003 -14.4Q173.00000000000003 -19.3 175.40000000000003 -22.65Q177.8 -26.0 182.65000000000003 -27.75Q187.50000000000003 -29.5 195.00000000000003 -29.5H205.20000000000002V-34.6Q205.20000000000002 -40.1 202.20000000000002 -43.0Q199.20000000000002 -45.900000000000006 193.00000000000003 -45.900000000000006Q188.40000000000003 -45.900000000000006 185.20000000000005 -43.800000000000004Q182.00000000000003 -41.7 179.90000000000003 -38.2L175.10000000000002 -42.7Q177.20000000000002 -46.800000000000004 181.8 -49.800000000000004Q186.40000000000003 -52.800000000000004 193.40000000000003 -52.800000000000004Q202.70000000000002 -52.800000000000004 207.95000000000002 -48.2Q213.20000000000002 -43.6 213.20000000000002 -35.4V-7.0H219.10000000000002ZM205.20000000000002 -23.5H194.60000000000002Q187.8 -23.5 184.60000000000002 -21.5Q181.40000000000003 -19.5 181.40000000000003 -15.700000000000001V-13.600000000000001Q181.40000000000003 -9.8 184.20000000000005 -7.700000000000001Q187.00000000000003 -5.6000000000000005 191.60000000000002 -5.6000000000000005Q195.60000000000002 -5.6000000000000005 198.65000000000003 -6.85Q201.70000000000002 -8.1 203.45000000000002 -10.25Q205.20000000000002 -12.4 205.20000000000002 -15.0Z M248.90000000000003 0.0H238.90000000000003Q234.80000000000004 0.0 232.60000000000002 -2.4000000000000004Q230.40000000000003 -4.800000000000001 230.40000000000003 -8.5V-44.6H221.90000000000003V-51.6H226.70000000000002Q229.30000000000004 -51.6 230.25000000000003 -52.650000000000006Q231.20000000000002 -53.7 231.20000000000002 -56.300000000000004V-65.9H238.40000000000003V-51.6H249.70000000000005V-44.6H238.40000000000003V-7.0H248.90000000000003Z M275.20000000000005 0.0H268.1Q264.0 0.0 261.8 -2.35Q259.6 -4.7 259.6 -8.3V-74.0H267.6V-7.0H275.20000000000005Z M325.8 0.0H321.3Q318.1 0.0 316.1 -1.35Q314.1 -2.7 313.20000000000005 -5.1Q312.3 -7.5 312.3 -10.600000000000001V-11.3L315.40000000000003 -8.4H311.90000000000003Q310.3 -3.7 306.35 -1.25Q302.40000000000003 1.2000000000000002 297.0 1.2000000000000002Q288.8 1.2000000000000002 284.25 -3.0Q279.7 -7.2 279.7 -14.4Q279.7 -19.3 282.1 -22.65Q284.5 -26.0 289.35 -27.75Q294.2 -29.5 301.7 -29.5H311.90000000000003V-34.6Q311.90000000000003 -40.1 308.90000000000003 -43.0Q305.90000000000003 -45.900000000000006 299.7 -45.900000000000006Q295.1 -45.900000000000006 291.9 -43.800000000000004Q288.7 -41.7 286.6 -38.2L281.8 -42.7Q283.90000000000003 -46.800000000000004 288.5 -49.800000000000004Q293.1 -52.800000000000004 300.1 -52.800000000000004Q309.40000000000003 -52.800000000000004 314.65000000000003 -48.2Q319.90000000000003 -43.6 319.90000000000003 -35.4V-7.0H325.8ZM311.90000000000003 -23.5H301.3Q294.5 -23.5 291.3 -21.5Q288.1 -19.5 288.1 -15.700000000000001V-13.600000000000001Q288.1 -9.8 290.9 -7.700000000000001Q293.7 -5.6000000000000005 298.3 -5.6000000000000005Q302.3 -5.6000000000000005 305.35 -6.85Q308.40000000000003 -8.1 310.15000000000003 -10.25Q311.90000000000003 -12.4 311.90000000000003 -15.0Z M349.70000000000005 1.2000000000000002Q342.6 1.2000000000000002 337.70000000000005 -1.5499999999999998Q332.80000000000007 -4.3 329.30000000000007 -8.9L335.00000000000006 -13.5Q338.00000000000006 -9.8 341.70000000000005 -7.700000000000001Q345.40000000000003 -5.6000000000000005 350.30000000000007 -5.6000000000000005Q355.40000000000003 -5.6000000000000005 358.25 -7.800000000000001Q361.1 -10.0 361.1 -14.0Q361.1 -17.0 359.15000000000003 -19.200000000000003Q357.20000000000005 -21.400000000000002 352.1 -22.1L348.00000000000006 -22.700000000000003Q343.30000000000007 -23.400000000000002 339.50000000000006 -25.050000000000004Q335.70000000000005 -26.700000000000003 333.55000000000007 -29.750000000000004Q331.40000000000003 -32.800000000000004 331.40000000000003 -37.6Q331.40000000000003 -45.300000000000004 336.65000000000003 -49.050000000000004Q341.90000000000003 -52.800000000000004 349.80000000000007 -52.800000000000004Q354.00000000000006 -52.800000000000004 357.25000000000006 -51.800000000000004Q360.50000000000006 -50.800000000000004 363.1 -48.95Q365.70000000000005 -47.1 367.80000000000007 -44.5L362.50000000000006 -39.7Q360.80000000000007 -42.1 357.50000000000006 -44.05Q354.20000000000005 -46.0 349.20000000000005 -46.0Q344.30000000000007 -46.0 341.70000000000005 -43.85Q339.1 -41.7 339.1 -38.0Q339.1 -34.300000000000004 341.65000000000003 -32.550000000000004Q344.20000000000005 -30.8 349.00000000000006 -30.0L353.00000000000006 -29.400000000000002Q361.6 -28.1 365.20000000000005 -24.450000000000003Q368.80000000000007 -20.8 368.80000000000007 -14.9Q368.80000000000007 -9.9 366.50000000000006 -6.300000000000001Q364.20000000000005 -2.7 359.90000000000003 -0.75Q355.6 1.2000000000000002 349.70000000000005 1.2000000000000002Z"/></svg></a>
 <div class="mitems">
 <a class="mlink home" href="/">Home</a>
 <details class="dd"><summary>About us</summary><div class="menu">
  <a href="/about/">About IPO Atlas<small>Who we are and how we work</small></a><a href="/services/">Services by Sinha &amp; Sinha<small>Legal, secretarial and advisory work</small></a><a href="/user-reviews/">User reviews</a><a href="/contact/">Contact us</a><a href="/disclaimer/">Disclaimer</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms of use</a><a href="/refund/">Refund policy</a><a href="/delivery/">Delivery policy</a><a href="/#faq">FAQ</a>
 </div></details>
 <details class="dd"><summary>IPO</summary><div class="menu">
<a href="/ipos-this-week/">IPOs this week<small>What opens, closes, allots and lists</small></a>
  <a href="/subscription/">Live subscription<small>Times subscribed, through the day</small></a>
  <a href="/reviews/">IPO reviews<small>Every issue on the same 14 power points</small></a>
  <a href="/compare/">Compare two IPOs<small>Side by side · with the Founding Pass</small></a>
  <a href="/ipo-listing-performance/">Listed IPO tracker<small>Listing gain and return to date</small></a>
  <a href="/guides/">IPO guides<small>UPI mandate, allotment, judging without GMP</small></a>
  <a href="/lead-managers/">Lead manager track record<small>How each bank's IPOs performed</small></a>
  <a href="/anchor-investors/">Anchor unlocks<small>When anchor lock-ins end</small></a>
  <a href="/ipo-allotment-status/">Allotment status<small>Check with PAN: registrar, BSE, NSE</small></a><a href="/registrars/">Registrars<small>Who handles which IPO</small></a>
  <a href="/brokers/">How to apply<small>Broker app vs bank ASBA</small></a>
  <a href="/ipo-news/">IPO news &amp; updates<small>Sourced updates on every IPO</small></a>
 </div></details>
 <details class="dd"><summary>Others</summary><div class="menu">
  <a href="/buyback/">Buyback<small>Tender and open-market buybacks</small></a>
  <a href="/rights-issue/">Rights issue<small>Price, ratio, dates, calculator</small></a>
  <a href="/ncd/">NCD<small>Bond issues, yields and ratings</small></a>
  <a href="/ofs/">OFS<small>Promoter and government stake sales</small></a>
 </div></details>
 <details class="dd star"><summary>IPO analysis</summary><div class="menu">
  <a href="/premium.html">Full analysis and scores<small>14 power points, price check, listing outlook</small></a>
  <a href="/upcoming-ipo/">All IPOs<small>Every open, upcoming and recent issue</small></a>
  <a href="/compare/">Compare two IPOs<small>Side by side</small></a>
  <a href="/reviews/">IPO reviews<small>Every issue on the same 14 power points</small></a>
 </div></details>
 <a class="mlink" href="/calculators/">Calculators</a>
 <a class="mlink" href="/reports/">Reports</a>
 <a class="mlink" href="/learn/">Learn <em class="soon">Soon</em></a>
 </div>
 <div class="gs" role="search"><input type="search" placeholder="Search IPOs or pages   /" aria-label="Search IPOs and pages" autocomplete="off"><div class="gsr" hidden></div></div>
 %JOIN%
 <button class="mtog" type="button" aria-label="Open menu" aria-expanded="false">☰</button>
</div></nav>"""
MENU = menu('<a class="join" href="/join/">Join</a>')

TICKER = """<div class="tick" aria-label="Recent IPO prices"><div class="tlab"><i></i>IPO BOARD</div><div class="tvp"><div class="ttrack" id="ttrack"></div></div><button class="tpb" type="button" aria-label="Pause or play the price board" aria-pressed="false" onclick="var k=this.closest('.tick'),p=k.classList.toggle('tp');this.setAttribute('aria-pressed',p);this.textContent=p?'▶':'❚❚'">❚❚</button></div>"""

TICKER_JS = r"""<script>
fetch('/data.json',{cache:'no-store'}).then(r=>r.json()).then(D=>{const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const sl=s=>String(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const sg=v=>(v>0?'+':'')+(+v).toFixed(1)+'%';
 const L=[...D.listed].filter(r=>r.cmp!=null&&r.ret!=null).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15);
 const h=L.map(r=>`<a class="ti" href="/ipo/${sl(r.name)}/"><b>${e(r.name)}</b><span>₹${(+r.cmp).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</span><span class="ch ${r.ret>=0?'u':'d'}">${r.ret>=0?'▲':'▼'} ${sg(r.ret)}</span><span class="lg">issue ₹${(+r.issue).toLocaleString('en-IN')}</span></a>`).join('');
 const t=document.getElementById('ttrack');if(t)t.innerHTML=h+h;window.__D=D;document.dispatchEvent(new Event('ipodata'))}).catch(()=>{});
</script>
<script src="/js/nav.js?v=1231h" defer></script>"""

STATUS_JS = r"""<script>(function(){var t=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10),r=/^\d{4}-\d{2}-\d{2}$/;
document.querySelectorAll('[data-open]').forEach(function(e){var o=e.dataset.open,c=e.dataset.close,s;
 if(!r.test(o||'')&&!r.test(c||'')){s=e.dataset.def||'Announced';e.className='spill up';e.textContent=s;return}
 if(r.test(o)&&t<o){e.className='spill up';e.textContent='Upcoming'}else if(!r.test(c)||t<=c){e.className='spill open';e.innerHTML='<i></i>Open'}else{e.className='spill closed';e.textContent='Closed'}})})();</script>"""

FOOT = """<footer class="ft"><div class="w">
 <div><img src="/brand/logo-notag-white.svg" alt="IPO Atlas" width="160" height="35" style="display:block;height:35px;width:auto;margin-bottom:12px"><p>An investor-education platform on Indian IPOs and other listed securities, prepared in good faith from offer documents, exchange disclosures, SEBI rules and guidelines, applicable laws and published expert views. Not investment advice. Not registered with SEBI.</p><a href="/about/#firm" style="display:inline-block;margin:10px 0 2px" aria-label="Sinha &amp; Sinha Associates"><img src="/assets/ss-logo-light.svg" alt="Sinha &amp; Sinha Associates, Financial Consultants" width="172" height="42" loading="lazy" style="display:block;height:42px;width:auto"></a><p>Operated by Sinha &amp; Sinha Associates · <a style="display:inline" href="mailto:contact@ipoatlas.in">contact@ipoatlas.in</a></p><a class="tgbtn" href="https://t.me/ipoatlasin" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;margin-top:10px;background:#229ED9;color:#fff;border-radius:18px;padding:6px 13px;font:600 13px Inter,sans-serif;text-decoration:none"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M9.8 15.6 9.4 20c.6 0 .9-.3 1.2-.6l2.9-2.8 6 4.4c1.1.6 1.9.3 2.2-1L24 3.6c.4-1.6-.6-2.3-1.7-1.9L1.1 9.9c-1.5.6-1.5 1.5-.3 1.9l5.5 1.7L19 5.6c.6-.4 1.2-.2.7.3"/></svg>Join us on Telegram</a></div>
 <div><b>IPO</b><a href="/upcoming-ipo/">Upcoming IPOs</a><a href="/ipos-this-week/">IPOs this week</a><a href="/ipo-news/">IPO news &amp; updates</a><a href="/subscription/">Live subscription</a><a href="/ipo-listing-performance/">IPO listing gains</a><a href="/ipo-allotment-status/">IPO allotment status</a><a href="/reviews/">IPO reviews</a><a href="/anchor-investors/">Anchor unlocks</a><a href="/brokers/">How to apply</a><a href="/guides/">IPO guides</a></div>
 <div><b>Tools</b><a href="/learn/">Learn (soon)</a><a href="/compare/">Compare IPOs</a><a href="/services/">Services</a><a href="/user-reviews/">User reviews</a><a href="/calculators/">Calculators</a><a href="/reports/">IPO market report</a><a href="/podcast/">Briefings</a><a href="/widget/">Free IPO calendar widget</a></div>
 <div><b>Others</b><a href="/buyback/">Buyback</a><a href="/rights-issue/">Rights issue</a><a href="/ncd/">NCD</a><a href="/ofs/">OFS</a></div>
 <div><b>Company</b><a href="/about/">About</a><a href="/contact/">Contact us</a><a href="/disclaimer/">Disclaimer</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms of use</a><a href="/refund/">Refund policy</a><a href="/delivery/">Delivery policy</a><a href="/#faq">FAQ</a></div>
</div></footer>"""


DEVJS = '<script>(function(d){var c=d.documentElement.classList,m=function(q){return matchMedia(q).matches},n=navigator,cn=n.connection||{};\nif(m("(pointer:coarse)"))c.add("touch");if(m("(max-width:760px)"))c.add("phone");\nif(cn.saveData||/(^|-)2g|3g/.test(cn.effectiveType||"")||(n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||m("(prefers-reduced-motion:reduce)"))c.add("lite");\nif(/iPhone|iPad|iPod/.test(n.userAgent)||(n.platform==="MacIntel"&&n.maxTouchPoints>1))c.add("ios");if(/Android/.test(n.userAgent))c.add("android");\naddEventListener("resize",function(){c.toggle("phone",m("(max-width:760px)"))},{passive:true})})(document)</script>'
DEVCSS = '.ttrack{will-change:transform}\nhtml.phone .tvp,html.touch .tvp{-webkit-mask-image:none;mask-image:none}\nhtml.phone nav.nav,html.phone .mbar,html.touch nav.nav,html.touch .mbar{-webkit-backdrop-filter:none;backdrop-filter:none}\nhtml.lite .ttrack{animation-duration:90s!important}\nhtml.lite .tlab i::after,html.lite .spill i{animation:none!important}\nhtml.touch a,html.touch button,html.touch summary,html.touch label{touch-action:manipulation;-webkit-tap-highlight-color:rgba(63,165,134,.15)}\nhtml.touch input,html.touch select,html.touch textarea{font-size:16px!important}\nhtml.touch .jbtn,html.touch .join,html.touch .tab,html.touch button.btn{min-height:44px}\nhtml.touch .qgrid a:hover,html.touch .sv:hover{transform:none}\nhtml.phone body{-webkit-text-size-adjust:100%;text-size-adjust:100%;overscroll-behavior-y:none}\nhtml.phone .card,html.phone .box{box-shadow:0 1px 3px rgba(15,46,42,.08)}\nhtml.touch .itabs button{min-height:44px}\nhtml.touch a.cl{display:inline-block;padding:10px 0;margin:-10px 0}\nhtml.touch .mtog{min-width:44px;min-height:44px}\nhtml.touch summary{padding-top:8px;padding-bottom:8px}\nhtml.touch .btab a{min-height:48px;justify-content:center}\nhtml.touch .sv a,html.touch .cta a{min-height:44px;display:inline-flex;align-items:center}\nhtml.phone .gs input{padding-left:30px;padding-right:6px;background-position:10px center}\n'

def _og(title, desc, url):
    import json as _j
    e = lambda x: esc(x)
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "IPO Atlas", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": title.split(" | ")[0][:80], "item": url}]}
    return (f'<meta property="og:type" content="website"><meta property="og:site_name" content="IPO Atlas"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="en_IN">'
            f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}/og.png">'
            '<script type="application/ld+json">' + _j.dumps(ld, ensure_ascii=False) + '</script>')

def page(path, title, desc, h1, sub, body, crumb="", extra_head=""):
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{DEVJS}
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><link rel="canonical" href="{SITE}/{path}">{_og(title, desc, SITE + "/" + path)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0E7C86"><style>{CSS}{NAVCSS}{DEVCSS}</style>{extra_head}</head><body>
{TICKER}
{MENU}
<header class="ph"><div class="w"><div class="crumb"><a href="/">Home</a>{(' · ' + crumb) if crumb else ''}</div><h1>{esc(h1)}</h1><p>{sub}</p></div></header>
<main class="w">{body}</main>
{FOOT}
{TICKER_JS}
{STATUS_JS}
</body></html>"""


THEME_V = "1231b"  # bump when css/theme.css changes
def themed(h):
    """Add the shared theme (css/theme.css) at the end of <head> and again at the end of <body>."""
    h = re.sub(r'<link rel="stylesheet" href="/css/theme\.css\?v=[^"]*" id="themecss2?">', '', h)
    h = re.sub(r'<script src="/js/when\.js\?v=[^"]*" id="whenjs"></script>', '', h)
    if '<head>' in h: h = h.replace('<head>', '<head><script src="/js/when.js?v=' + THEME_V + '" id="whenjs"></script>', 1)
    if '</head>' in h: h = h.replace('</head>', '<link rel="stylesheet" href="/css/theme.css?v=' + THEME_V + '" id="themecss"></head>', 1)
    if h.count('</body>') == 1: h = h.replace('</body>', '<link rel="stylesheet" href="/css/theme.css?v=' + THEME_V + '" id="themecss2"></body>')
    return h
