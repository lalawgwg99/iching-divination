#!/usr/bin/env python3
"""Generate English I Ching pages: /en/gua/NN-slug, hub, /en/ landing; append sitemap.
Data: data/gua.json (original text), data/gua_en.json (Wilhelm names, Legge 1882 public-domain
translation, plain-English summary). Run after gen_gua_pages.py (which rewrites sitemap.xml)."""
import html, json, os, re, sys
sys.path.insert(0, "scripts")
from gen_gua_pages import GUA, SYM, slug, bits_of, lines_svg, e, CSS

EN = {g["n"]: g for g in json.load(open("data/gua_en.json"))}
TRI_EN = {"乾": ("Qian", "Heaven", "strength, initiative, leadership"),
          "坤": ("Kun", "Earth", "receptivity, patience, support"),
          "震": ("Zhen", "Thunder", "awakening, movement, action"),
          "巽": ("Xun", "Wind", "gentleness, penetration, communication"),
          "坎": ("Kan", "Water", "risk, flow, wisdom in difficulty"),
          "離": ("Li", "Fire", "clarity, visibility, attachment"),
          "艮": ("Gen", "Mountain", "stillness, boundaries, rest"),
          "兌": ("Dui", "Lake", "joy, openness, conversation")}
BASE = "https://yiwen64.com"

def shell(title, desc, canonical, body, jsonld=None, og_image=f"{BASE}/img/og-hero.jpg", zh_alt=None):
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    alt = (f'<link rel="alternate" hreflang="en" href="{BASE}{canonical}">'
           f'<link rel="alternate" hreflang="zh-Hant" href="{BASE}{zh_alt}">'
           f'<link rel="alternate" hreflang="x-default" href="{BASE}{zh_alt}">') if zh_alt else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{BASE}{canonical}">
{alt}
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{BASE}{canonical}">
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
<script async src="https://www.googletagmanager.com/gtag/js?id=G-1T4PRD48L1"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-1T4PRD48L1');
</script>
<!-- Cloudflare Web Analytics --><script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{{"token": "fc52ec52f63a4268954aff761a9d5814"}}'></script><!-- End Cloudflare Web Analytics -->
<style>{CSS}h1{{letter-spacing:.02em}}h2{{letter-spacing:.02em}}.back{{letter-spacing:.05em}}</style>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700&display=swap" rel="stylesheet">
<script>try{{var m=localStorage.getItem("yw-theme");if(m==="light"||(m==="auto"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.setAttribute("data-theme","light")}}catch(e){{}}</script><link rel="stylesheet" href="/theme.css?v=20261219a"><script defer src="/theme.js?v=20261219a"></script></head>
<body>
<div class="wrap">
{body}
<footer>
<div>YIWEN64 — the 64 hexagrams of the I Ching (Book of Changes). Readings are a lens for reflection, not professional advice.</div>
<div><a href="/en/">Ask the I Ching</a> · <a href="/en/gua/">All 64 hexagrams</a> · <a href="/">中文版</a></div>
<div>Contact: <a href="mailto:mumu9988@muse.ai">mumu9988@muse.ai</a></div>
</footer>
</div>
</body>
</html>
"""

def tri_line(zh, pos):
    p, name, mean = TRI_EN[zh]
    return f"{pos} trigram: {zh} {p} · {name} — {mean}."

def gua_en_page(g):
    en = EN[g["n"]]
    zh_name = g["name"].replace("无", "無").replace("恒", "恆")
    title = f"Hexagram {g['n']} {en['pinyin']}: {en['name_en']} | YIWEN64"
    desc = (f"I Ching Hexagram {g['n']} {en['pinyin']} ({en['name_en']}): {en['keyword']}. "
            f"Plain-English meaning plus Legge's translation.")
    prev_g = GUA[g["n"] - 2] if g["n"] > 1 else GUA[63]
    next_g = GUA[g["n"]] if g["n"] < 64 else GUA[0]
    body = f"""
<header class="top">
<a class="back" href="/en/gua/">← All 64 hexagrams</a>
<h1>Hexagram {g['n']}: {e(en['pinyin'])} · {e(en['name_en'])}</h1>
<p class="hint">{e(zh_name)} — keywords: {e(en['keyword'])}</p>
</header>
<nav class="secnav" aria-label="Sections">
<a href="#meaning">Meaning</a><a href="#judgment">The Judgment</a><a href="#image">The Image</a><a href="#trigrams">Trigrams</a><a href="#ask">Ask with this hexagram</a>
</nav>
<main>
<img class="gua-img" src="/img/gua/{g['n']:02d}-640.webp" srcset="/img/gua/{g['n']:02d}-640.webp 640w, /img/gua/{g['n']:02d}.webp 1200w" sizes="(max-width:760px) 100vw, 760px" alt="Ink painting for I Ching Hexagram {g['n']} {e(en['pinyin'])} {e(en['name_en'])}" loading="lazy">
{lines_svg(bits_of(g))}
<div data-guayin data-lang="en" data-bits="{''.join(map(str,bits_of(g)))}" data-name="{e(en['pinyin'])}" data-n="{g['n']}"></div>
<script defer src="/guayin.js?v=20261217e"></script>
<h2 id="meaning">What this hexagram means</h2>
<p>{e(en['plain_en'])}</p>
<h2 id="judgment">The Judgment</h2>
<p class="jingwen" lang="zh-Hant">{e(g['guaci'])}</p>
<p>{e(en['judgment_legge'])}</p>
<p class="hint">English by James Legge, <i>The Yî King</i> (1882), public domain. Legge uses an older romanization (for example “Khien” for Qian).</p>
<h2 id="image">The Image</h2>
<p>{e(en['image_legge'])}</p>
<h2 id="trigrams">The two trigrams</h2>
<p>{e(tri_line(g['upper_trigram'], 'Upper'))}</p>
<p>{e(tri_line(g['lower_trigram'], 'Lower'))}</p>
<p class="hint">A hexagram is two three-line trigrams stacked together. The lower trigram is the inner situation; the upper is the outer world it meets.</p>
<h2 id="ask">Ask with this hexagram</h2>
<p>Have a question this hexagram speaks to? Cast your own reading — free, with an AI interpretation grounded in the original text.</p>
<p style="margin-top:16px;"><a class="cta" href="/?gua={g['n']}">Cast a hexagram — free</a></p>
<p class="hint" style="margin-top:22px;">
<a href="/en/gua/{slug(prev_g)}">← Hexagram {prev_g['n']}: {e(EN[prev_g['n']]['name_en'])}</a> ·
<a href="/en/gua/{slug(next_g)}">Hexagram {next_g['n']}: {e(EN[next_g['n']]['name_en'])} →</a> ·
<a href="/gua/{slug(g)}">中文版</a></p>
</main>
"""
    jsonld = {"@context": "https://schema.org", "@type": "Article",
              "headline": title, "description": desc,
              "inLanguage": "en", "author": {"@type": "Organization", "name": "YIWEN64"}}
    return shell(title, desc, f"/en/gua/{slug(g)}", body, jsonld,
                 og_image=f"{BASE}/img/gua-og/{g['n']:02d}.jpg", zh_alt=f"/gua/{slug(g)}")

def hub_en_page():
    rows = []
    for g in GUA:
        en = EN[g["n"]]
        rows.append(f'<a class="hub-card" href="/en/gua/{slug(g)}"><img src="/img/gua/{g["n"]:02d}-640.webp" alt="Hexagram {g["n"]} {e(en["name_en"])}" loading="lazy">'
                    f'<span class="hc-name">{g["n"]}. {e(en["pinyin"])}</span>'
                    f'<span class="hc-kw">{e(en["name_en"])} — {e(en["keyword"])}</span></a>')
    body = f"""
<header class="top hub-head">
<a class="back" href="/en/">← YIWEN64</a>
<h1>The 64 Hexagrams of the I Ching</h1>
<a class="cta cta-hero" href="/">Cast a hexagram — free</a>
<p class="hint">Every hexagram of the Book of Changes: original Chinese text, James Legge's public-domain English translation, and a plain-English meaning. Tap any hexagram to read it, or cast your own.</p>
</header>
<nav class="secnav" aria-label="Site">
<a href="/en/">Ask the I Ching</a><a href="#hexagrams">All 64 hexagrams</a><a href="/gua/">中文六十四卦</a>
</nav>
<main class="hub-main">
<div class="hub-grid" id="hexagrams">{''.join(rows)}</div>
<nav class="relhub" aria-label="More from YIWEN64">
<div>More from YIWEN64: <a href="/">Free hexagram reading</a> · <a href="/ask/">問事題庫 (question guide, Chinese)</a> · <a href="/2027.html">2027 流年運勢 (2027 outlook, Chinese)</a> · <a href="/liunian.html">2027 流年命書 (2027 year book, Chinese)</a></div>
</nav>
</main>
"""
    jsonld = [
        {"@context": "https://schema.org", "@type": "CollectionPage",
         "name": "64 Hexagrams of the I Ching", "url": f"{BASE}/en/gua/",
         "inLanguage": "en",
         "description": "All 64 I Ching hexagrams with original text, Legge's public-domain translation and plain-English meanings.",
         "isPartOf": {"@type": "WebSite", "name": "YIWEN64", "url": f"{BASE}/"}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "YIWEN64", "item": f"{BASE}/en/"},
            {"@type": "ListItem", "position": 2, "name": "64 Hexagrams", "item": f"{BASE}/en/gua/"}]}]
    return shell("64 Hexagrams of the I Ching | YIWEN64",
                 "All 64 I Ching hexagrams: original Chinese text, Legge's public-domain translation and plain-English meanings. Cast a hexagram free with AI interpretation.",
                 "/en/gua/", body, jsonld, zh_alt="/gua/")

def landing_page():
    return """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>YIWEN64 — Ask the I Ching | Free Hexagram Reading</title>
<meta name="description" content="Ask the I Ching a real question and cast a hexagram free. AI interpretation grounded in the original Book of Changes text, with all 64 hexagrams in English.">
<link rel="canonical" href="https://yiwen64.com/en/">
<link rel="alternate" hreflang="en" href="https://yiwen64.com/en/">
<link rel="alternate" hreflang="zh-Hant" href="https://yiwen64.com/">
<link rel="alternate" hreflang="x-default" href="https://yiwen64.com/">
<meta property="og:title" content="YIWEN64 — Ask the I Ching | Free Hexagram Reading">
<meta property="og:description" content="Ask the I Ching a real question and get an AI interpretation grounded in the original Book of Changes text. Free.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://yiwen64.com/en/">
<meta property="og:image" content="https://yiwen64.com/img/og-hero.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="YIWEN64 — Ask the I Ching">
<meta name="twitter:image" content="https://yiwen64.com/img/og-hero.jpg">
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
<script type="application/ld+json">{"@context": "https://schema.org", "@type": "WebSite", "name": "YIWEN64", "url": "https://yiwen64.com/en/", "inLanguage": "en", "description": "Ask the I Ching a real question and cast a hexagram free, with an AI interpretation grounded in the original Book of Changes text."}</script>
<script>try{localStorage.setItem("yw-lang","en")}catch(e){}location.replace("/");</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700&display=swap" rel="stylesheet">
<script>try{{var m=localStorage.getItem("yw-theme");if(m==="light"||(m==="auto"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.setAttribute("data-theme","light")}}catch(e){{}}</script><link rel="stylesheet" href="/theme.css?v=20261219a"><script defer src="/theme.js?v=20261219a"></script></head>
<body>
<header>
<h1>YIWEN64 — Ask the I Ching</h1>
</header>
<main>
<p>Ask the I Ching a real question. <a href="/">Continue to the free hexagram reading</a> · <a href="/en/gua/">Browse the 64 hexagrams</a></p>
</main>
<footer>
<p>YIWEN64 — the 64 hexagrams of the I Ching (Book of Changes), with free hexagram casting and AI interpretation grounded in the original text.</p>
</footer>
</body>
</html>
"""

def main():
    os.makedirs("en/gua", exist_ok=True)
    urls = [f"{BASE}/en/", f"{BASE}/en/gua/"]
    for g in GUA:
        open(f"en/gua/{slug(g)}.html", "w").write(gua_en_page(g))
        urls.append(f"{BASE}/en/gua/{slug(g)}")
    open("en/gua/index.html", "w").write(hub_en_page())
    open("en/index.html", "w").write(landing_page())
    sm = open("sitemap.xml").read()
    add = [u for u in urls if f"<loc>{u}</loc>" not in sm]
    if add:
        sm = sm.replace("</urlset>", "\n".join(f"<url><loc>{u}</loc></url>" for u in add) + "\n</urlset>")
        open("sitemap.xml", "w").write(sm)
    print(f"generated 64 EN gua pages + hub + landing, sitemap +{len(add)} urls")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
