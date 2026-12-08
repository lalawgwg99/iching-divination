#!/usr/bin/env python3
"""從維基文庫《周易》各卦頁抓彖傳、大象傳、小象傳原文，存 data/tuanxiang.json。
來源：zh.wikisource.org 周易/<卦名>（公有領域古籍文本）。抓不到的卦留空並在結尾列出。"""
import json, re, sys, time, urllib.parse, urllib.request

GUA = json.load(open("data/gua.json"))
NAMES = [g["name"] for g in GUA]

def fetch_wikitext(name):
    page = urllib.parse.quote(f"周易/{name}")
    url = f"https://zh.wikisource.org/w/api.php?action=parse&page={page}&prop=wikitext&format=json&formatversion=2"
    req = urllib.request.Request(url, headers={"User-Agent": "yiwen-site/1.0 (iching study; contact via site)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        d = json.load(r)
    return d["parse"]["wikitext"]

def clean(s):
    s = re.sub(r"\{\{\*\|[^}]*\}\}", "", s)          # 校勘註
    s = re.sub(r"-\{([^}]*)\}-", r"\1", s)           # 繁簡轉換標記
    s = re.sub(r"<[^>]+>", "", s)                     # span 等標籤
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = s.replace("'''", "").replace("''", "")
    s = re.sub(r"\s+", "", s)
    return s.strip()

def section_lines(wt, marker):
    """回傳 marker 段落（*'''彖曰：''' 之後、下一 *''' 段落之前）的行。"""
    lines = wt.split("\n")
    out, on = [], False
    for ln in lines:
        if marker in ln and "'''" in ln:
            on = True
            continue
        if on and ln.startswith("*'''"):
            break
        if on:
            out.append(ln)
    return out

def parse_gua(wt):
    tuan_lines = section_lines(wt, "彖曰")
    tuan = "".join(clean(re.sub(r"^\*+", "", ln)) for ln in tuan_lines if ln.strip())
    xiang_lines = section_lines(wt, "象曰")
    daxiang, xiaoxiang = "", []
    for ln in xiang_lines:
        if ln.startswith("**"):
            daxiang += clean(re.sub(r"^\*+", "", ln))
        elif ln.startswith("*#"):
            xiaoxiang.append(clean(re.sub(r"^\*#", "", ln)))
    return {"tuan": tuan, "daxiang": daxiang, "xiaoxiang": xiaoxiang}

def main():
    out, missing = {}, []
    for name in NAMES:
        try:
            wt = fetch_wikitext(name)
            p = parse_gua(wt)
            if not p["tuan"] or not p["daxiang"]:
                missing.append(name)
                print(f"WARN {name}: tuan={len(p['tuan'])} daxiang={len(p['daxiang'])} xiao={len(p['xiaoxiang'])}")
            out[name] = p
            print(f"OK {name}: 彖{len(p['tuan'])}字 大象{len(p['daxiang'])}字 小象{len(p['xiaoxiang'])}條")
        except Exception as e:
            missing.append(name)
            out[name] = {"tuan": "", "daxiang": "", "xiaoxiang": []}
            print(f"FAIL {name}: {e}")
        time.sleep(0.3)
    json.dump(out, open("data/tuanxiang.json", "w"), ensure_ascii=False, indent=1)
    print("missing:", missing)
    return 0

if __name__ == "__main__":
    sys.exit(main())
