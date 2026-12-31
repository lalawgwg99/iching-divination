#!/usr/bin/env python3
"""產生 64 卦 SEO 靜態頁＋hub＋2027 流年專頁＋sitemap。
資料：data/gua.json（經文）、baihua.json、gua_symbols.json、tuanxiang.json（彖/象，維基文庫）、
yao_baihua.json（本站爻白話）、app.js MING_TXT（命卦人物小傳）。
頁面預留 data-gua-n / data-bits 供後續卦歷與體用功能自然沿用。"""
import html, json, re, sys

GUA = json.load(open("data/gua.json"))
BAIHUA = json.load(open("data/baihua.json"))
SYM = json.load(open("data/gua_symbols.json"))
TX = json.load(open("data/tuanxiang.json"))
YB = json.load(open("data/yao_baihua.json"))
import os
EXPLAIN = json.load(open("data/gua_explain.json")) if os.path.exists("data/gua_explain.json") else {}
SIT = json.load(open("data/gua_situations.json")) if os.path.exists("data/gua_situations.json") else {}
ILINKS = json.load(open("data/internal_links.json")) if os.path.exists("data/internal_links.json") else {}

def ilinks_html(key):
    """內鏈批次（data/internal_links.json，2026-12-27 第一批42條）：自然錨點接著看。"""
    items = ILINKS.get(key, [])
    if not items:
        return ""
    links = "・".join(f'<a href="{i["url"]}">{e(i["anchor"])}</a>' for i in items)
    return f"<div>接著看：{links}</div>"

app = open("app.js").read()
ming_block = re.search(r"const MING_TXT = \{([\s\S]*?)\n\};", app).group(1)
MING = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', ming_block))

PINYIN = {1:"qian",2:"kun",3:"zhun",4:"meng",5:"xu",6:"song",7:"shi",8:"bi",9:"xiaoxu",10:"lu",11:"tai",12:"pi",13:"tongren",14:"dayou",15:"qian2",16:"yu",17:"sui",18:"gu",19:"lin",20:"guan",21:"shike",22:"bi2",23:"bo",24:"fu",25:"wuwang",26:"daxu",27:"yi2",28:"daguo",29:"kan",30:"li",31:"xian",32:"heng",33:"dun",34:"dazhuang",35:"jin",36:"mingyi",37:"jiaren",38:"kui",39:"jian2",40:"jie",41:"sun",42:"yi3",43:"guai",44:"gou",45:"cui",46:"sheng",47:"kun2",48:"jing",49:"ge",50:"ding",51:"zhen",52:"gen",53:"jian3",54:"guimei",55:"feng",56:"lu2",57:"xun",58:"dui",59:"huan",60:"jie2",61:"zhongfu",62:"xiaoguo",63:"jiji",64:"weiji"}
TRI_BITS = {"乾":[1,1,1],"兌":[1,1,0],"離":[1,0,1],"震":[1,0,0],"巽":[0,1,1],"坎":[0,1,0],"艮":[0,0,1],"坤":[0,0,0]}
TRI_SYM = {"乾":"☰","兌":"☱","離":"☲","震":"☳","巽":"☴","坎":"☵","艮":"☶","坤":"☷"}
TRI_MEAN = {"乾":"乾為天：剛健、主導、向上。","坤":"坤為地：承載、包容、守成。","震":"震為雷：啟動、驚醒、行動。","巽":"巽為風：滲透、順勢、溝通。","坎":"坎為水：險阻、流動、智慧。","離":"離為火：光明、依附、文明。","艮":"艮為山：止步、界線、沉穩。","兌":"兌為澤：喜悅、交流、口舌。"}
BY_NAME = {g["name"]: g for g in GUA}

def bits_of(g):
    return TRI_BITS[g["lower_trigram"]] + TRI_BITS[g["upper_trigram"]]

def gua_by_bits(bits):
    lo = "".join(map(str, bits[:3])); up = "".join(map(str, bits[3:]))
    inv = {"".join(map(str, v)): k for k, v in TRI_BITS.items()}
    for g in GUA:
        if g["lower_trigram"] == inv[lo] and g["upper_trigram"] == inv[up]:
            return g
    raise KeyError(bits)

def slug(g):
    return f"{g['n']:02d}-{PINYIN[g['n']]}"

def url(g):
    return f"/gua/{slug(g)}"

_DIM = {}
def img_dim(path):
    """回傳 ' width="W" height="H"'（讀實際圖檔，避免重產洗掉尺寸）。"""
    if path not in _DIM:
        try:
            from PIL import Image
            w, h = Image.open(path.lstrip("/")).size
            _DIM[path] = f' width="{w}" height="{h}"'
        except Exception:
            _DIM[path] = ""
    return _DIM[path]

def e(s):
    return html.escape(str(s or ""), quote=True)

def lines_svg(bits, w=120):
    rows = []
    for i, b in enumerate(reversed(bits)):
        y = 6 + i * 16
        if b:
            rows.append(f'<rect x="6" y="{y}" width="{w-12}" height="9" rx="4.5" fill="url(#yaoGold)"/>')
        else:
            rows.append(f'<rect x="6" y="{y}" width="{(w-12)//2-6}" height="9" rx="4.5" fill="url(#yaoGold)"/><rect x="{w//2+6}" y="{y}" width="{(w-12)//2-6}" height="9" rx="4.5" fill="url(#yaoGold)"/>')
    return f'<svg class="gua-lines" width="{w}" height="102" viewBox="0 0 {w} 102" role="img" aria-label="卦象爻線"><defs><linearGradient id="yaoGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0dfae"/><stop offset=".45" stop-color="#d9c9a3"/><stop offset="1" stop-color="#8f7a48"/></linearGradient></defs>{"".join(rows)}</svg>'

CSS = """
/* C 深青綠沉浸（全站統一） */
:root{--paper:#14291f;--ink:#f3ecdc;--ink2:#b9bfae;--brand:#d9c9a3;--cinnabar:#c0392b;--line:rgba(217,201,163,.28);}
*{box-sizing:border-box}html{font-size:17px}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Noto Serif TC","Songti TC","PMingLiU",serif;line-height:1.75}
.wrap{max-width:680px;margin:0 auto;padding:0 16px 56px}
a{color:var(--brand)}
header.top{padding:36px 0 4px}
.back{display:inline-flex;align-items:center;min-height:44px;font-size:.88rem;letter-spacing:.15em;text-decoration:none;color:var(--ink2)}
.secnav{position:sticky;top:0;z-index:30;margin:8px -16px 0;padding:8px 16px;background:rgba(20,41,31,.94);backdrop-filter:blur(6px);border-bottom:1px solid var(--line);display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.secnav::-webkit-scrollbar{display:none}
.secnav a{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:6px 14px;color:var(--ink2);text-decoration:none;font-size:14px;white-space:nowrap;border-radius:6px}
.secnav a:hover,.secnav a:active{background:rgba(217,201,163,.16);color:#e8d5a8}
h1{font-size:32px;margin:14px 0 6px;letter-spacing:.1em;color:var(--ink)}
[id]{scroll-margin-top:68px}
h2{scroll-margin-top:68px;font-size:21px;margin:34px 0 8px;letter-spacing:.08em;color:var(--brand)}
h3{font-size:17px;margin:20px 0 4px;color:var(--ink)}
p{margin:8px 0;font-size:.98rem}
.hint{color:var(--ink2);font-size:.92rem}
.gua-sym{font-size:64px;line-height:1;color:var(--brand)}
.gua-lines{color:var(--ink);display:block;margin:8px 0}
.gua-img{width:auto;max-width:min(100%,760px);margin:18px auto 10px;height:auto;max-height:440px;object-fit:contain;background:#f4efe6;display:block;border:1px solid rgba(201,162,39,.4);border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.35)}
@media (max-width:640px){.gua-img{max-height:300px}}
.hub-thumb{width:76px;height:57px;object-fit:cover;display:block;flex:none}
.hub-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px 16px;margin:6px 0 10px}
.hub-card{display:block;text-decoration:none;color:var(--ink);min-height:44px}
.hub-card img{width:100%;height:clamp(118px,17vw,198px);object-fit:cover;object-position:50% 62%;display:block;border-radius:4px}
.hub-card .hc-name{display:block;font-size:19px;letter-spacing:.08em;margin-top:8px;color:var(--ink)}
.hub-card .hc-kw{display:block;color:var(--ink2);font-size:.92rem;line-height:1.55}
@media (min-width:1024px){.hub-grid{grid-template-columns:repeat(4,1fr);gap:28px 22px}}
.ask-row{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:58px;padding:8px 2px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--ink);font-size:1.05rem;letter-spacing:.06em}
.ask-row .ar-go{color:var(--brand);flex:none}
.subnav2027{display:flex;flex-wrap:wrap;gap:4px 22px;margin-top:34px;padding-top:16px;border-top:1px solid var(--line);font-size:.95rem}
.subnav2027 a{display:inline-flex;align-items:center;min-height:44px}
.date3{display:flex;gap:10px;align-items:flex-end}
.date3 label{display:block;font-size:.85rem;color:var(--ink2);letter-spacing:.14em;margin-bottom:4px}
.date3 input{width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line);border-radius:6px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:var(--ink);color-scheme:dark;box-sizing:border-box}
.date3 .d-y{flex:1.4}.date3 .d-m,.date3 .d-d{flex:1}
.row{align-items:center}
.row span{flex:1}
.jingwen{font-size:1.02rem}
.row{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--line)}
.row b{white-space:nowrap}
.row b a,.yao a,.hint a{display:inline-flex;align-items:center;min-height:44px}
.yao{padding:14px 0;border-bottom:1px solid var(--line)}
.gua-ref{display:flex;gap:18px;align-items:flex-start}
.gua-ref img{width:150px;height:112px;object-fit:cover;flex:none;border:1px solid var(--line)}
.gua-ref .gr-txt{flex:1;min-width:0}
.hero-img{width:100vw;max-width:none;margin:16px calc(50% - 50vw) 8px;height:min(48vh,420px);object-fit:cover;display:block;border:none;filter:saturate(.92) brightness(.92)}
@media (max-width:560px){.gua-ref{gap:12px}.gua-ref img{width:104px;height:96px}}
.yao .lab{color:#e08a7d;font-weight:700;letter-spacing:.1em}
.yao .bh{color:var(--ink2)}
.yao .xx{color:var(--ink2);font-size:.92rem}
.yao .why{color:var(--ink2);font-size:.92rem}
.guide-row{display:flex;gap:16px;padding:10px 0;border-bottom:1px solid var(--line)}
.guide-row b{flex:none;min-width:4.5em;color:var(--brand)}
.guide-row span{flex:1}
.cta{display:flex;max-width:480px;align-items:center;justify-content:center;text-align:center;background:linear-gradient(180deg,#1d3a2c,#12241b);color:#e8d5a8;border:1px solid #d9c9a3;box-shadow:inset 0 0 0 3px #14291f,inset 0 0 0 4px rgba(217,201,163,.45);text-decoration:none;padding:13px 30px;border-radius:6px;margin:16px auto;min-height:48px;letter-spacing:.22em}
.cta-hero{margin:14px auto 10px}
.relhub{margin-top:38px;padding-top:16px;border-top:1px solid var(--line);font-size:.95rem;line-height:2}
.relhub a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px}
.navrow{display:flex;justify-content:space-between;gap:12px;margin-top:26px;font-size:.95rem}
.navrow a{display:inline-flex;align-items:center;min-height:44px}
.rel a{display:inline-flex;align-items:center;min-height:44px;margin-right:14px;padding:0 4px}
footer{margin-top:44px;border-top:1px solid var(--line);padding-top:16px;color:var(--ink2);font-size:.85rem;text-align:center;line-height:2}
footer a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px}
input,select,textarea{background:rgba(243,236,220,.06);color:var(--ink);color-scheme:dark}
@media (max-width:480px){.row{flex-direction:column;gap:2px}.row b{white-space:normal}}
@media (min-width:1024px){.wrap{max-width:1100px}h1{font-size:42px}h2{font-size:26px;margin-top:48px}main{max-width:800px;margin:0 auto}main.hub-main,main.wide-main{max-width:none}header.top:not(.hub-head){max-width:800px;margin:0 auto}}
@media(prefers-reduced-motion:no-preference){header.top{animation:artUp .9s ease both}@keyframes artUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}}
"""

def page_shell(title, desc, canonical, body, jsonld=None, og_image="https://yiwen64.com/img/og-hero.jpg", hreflang_en=None):
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    share_tag = "" if canonical.rstrip("/").endswith(("gift-card", "key-months", "lamp")) else '<script defer src="/share.js?v=20261231a"></script>' 
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="https://yiwen64.com{canonical}">
{f'<link rel="alternate" hreflang="zh-Hant" href="https://yiwen64.com{canonical}"><link rel="alternate" hreflang="en" href="https://yiwen64.com{hreflang_en}"><link rel="alternate" hreflang="x-default" href="https://yiwen64.com{canonical}">' if hreflang_en else ""}
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://yiwen64.com{canonical}">
<meta property="og:image" content="{og_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{og_image}">
<meta name="theme-color" content="#14291f">
<link rel="icon" href="/favicon.ico?v=20261220d" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=20261220d">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=20261220d">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=20261220d">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png?v=20261220d">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png?v=20261220d">
<link rel="icon" type="image/png" sizes="512x512" href="/favicon-512x512.png?v=20261220d">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=20261220d">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20261220d">
<link rel="manifest" href="/manifest.webmanifest?v=20261220d">
{ld}
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-1T4PRD48L1"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-1T4PRD48L1');
</script>
<!-- Cloudflare Web Analytics --><script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "fc52ec52f63a4268954aff761a9d5814"}}'></script><!-- End Cloudflare Web Analytics -->
<style>{CSS}</style>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700&display=swap" rel="stylesheet">
<script>try{{var m=localStorage.getItem("yw-theme");if(m==="light"||(m==="auto"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.setAttribute("data-theme","light")}}catch(e){{}}</script><link rel="stylesheet" href="/theme.css?v=20261224a"><script defer src="/theme.js?v=20261220i"></script></head>
<body>
<div class="wrap">
{body}
<footer>
<div>易問 YIWEN64・易經六十四卦白話解讀。卦象解讀僅供思考角度之用，非專業建議。</div>
<div>聯絡我們：<a href="mailto:mumu9988@muse.ai">聯絡信箱</a></div>
<div><a href="/">回易問 YIWEN64 首頁問事</a>・<a href="/gua/">六十四卦總覽</a>・<a href="/liunian">2027 流年命書</a>・<a href="/2027">2027 流年運勢</a></div>
</footer>
</div>
{share_tag}</body>
</html>
"""

def situations(g):
    """問感情／問工作／問錢三段白話（data/gua_situations.json 逐卦手寫，2026-12-27）。"""
    d = SIT.get(str(g["n"]), {})
    if d:
        return [("問感情", d["love"]), ("問工作", d["work"]), ("問錢", d["money"])]
    bh = BAIHUA[g["name"]]
    return [("問感情", bh["qishi"]), ("問工作", bh["baihua"]), ("問錢", bh["qishi"])]

TRI_XIANG = {"乾":"天","坤":"地","震":"雷","巽":"風","坎":"水","離":"火","艮":"山","兌":"澤"}
DISP_NAME = {"无妄":"無妄","恒":"恆"}

def full_name(g):
    up, lo, name = g["upper_trigram"], g["lower_trigram"], DISP_NAME.get(g["name"], g["name"])
    if up == lo:
        return f"{up}為{TRI_XIANG[up]}"
    return f"{TRI_XIANG[up]}{TRI_XIANG[lo]}{name}"


POS_TXT = ["事情剛起頭，位置最低、力量最弱","已經站穩一點，開始被看見","不上不下的中段，最磨人也最關鍵","跨進外在局面，開始跟人正面交手","位置最高、最有影響力的一爻","走到尾聲，盛極或收尾都在這一爻"]
def yao_why(g, bits, i):
    pair = i + 3 if i < 3 else i - 3
    pair_label = g["yao"][pair]["label"]
    yang = bits[i] == 1
    dewei = yang == (i % 2 == 0)
    ying = bits[i] != bits[pair]
    parts = [f"這一爻在第{i+1}位：{POS_TXT[i]}"]
    parts.append("陽爻坐在奇數位、位置對了" if (dewei and yang) else "陰爻坐在偶數位、位置對了" if dewei else "這一爻陰陽跟位置不太合，行事容易彆扭")
    parts.append(f"跟{pair_label}陰陽相應、彼此有呼應，所以爻辭常提到貴人或助力" if ying else f"跟{pair_label}同性、少了呼應，所以爻辭多提醒靠自己、別等外援")
    return "為什麼這樣寫：" + "；".join(parts) + "。"

def daily_scene(g, bh):
    name = DISP_NAME.get(g["name"], g["name"])
    core = bh["baihua"].rstrip("。")
    qs = bh["qishi"]
    scenes = [
        f"想像你正卡在一件拖了很久的事上——{name}卦的日常版就是：{core}。今天先做最小的一步，把「{qs}」用在手邊那件小事上，節奏對了，大事自己會跟上。",
        f"通勤路上想起一件放不下的事，{name}卦會這樣提醒你：{qs}放到日常裡，就是先分清哪部分是你能控制的（{core}），其餘的先放下，晚上睡個好覺再說。",
        f"跟家人或同事意見不合的那一刻，就是{name}卦的日常場景：{core}。先聽完對方那句話，再回應——「{qs}」不是口號，是今晚就能練習的一次停頓。",
        f"月底看著帳單或待辦清單發愁時，{name}卦的提醒很實際：{qs}因為這一卦的節奏是{core}，先把能收的收好、能停的停掉，日子就鬆一口氣。",
    ]
    return scenes[g["n"] % 4]

def gua_page(g):
    name = g["name"]
    dname = DISP_NAME.get(name, name)
    bh = BAIHUA[name]
    tx = TX.get(name, {})
    yb = YB.get(name, {})
    bits = bits_of(g)
    cuo = gua_by_bits([1 - b for b in bits])
    zong = gua_by_bits(list(reversed(bits)))
    hu = gua_by_bits(bits[1:4] + bits[2:5])
    prev_g = GUA[g["n"] - 2] if g["n"] > 1 else GUA[63]
    next_g = GUA[g["n"]] if g["n"] < 64 else GUA[0]
    title = f"{dname}卦是什麼意思？第{g['n']}卦{full_name(g)}卦辭爻辭白話解讀｜易問 YIWEN64"
    desc = f"{dname}卦是什麼意思？易經第{g['n']}卦{full_name(g)}：卦辭「{g['guaci']}」白話：{bh['baihua']}含彖傳、象傳、六爻爻辭與逐爻白話，以及{dname}卦問感情、問工作、問錢三段白話與變爻解析，可用{dname}卦問事。"
    ex = EXPLAIN.get(str(g["n"]), {})
    explain_html = ""
    if ex.get("guayi"):
        explain_html = f"""<h2 id="sec-explain">白話解說</h2>
<p>{e(ex['guayi'])}</p>
<div class="row"><b>適合問</b><span>{e(ex.get('ask_fit',''))}</span></div>
<div class="row"><b>問前注意</b><span>{e(ex.get('ask_unfit',''))}</span></div>
"""
    yao_html = ""
    for i, y in enumerate(g["yao"]):
        xx = tx.get("xiaoxiang", [])
        xx_txt = xx[i] if i < len(xx) else ""
        tip = ex.get("yao_tips", [])[i] if i < len(ex.get("yao_tips", [])) else ""
        yao_html += f"""<div class="yao" id="yao-{i+1}">
<div><span class="lab">{e(y['label'])}</span> <span class="jingwen">{e(y['text'])}</span></div>
<p class="bh">本站白話：{e(yb.get(y['label'], ''))}</p>
{f'<p class="bh">這一爻提醒：{e(tip)}</p>' if tip else ''}
<p class="why">{e(yao_why(g, bits, i))}</p>
{f'<p class="xx">象曰：{e(xx_txt)}</p>' if xx_txt else ''}
</div>
"""
    yong = f'<div class="yao"><div><span class="lab">用九/用六</span> <span class="jingwen">{e(g["yong"])}</span></div></div>' if g.get("yong") else ""
    sit_list = situations(g)
    sit = "".join(f'<div class="row"><b>{k}</b><span>{e(v)}</span></div>' for k, v in sit_list)
    sit_d = dict(sit_list)
    faqs = [
        (f"{dname}卦是什麼意思？", f"第{g['n']}卦{full_name(g)}，上{g['upper_trigram']}下{g['lower_trigram']}。卦辭「{g['guaci']}」白話是：{bh['baihua']}一句啟示：{bh['qishi']}"),
        (f"{dname}卦問工作怎麼看？", sit_d["問工作"]),
        (f"{dname}卦問感情怎麼看？", sit_d["問感情"]),
        (f"{dname}卦問錢、問財運怎麼看？", sit_d["問錢"]),
        (f"{dname}卦的錯卦、綜卦、互卦是什麼？", f"錯卦是{DISP_NAME.get(cuo['name'],cuo['name'])}卦（陰陽全反，看對立面）；綜卦是{DISP_NAME.get(zong['name'],zong['name'])}卦（上下顛倒，換立場看）；互卦是{DISP_NAME.get(hu['name'],hu['name'])}卦（中間四爻，看內在過程）。"),
    ]
    faq_html = "".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)
    ming = MING.get(name, "")
    COLMAP = {"困":[("/column/want-to-quit","想離職但不敢？")],"遯":[("/column/want-to-quit","想離職但不敢？")],"革":[("/column/want-to-quit","想離職但不敢？")],
     "頤":[("/column/meihua-tiyong","梅花易數在看什麼？")],
     "益":[("/column/meihua-tiyong","梅花易數在看什麼？"),("/column/lend-money","朋友借錢要不要借？")],
     "損":[("/column/meihua-tiyong","梅花易數在看什麼？"),("/column/lend-money","朋友借錢要不要借？")],
     "家人":[("/column/family-conflict","跟家人吵架怎麼辦？")],"睽":[("/column/family-conflict","跟家人吵架怎麼辦？")],"解":[("/column/family-conflict","跟家人吵架怎麼辦？")],
     "節":[("/column/lend-money","朋友借錢要不要借？")],
     "否":[("/column/workplace-people","在公司被冷落怎麼辦？")],"同人":[("/column/workplace-people","在公司被冷落怎麼辦？")],"謙":[("/column/workplace-people","在公司被冷落怎麼辦？")]}
    col_links = COLMAP.get(dname, [("/column/","易問專欄：先想清楚再起卦")])
    col_html = "・".join(f'<a href="{u}">{e(n)}</a>' for u,n in col_links)
    body = f"""
<header class="top">
<a class="back" href="/gua/">← 六十四卦總覽</a>
<h1>第{g['n']}卦・{e(dname)}卦</h1>
<p class="hint">{e(g['upper_trigram'])}{TRI_SYM[g['upper_trigram']]}上・{e(g['lower_trigram'])}{TRI_SYM[g['lower_trigram']]}下</p>
{lines_svg(bits)}
<img class="gua-img" src="/img/gua/{g['n']:02d}-640.webp" srcset="/img/gua/{g['n']:02d}-640.webp 640w, /img/gua/{g['n']:02d}.webp 1200w" sizes="(max-width:760px) 100vw, 760px" alt="{e(dname)}卦意象圖" loading="lazy"{img_dim(f"/img/gua/{g['n']:02d}-640.webp")}>
</header>
<nav class="secnav" aria-label="本卦分段導覽">
<a href="#sec-guide">怎麼讀</a>
<a href="#sec-guaci">卦辭</a>
<a href="#sec-explain">白話解說</a>
<a href="#sec-tuan">彖象傳</a>
<a href="#sec-yao">六爻白話</a>
<a href="#sec-sit">感情・工作・錢</a>
<a href="#sec-rel">相關卦</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main data-gua-n="{g['n']}" data-bits="{''.join(map(str,bits))}">
<div data-guayin data-bits="{''.join(map(str,bits))}" data-name="{e(dname)}" data-n="{g['n']}"></div>
<script defer src="/guayin.js?v=20261217e"></script>
<h2 id="sec-guide">怎麼讀這一卦</h2>
<p class="hint">照這個順序讀：</p>
<div class="guide-row"><b>卦辭</b><span>整卦總綱：「{e(g['guaci'])}」</span></div>
<div class="guide-row"><b>彖傳</b><span>為什麼這樣判斷。</span></div>
<div class="guide-row"><b>象傳</b><span>做人姿態：大象傳說「{e(tx.get('daxiang',''))}」。</span></div>
<div class="guide-row"><b>爻辭</b><span>六個階段，你走到哪一階看哪一爻。</span></div>
<h2 id="sec-guaci">卦辭</h2>
<p class="jingwen">{e(g['guaci'])}</p>
<p>白話：{e(bh['baihua'])}</p>
<p class="hint">一句啟示：{e(bh['qishi'])}</p>
{explain_html}
<div class="row"><b>上卦・{e(g['upper_trigram'])}</b><span>{e(TRI_MEAN[g['upper_trigram']])}</span></div>
<div class="row"><b>下卦・{e(g['lower_trigram'])}</b><span>{e(TRI_MEAN[g['lower_trigram']])}</span></div>
<h2 id="sec-tuan">彖傳</h2>
<p class="jingwen">{e(tx.get('tuan',''))}</p>
<h2>大象傳</h2>
<p class="jingwen">{e(tx.get('daxiang',''))}</p>
<h2 id="sec-yao">六爻爻辭與白話</h2>
{yao_html}
{yong}
<h2>命卦是{e(dname)}的人</h2>
<p>{e(ming)}</p>
<p class="hint">你的命卦是哪一卦？<a href="/liunian">到 2027 流年命書免費預覽</a>，輸入生日立刻知道。</p>
<h2 id="sec-sit">{e(dname)}卦問感情、問工作、問錢</h2>
<div class="row"><b>日常場景</b><span>{e(daily_scene(g, bh))}</span></div>
{sit}
<h2 id="sec-rel">相關卦</h2>
<p class="rel">錯卦（陰陽全反，看對立面）：<a href="{url(cuo)}">{e(DISP_NAME.get(cuo['name'],cuo['name']))}卦</a><br>
綜卦（上下顛倒，換立場看）：<a href="{url(zong)}">{e(DISP_NAME.get(zong['name'],zong['name']))}卦</a><br>
互卦（中間四爻，看內在過程）：<a href="{url(hu)}">{e(DISP_NAME.get(hu['name'],hu['name']))}卦</a></p>
<h2 id="sec-faq">常見問題</h2>
{faq_html}
<nav class="relhub" aria-label="搜尋入口">
<div>相關專欄：{col_html}</div>
{ilinks_html(slug(g))}
<div>帶著問題來，可以先看：<a href="/ask/love">感情易經占卜</a>・<a href="/ask/work-choice">工作要不要換</a>・<a href="/ask/decision">二選一決策</a>・<a href="/ask/wealth">財運節奏</a>・<a href="/daily">每日一卦</a>・<a href="/ask/">問事題庫總覽</a></div>
</nav>
<a class="cta" href="/?gua={g['n']}">用{e(dname)}卦問事</a>
<div class="navrow"><a href="{url(prev_g)}">← 第{prev_g['n']}卦・{e(DISP_NAME.get(prev_g['name'],prev_g['name']))}</a><a href="{url(next_g)}">第{next_g['n']}卦・{e(DISP_NAME.get(next_g['name'],next_g['name']))} →</a></div>
</main>
"""
    jsonld = {"@context": "https://schema.org", "@graph": [
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "易問 YIWEN64", "item": "https://yiwen64.com/"},
            {"@type": "ListItem", "position": 2, "name": "六十四卦", "item": "https://yiwen64.com/gua/"},
            {"@type": "ListItem", "position": 3, "name": f"{dname}卦", "item": f"https://yiwen64.com{url(g)}"}]},
        {"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]}]}
    return page_shell(title, desc, url(g), body, jsonld, og_image=f"https://yiwen64.com/img/gua-og/{g['n']:02d}.jpg", hreflang_en=f"/en/gua/{slug(g)}")

SIDEBAR_CSS = """
/* 桌機側邊欄（2026-12-20 定案骨架）：只在 >=1024px 出現，手機完全隱藏不動版面 */
.sb-side{display:none}
.sb-verdict{display:none}
@media (min-width:1024px){
.wrap{max-width:1280px}
.sb-layout{display:grid;grid-template-columns:252px minmax(0,1fr);gap:48px;align-items:start}
.sb-side{display:block;position:sticky;top:28px;padding:36px 28px 8px 0;border-right:1px solid var(--line)}
.sb-main{min-width:0}
.sb-main header.top{max-width:none;margin:0}
.sb-main main{max-width:none;margin:0}
.sb-main .secnav{display:none}
.sb-verdict{display:block;font-size:20px;font-weight:700;line-height:1.5;margin:20px 0 2px;color:var(--ink)}
.sb-verdict small{display:block;font-size:14px;font-weight:400;color:var(--ink2);margin-top:2px}
}
.sb-brand{font-size:13px;letter-spacing:.28em;color:var(--ink2)}
.sb-title{font-size:24px;font-weight:700;margin:6px 0 18px;letter-spacing:.08em;color:var(--ink)}
.sb-search{width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--line);border-radius:4px;background:transparent;color:var(--ink);font:inherit;font-size:15px}
.sb-count{font-size:13px;color:var(--ink2);min-height:20px;margin:6px 0 0}
.sb-h{font-size:12px;letter-spacing:.3em;color:var(--ink2);margin:24px 0 4px;font-weight:700}
.sb-link{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:6px 10px;margin:0 -10px;color:var(--ink);text-decoration:none;font-size:15px;border-radius:4px}
.sb-link:hover,.sb-link.on{background:rgba(217,201,163,.14)}
html[data-theme="light"] .sb-link:hover,html[data-theme="light"] .sb-link.on{background:rgba(122,77,16,.10)}
.sb-link .n{color:var(--ink2);font-size:13px;font-variant-numeric:tabular-nums}
.sb-live{border-top:1px solid var(--line);margin-top:24px;padding-top:2px}
.sb-live a{color:var(--ink);text-decoration:none;display:block;min-height:44px;padding:4px 0}
.sb-live .g{display:block;font-size:22px;font-weight:700;letter-spacing:.06em;line-height:1.4}
.sb-live .b{display:block;color:var(--ink2);font-size:14px;line-height:1.65;margin-top:2px}
.sb-foot{border-top:1px solid var(--line);margin-top:24px;padding-top:16px}
.sb-cta{display:flex;align-items:center;justify-content:center;min-height:48px;border:1px solid var(--brand);border-radius:4px;color:var(--ink);text-decoration:none;letter-spacing:.14em;font-size:15px;padding:10px;text-align:center}
.sb-sub{margin-top:10px;font-size:14px;line-height:2}
.sb-sub a{color:var(--ink2);text-decoration:none;display:inline-flex;align-items:center;min-height:44px;padding:0 2px}
"""

SIDEBAR_JS = """
<script>
document.addEventListener('DOMContentLoaded',function(){
var q=document.getElementById('sbSearch');if(!q)return;
var kind=q.dataset.kind;
function items(){return kind==='gua'?document.querySelectorAll('.hub-card'):document.querySelectorAll('.ask-row[data-cat]')}
function apply(){
var v=q.value.trim(),cat=q.dataset.cat||'',shown=0;
items().forEach(function(el){var ok=(!v||el.textContent.indexOf(v)>-1)&&(!cat||el.dataset.cat===cat);el.style.display=ok?'':'none';if(ok)shown++});
if(kind==='gua'){document.querySelectorAll('.hub-grid').forEach(function(gr){var any=[].some.call(gr.children,function(c){return c.style.display!=='none'});gr.style.display=any?'':'none';var h=gr.previousElementSibling;if(h&&h.tagName==='H2')h.style.display=any?'':'none'})}
document.getElementById('sbCount').textContent=(v||cat)?('找到 '+shown+(kind==='gua'?' 卦':' 篇')):'';
}
q.addEventListener('input',apply);
q.addEventListener('keydown',function(e){
if(e.key==='Enter'){var f=[].find.call(items(),function(el){return el.style.display!=='none'});if(f)location.href=f.href}
if(e.key==='Escape'){q.value='';q.dataset.cat='';apply()}});
document.querySelectorAll('[data-sb-cat]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();q.dataset.cat=a.dataset.sbCat;if(!a.dataset.sbCat)q.value='';document.querySelectorAll('[data-sb-cat]').forEach(function(x){x.classList.toggle('on',x===a)});apply();window.scrollTo({top:0,behavior:'smooth'})})});
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var d=new Date(),seed=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
var idx=Math.floor(mulberry32(seed*7919)()*64);
Promise.all([fetch('/data/gua.json').then(function(r){return r.json()}),fetch('/data/baihua.json').then(function(r){return r.json()})]).then(function(res){
var g=res[0][idx],bh=res[1][g.name],name={'无妄':'無妄','恒':'恆'}[g.name]||g.name;
var el=document.getElementById('sbDaily');if(!el)return;
el.href='/?gua='+g.n;
el.innerHTML='<span class="g">第'+g.n+'卦・'+name+'</span><span class="b">'+(bh?bh.baihua.split('。')[0]+'。':'')+'點開看今天的卦 →</span>';
}).catch(function(){});
});
</script>
"""

def sidebar(kind, title, placeholder, cats, live_extra=""):
    """桌機側邊欄：搜尋＋主功能帶數字＋中段活資料（今日一卦）＋底部回問事。
    cats: [(名稱, 數字, href, 篩選值或None)]；篩選值非None時點擊即時篩列表。"""
    links = ""
    for label, n, href, cat in cats:
        attr = f' data-sb-cat="{e(cat)}"' if cat is not None else ""
        links += f'<a class="sb-link" href="{href}"{attr}><span>{e(label)}</span><span class="n">{n}</span></a>'
    return f"""<style>{SIDEBAR_CSS}</style>
<aside class="sb-side" aria-label="側邊欄" data-v="20261220i">
<div class="sb-brand">易問 YIWEN64</div>
<div class="sb-title">{e(title)}</div>
<input class="sb-search" id="sbSearch" data-kind="{kind}" type="search" placeholder="{e(placeholder)}" aria-label="{e(placeholder)}">
<p class="sb-count" id="sbCount" aria-live="polite"></p>
<div class="sb-h">分類</div>
{links}
{live_extra}
<div class="sb-live">
<div class="sb-h">今日一卦</div>
<a id="sbDaily" href="/daily"><span class="g">每日一卦</span><span class="b">點開看今天的卦 →</span></a>
</div>
<div class="sb-foot">
<a class="sb-cta" href="/">回問事，免費起一卦</a>
<div class="sb-sub"><a href="/gua/">六十四卦</a>・<a href="/column/">專欄</a>・<a href="/liunian">2027 命書</a></div>
</div>
</aside>
{SIDEBAR_JS}"""

def hub_page():
    groups = {}
    for g in GUA:
        groups.setdefault(g["upper_trigram"], []).append(g)
    body = """
<header class="top hub-head">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>六十四卦總覽</h1>
<a class="cta cta-hero" href="/">免費問事起一卦</a>
<p class="hint">易問 YIWEN64 的 64，就是這六十四卦——八卦相重，六十四種人生處境。《周易》每卦含卦辭、彖傳、象傳、六爻爻辭與本站白話。點任一卦看全文，或用該卦問事。</p>
</header>
<nav class="secnav" aria-label="上卦快速跳轉">
<a href="#tri-乾">上卦・乾</a><a href="#tri-兌">兌</a><a href="#tri-離">離</a><a href="#tri-震">震</a><a href="#tri-巽">巽</a><a href="#tri-坎">坎</a><a href="#tri-艮">艮</a><a href="#tri-坤">坤</a>
</nav>
<main class="hub-main">
<p class="sb-verdict">64 卦都在這：搜卦名，或點左邊上卦分類。<small>下卦是你，上卦是局面；點一卦看卦辭與白話，不知道看哪卦就回首頁起一卦。</small></p>
<h2>六十四卦是什麼？怎麼看這一頁</h2>
<p>六十四卦，六十四種處境。下卦是你，上卦是局面。依上卦分八組，點一卦看卦辭與白話；不知道看哪卦，回首頁免費起一卦。</p>
"""
    for tri in ["乾", "兌", "離", "震", "巽", "坎", "艮", "坤"]:
        body += f'<h2 id="tri-{tri}">上卦・{tri}</h2>\n<div class="hub-grid">\n'
        for g in groups[tri]:
            dn = DISP_NAME.get(g["name"], g["name"])
            kw = re.split(r"[，。：；]", BAIHUA[g["name"]]["baihua"])[0]
            body += (f'<a class="hub-card" href="{url(g)}"><img src="/img/gua/{g["n"]:02d}-640.webp" alt="{e(dn)}卦意象圖" loading="lazy"{img_dim(f'/img/gua/{g["n"]:02d}-640.webp')}>'
                     f'<span class="hc-name">第{g["n"]}卦・{e(dn)}</span><span class="hc-kw">{e(kw)}</span></a>\n')
        body += "</div>\n"
    body += """<nav class="relhub" aria-label="相關入口">
""" + ilinks_html("gua-hub") + """
<div>接著看：<a href="/">免費問事起一卦</a>・<a href="/ask/">問事題庫</a>・<a href="/2027">2027 流年運勢</a>・<a href="/liunian">2027 流年命書</a>・<a href="/2027/key-months">關鍵 3 個月測驗</a>・<a href="/en/gua/">English: 64 Hexagrams</a></div>
</nav>
</main>"""
    cats = [("全部六十四卦", 64, "#", "")] + [
        (f"上卦・{tri}", len(groups[tri]), f"#tri-{tri}", None)
        for tri in ["乾", "兌", "離", "震", "巽", "坎", "艮", "坤"]]
    body = ('<div class="sb-layout">'
            + sidebar("gua", "六十四卦", "搜卦名，如：謙、15", cats)
            + '<div class="sb-main">' + body + "</div></div>")
    jsonld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "易問 YIWEN64", "item": "https://yiwen64.com/"},
        {"@type": "ListItem", "position": 2, "name": "六十四卦", "item": "https://yiwen64.com/gua/"}]}
    return page_shell("六十四卦總覽｜易問 YIWEN64・易經卦辭爻辭白話",
                      "易問 YIWEN64 六十四卦總覽：《周易》每卦卦辭、彖傳、象傳、六爻爻辭與白話解讀，依上卦八組排列，可點卦看全文或用該卦問事。",
                      "/gua/", body, jsonld, hreflang_en="/en/gua/")

def page_2027():
    faqs = [
        ("2027 年是什麼年？", "2027 年是丁未年，農曆新年是 2027 年 2 月 6 日。生肖屬羊，流年干支丁未。"),
        ("2027 流年卦怎麼來的？", "本站以你的生日為種子起命卦，再推 2027 流年卦與 12 個月的流月卦，與首頁人生運勢圖同一套算法，同一生日永遠排出同一組卦。"),
        ("2027 運勢怎麼看？", "先看流年卦的大勢（今年的主題與節奏），再看流年變爻指向的之卦（變化方向），最後逐月看流月卦安排推進與守成的月份。命書預覽可免費看到你的命卦、流年卦與 12 個月運勢曲線。"),
        ("流月卦是什麼？", "流月卦是把流年再細分到每個月的卦象，每月一卦、各附運勢指標與宜忌，用來安排這個月該推進什麼、避開什麼。"),
    ]
    faq_html = "".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)
    months_note = "".join(f'<div class="row"><b>{m} 月</b><span>{e(t)}</span></div>' for m, t in [
        (1, "新年開局月：先定全年主題，流月卦看的是起步節奏。"),
        (2, "農曆新年（2 月 6 日）前後：節氣交替，宜收尾舊事、迎新布局。"),
        (3, "春季推進月：適合把年初的計劃真正啟動。"),
        (4, "清明前後：檢視進度，調整方向。"),
        (5, "年中盤點前：看上半年流月走勢，決定下半年力道。"),
        (6, "夏至前後：陽氣最盛，適合推進但防過熱。"),
        (7, "下半年開局：依流月卦決定衝刺或守成。"),
        (8, "立秋前後：收斂與整理，為秋冬蓄力。"),
        (9, "秋分前後：平衡月，適合談判與合作。"),
        (10, "秋冬交替：檢視全年關鍵月份是否已把握。"),
        (11, "年末布局月：為下一年埋種子。"),
        (12, "收尾月：總結 2027，迎接 2028 流年。"),
    ])
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<img class="hero-img" src="/img/home-hero-800.webp" srcset="/img/home-hero-800.webp 800w, /img/home-hero.webp 1920w" sizes="100vw" alt="觀星台夜色：雲海、滿月與宮燈"{img_dim("/img/home-hero-800.webp")}>
<h1>2027 流年運勢</h1>
<p class="hint">2027 丁未年・易經流年卦與逐月運勢</p>
</header>
<main>
<h2>2027 年怎麼看</h2>
<p>流年運勢不是一句吉凶定論，而是看一整年的節奏：哪幾個月順風推進、哪幾個月逆風守成。易問 YIWEN64 的看法分三層：先以你的生日起<strong>命卦</strong>（性格底色），再推 2027 的<strong>流年卦</strong>（全年主題與變爻走向），最後逐月排出<strong>流月卦</strong>（每月卦象、運勢指標與宜忌）。</p>
<p>這套起卦是本站的算法：以生日為種子確定性推演，同一生日永遠排出同一組卦，與首頁「人生運勢圖」完全一致——你在運勢圖上看到的 2027 年，就是命書裡寫的那一年。</p>
<a class="cta" href="/liunian">免費看我的 2027 預覽</a>
<h2>12 個月運勢總覽（通用節奏）</h2>
<p class="hint">以下是依節氣與月份的通用節奏說明；你的個人流月卦與每月指標，在命書預覽輸入生日即可看到。</p>
{months_note}
<h2>常見問題</h2>
{faq_html}
<p style="margin-top:20px;"><a class="cta" href="/liunian">看我的 2027 流年命書</a></p>
<nav class="relhub" aria-label="相關入口">{ilinks_html("2027")}</nav>
<nav class="subnav2027" aria-label="2027 子頁">
<a href="/2027/taisui">犯太歲四生肖</a><a href="/2027/year-hexagram">值年卦地澤臨</a><a href="/2027/key-months">關鍵 3 個月</a><a href="/2027/tianshe">天赦日</a><a href="/2027/lamp">線上點心燈</a><a href="/2027/gift-card">命書紅包卡</a>
</nav>
</main>
"""
    jsonld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]}
    return page_shell("2027 流年運勢｜易問 YIWEN64・易經流年卦與逐月運勢",
                      "2027 丁未年流年運勢：以生日起命卦、流年卦與 12 個月流月卦，逐月看運勢節奏與宜忌。免費預覽你的 2027。",
                      "/2027", body, jsonld)

def main():
    import os
    os.makedirs("gua", exist_ok=True)
    urls = ["https://yiwen64.com/", "https://yiwen64.com/liunian", "https://yiwen64.com/sample", "https://yiwen64.com/2027", "https://yiwen64.com/gua/",
            "https://yiwen64.com/ask/", "https://yiwen64.com/ask/buy-house", "https://yiwen64.com/ask/change-job",
            "https://yiwen64.com/ask/break-up", "https://yiwen64.com/ask/start-business"]
    for g in GUA:
        p = f"gua/{slug(g)}.html"
        open(p, "w").write(gua_page(g))
        urls.append(f"https://yiwen64.com{url(g)}")
    open("gua/index.html", "w").write(hub_page())
    open("2027.html", "w").write(page_2027())
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        sm.append(f"<url><loc>{u}</loc></url>")
    sm.append("</urlset>")
    open("sitemap.xml", "w").write("\n".join(sm) + "\n")
    print(f"generated 64 gua pages + hub + 2027, sitemap {len(urls)} urls")
    return 0

if __name__ == "__main__":
    sys.exit(main())
