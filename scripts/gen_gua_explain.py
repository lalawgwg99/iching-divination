#!/usr/bin/env python3
"""批次預產 64 卦白話解說（NVIDIA Build 階躍模型），輸出 data/gua_explain.json。
可續跑：已完成的卦跳過，每卦存檔。用法：python3 scripts/gen_gua_explain.py [卦序...]（不給=全部）"""
import json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUA = json.load(open(f"{ROOT}/data/gua.json"))
OUT = f"{ROOT}/data/gua_explain.json"
HELPER = os.path.expanduser("~/workspace/custom-connectors/custom.nvidia-build/bin/chat.py")
MODEL = "stepfun-ai/step-5-preview"

PROMPT = """你是易經白話解說作者，寫給完全不懂易經的現代人看。繁體中文，講人話。

第{n}卦「{name}卦」，上卦{upper}、下卦{lower}。
卦辭原文：{guaci}
六爻爻辭原文：
{yao}

請只輸出一個 JSON 物件，不要任何其他文字、不要 markdown 圍欄，格式：
{{"guayi":"白話卦義，150到200字，講這一卦在講什麼處境、核心提醒是什麼，不要逐字翻譯卦辭，不要恐嚇、不要保證結果",
"ask_fit":"適合拿這一卦問什麼，一句話，舉具體情境例子",
"ask_unfit":"不適合問什麼或問的時候要注意什麼，一句話",
"yao_tips":["六爻各一句白話提醒，依初爻到上爻順序，每句25字內，講這一爻的位置處境與該怎麼做，不要重複爻辭原文"]}}

yao_tips 必須正好 6 句。不要用簡體字。不要用「總而言之」「值得注意的是」這類套話。"""

def gen_one(g):
    yao = "\n".join(f"{y['label']}：{y['text']}" for y in g["yao"])
    prompt = PROMPT.format(n=g["n"], name=g["name"], upper=g["upper_trigram"],
                           lower=g["lower_trigram"], guaci=g["guaci"], yao=yao)
    for attempt in range(3):
        t0 = time.time()
        r = subprocess.run([sys.executable, HELPER, "--model", MODEL, "--max-tokens", str(6000 + attempt * 3000)],
                           input=prompt, capture_output=True, text=True, timeout=420)
        out = r.stdout.strip()
        if r.returncode == 0 and out and out != "None":
            m = re.search(r"\{.*\}", out, re.S)
            if m:
                try:
                    d = json.loads(m.group(0))
                    assert d["guayi"] and d["ask_fit"] and d["ask_unfit"]
                    assert len(d["yao_tips"]) == 6
                    d["name"] = g["name"]; d["model"] = MODEL
                    print(f"[{g['n']:02d} {g['name']}] ok {time.time()-t0:.0f}s", flush=True)
                    return g["n"], d
                except Exception as e:
                    print(f"[{g['n']:02d} {g['name']}] parse fail: {e}", flush=True)
        else:
            print(f"[{g['n']:02d} {g['name']}] attempt{attempt+1} rc={r.returncode} {r.stderr.strip()[-160:]}", flush=True)
        time.sleep(30 * (attempt + 1))
    return g["n"], None

def main():
    want = [int(x) for x in sys.argv[1:]] or list(range(1, 65))
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    todo = [g for g in GUA if g["n"] in want and str(g["n"]) not in done]
    print(f"todo {len(todo)} / want {len(want)} / already {len(done)}", flush=True)
    with ThreadPoolExecutor(max_workers=2) as ex:
        for n, d in ex.map(gen_one, todo):
            if d:
                done[str(n)] = d
                json.dump(done, open(OUT, "w"), ensure_ascii=False, indent=1)
    print(f"done total {len(done)}/64", flush=True)

if __name__ == "__main__":
    main()
