#!/usr/bin/env python3
"""用 Cloudflare Workers AI 批次生成 384 爻本站白話，存 data/yao_baihua.json。
每卦一次呼叫（6 爻），以爻辭＋小象原文接地；解析失敗重試一次。
成本：Workers AI 免費額度內（64 次呼叫），方法記錄於回報。"""
import json, re, sys, time, urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

API = "https://api.cloudflare.com/client/v4"
MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
GUA = json.load(open("data/gua.json"))
TX = json.load(open("data/tuanxiang.json"))

def acct_id():
    r = urllib.request.Request(f"{API}/accounts?per_page=5")
    add_surrogate_to_request(r, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    with urllib.request.urlopen(r, timeout=30) as resp:
        return read_json_response(resp)["result"][0]["id"]

ACCT = acct_id()
SIMP_RE = re.compile(r"[龙门见观变发过还请让说认为时来对现点开关远运进实适这个么与后样]")  # 无為周易原文用字，不列入

def ai(messages, max_tokens=900):
    body = json.dumps({"messages": messages, "max_tokens": max_tokens}).encode()
    r = urllib.request.Request(f"{API}/accounts/{ACCT}/ai/run/{MODEL}", data=body, method="POST")
    r.add_header("Content-Type", "application/json")
    add_surrogate_to_request(r, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    with urllib.request.urlopen(r, timeout=120) as resp:
        d = read_json_response(resp)
    res = d.get("result") or {}
    txt = res.get("response") or ""
    if not txt and res.get("choices"):
        txt = res["choices"][0]["message"]["content"]
    return str(txt).strip()

SYS = ("你是《周易》白話譯者。把給你的爻辭逐爻譯成一句現代白話（25–45 字），"
       "先說清這一爻的處境，再點出提醒，保留原文的關鍵意象（如龍、淵、田等）不要丟掉。"
       "只能依爻辭與小象原文的意思譯，不可杜撰原文沒有的內容，不可鐵口直斷吉凶。"
       "全文繁體中文（台灣用法），嚴禁簡體字。"
       "只輸出 JSON（雙引號）：{\"yao\":[{\"label\":\"初九\",\"baihua\":\"...\"},...]}，順序與輸入相同，不要加任何其他文字。")

def gen_gua(g):
    tx = TX.get(g["name"], {})
    xiao = tx.get("xiaoxiang", [])
    lines = []
    for i, y in enumerate(g["yao"]):
        x = xiao[i] if i < len(xiao) else ""
        lines.append(f"{y['label']}：「{y['text']}」" + (f"（小象：{x}）" if x else ""))
    user = f"第{g['n']}卦 {g['name']}，卦辭「{g['guaci']}」。\n" + "\n".join(lines) + "\n請逐爻輸出白話 JSON。"
    msgs = [{"role": "system", "content": SYS}, {"role": "user", "content": user}]
    for attempt in range(2):
        txt = ai(msgs)
        if SIMP_RE.search(txt):
            msgs.append({"role": "user", "content": "請全部改寫為繁體中文（台灣用法），嚴禁簡體字，只輸出 JSON。"})
            txt = ai(msgs)
        m = re.search(r"\{[\s\S]*\}", txt)
        raw = m.group(0) if m else txt
        try:
            try:
                d = json.loads(raw)
            except Exception:
                import ast
                d = ast.literal_eval(raw)
            arr = d["yao"]
            if len(arr) != 6:
                raise ValueError("count")
            out = {}
            for i, item in enumerate(arr):
                lab = g["yao"][i]["label"]
                b = str(item.get("baihua", "")).strip()
                if not b or len(b) < 8:
                    raise ValueError("empty")
                out[lab] = b[:120]
            return out
        except Exception as e:
            if attempt == 1:
                raise
            msgs.append({"role": "user", "content": "格式錯誤。只輸出 JSON：{\"yao\":[{\"label\":\"...\",\"baihua\":\"...\"}]}，共 6 爻。"})
    raise RuntimeError("unreachable")

def main():
    out = {}
    if len(sys.argv) > 1 and sys.argv[1] == "--resume":
        try:
            out = json.load(open("data/yao_baihua.json"))
        except Exception:
            out = {}
    fails = []
    for g in GUA:
        if g["name"] in out and len(out[g["name"]]) == 6:
            continue
        try:
            out[g["name"]] = gen_gua(g)
            print(f"OK {g['name']}", flush=True)
        except Exception as e:
            fails.append(g["name"])
            print(f"FAIL {g['name']}: {e}", flush=True)
        json.dump(out, open("data/yao_baihua.json", "w"), ensure_ascii=False, indent=1)
        time.sleep(0.5)
    print("done, fails:", fails)
    return 0

if __name__ == "__main__":
    sys.exit(main())
