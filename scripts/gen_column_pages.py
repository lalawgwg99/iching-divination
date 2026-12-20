#!/usr/bin/env python3
"""搜尋專欄：有人正在搜的問題，白話長文，文內嵌問事入口（q預填）。
位置：首頁次要入口、頁尾、問事題庫互連。紅線：不鐵口直斷、不給醫療法律投資建議。
新增文章：在 ARTICLES 加一筆重跑即可，index 與 sitemap 自動補。"""
import os, re, sys
from urllib.parse import quote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_gua_pages import page_shell, e, sidebar
from gen_ask_pages import gua_ref

ARTICLES = [
 dict(slug="want-to-quit", cat="工作抉擇",
  title="想離職但不敢？先分清是累了，還是真的不適合",
  desc="想離職又不敢走，多半不是膽小，是還沒分清：是累了需要休息，還是這份工作真的不適合你。三個問題幫你分清，再看困、遯、革三卦怎麼談撐與走的時機，免費起一卦看節奏。",
  lede="年底最常聽到的一句話是「等領完年終我就走」。可是年終領完，又開始猶豫。猶豫不代表你沒用，通常是因為「想走」裡面混了三件不同的事，沒拆開，就下不了決定。",
  date="2026-12-19",
  q="我現在這份工作，是該繼續撐，還是準備離開？時機對不對？",
  cta="帶著這個問題，免費起一卦 →",
  guas=["困","遯","革"],
  sections=[
   ("先分清：你是累了，還是真的不適合？",
    ["累了和不適合，感覺很像，解法完全相反。累了的人，休息兩週、睡飽、把積壓的假休完，回來會發現事情沒那麼糟；不適合的人，休假回來第一天，看到信箱就開始胸悶，因為消耗你的不是工作量，是工作本身：做的事情跟你的能力、興趣、價值觀長期對不起來。",
     "一個簡單的分辨法：想像主管明天換人、工作量減半，你還想走嗎？想，代表問題在工作本身；不想了，代表問題在環境與疲勞。前者要規劃離開，後者先談調整與休息，不要用離職解決疲勞——換個地方，你還是會累，而且還賠上資歷。"]),
   ("三個問題，誠實回答自己",
    ["第一，這份工作過去一年，讓你變強了還是變鈍了？學到新東西、累積到能帶走的本事，代表它還在餵養你；每天只是重複、消耗、等下班，代表養分已經停了。",
     "第二，你的不滿是對「這家公司」，還是對「這一行」？對公司，換一家同行就能解決，風險低；對這一行，要換的是跑道，準備期長得多，別用換公司的速度換跑道。",
     "第三，如果現在走，你的存款能撐幾個月？這題最現實，也最能降焦慮。能撐半年以上，你有慢慢挑的本錢；只能撐一兩個月，先別裸辭，把找工作當成第二份工作做，拿到下一站再走。數字攤開，恐懼會小很多。"]),
   ("易經怎麼看「撐」與「走」",
    ["易經裡談這種處境的卦，講的從來不是「走或不走」的判決，而是時機與姿態。困卦談的是被困住時怎麼守住自己、不亂動；遯卦談的是該退的時候怎麼退得漂亮、不硬碰硬；革卦談的是局面真的要翻新時，怎麼改才站得住。三卦放在一起看，其實是一條完整的路：先看清自己是被困、該退，還是到了該變革的時候。",
     "順序很重要。很多人跳過「看清」，直接衝去變革，結果新工作做三個月，又回到同樣的痛苦。卦象陪你做的，就是先把現在這一站看清楚，再決定下一步的節奏。"]),
   ("決定之前，先做這三件小事",
    ["一，把離開的代價寫下來：年終、獎金、特休、資歷、空窗期生活費，一項一項算，不要用感覺估。二，把下一站的樣子寫下來：什麼產業、什麼職位、薪水底線、不能接受的條件，寫不出來就先不要走，你要逃的不是這裡，你要去的是哪裡要先有。三，給自己一個期限：例如「三個月內投滿二十份履歷、面試五家」，有期限的準備不會變成無限期的拖延。",
     "三件事做完，多數人會發現答案自己浮出來了：要嘛安心留下來談調整，要嘛心裡有底地開始走。還卡著的，再起一卦看節奏——卦不是替你決定，是幫你看現在適合推進、等待，還是先蓄力。"]),
  ],
  faqs=[("想離職但不敢，是不是我太膽小？","多半不是。是不滿的原因還沒拆開：累了、不適合、怕空窗，三件事混在一起，誰都會卡。拆開逐件處理，決定就容易得多。"),
        ("領完年終再走，還是現在就走？","先算數字：年終差多少、空窗期能撐幾個月、下一站找好了沒。數字清楚了，再看時機節奏，不要只為了年終多撐半年消耗自己，也不要為了賭一口氣放棄該拿的。"),
        ("起卦會直接告訴我該不該離職嗎？","不會，也不應該。卦看的是你現在的處境與節奏：適合守、適合退、還是到了變革的時候。決定永遠在你手上，卦給的是換個角度想清楚的線索。")],
  related=[("/ask/work-choice","工作要不要換"),("/ask/change-job","該不該轉職"),("/ask/decision","二選一決策"),("/ask/wealth","財運節奏")]),
 dict(slug="meihua-tiyong", cat="易經白話",
  title="梅花易數在看什麼？體卦是你，用卦是事",
  desc="梅花易數不先看吉凶，先分體卦與用卦：體卦是你自己，用卦是你問的事。事來生你是進益，你一直生事是耗損。是它在養你，還是你在養它？白話講清體用，免費起一卦看你和這件事合不合拍。",
  lede="傳說邵雍看梅花時，兩隻麻雀爭枝掉下來，他說：「不動不占，不因事不占。」——沒事不要占，出了怪事才占。就這一占，後人把這套方法叫梅花易數。",
  date="2026-12-20",
  q="我現在卡住的這件事，是它在養我，還是我在養它？我該怎麼調整？",
  cta="帶著這個問題，免費起一卦 →",
  guas=["頤","益","損"],
  sections=[
   ("體卦是你，用卦是事",
    ["梅花法不擲銅錢，用眼前的數字起卦：時間、字數、聲音都可以。卦出來之後，它看的東西跟一般人想的不一樣：不先看吉凶，先分「體」和「用」。",
     "不動的那一卦叫體卦，是你自己。有動爻的那一卦叫用卦，是你問的那件事。中間藏的互卦，是事情進行的中段；動爻變出的變卦，是結局。先看你站在哪裡，再看事情怎麼對你，中間會經過什麼，最後走向哪——順序看懂了，卦就不再是一團術語。"]),
   ("是它在養你，還是你在養它？",
    ["分好體用，梅花法只問一個問題：這件事跟你，是什麼關係？",
     "事來生你，叫進益——做起來有人幫、越做越有。你一直生事，叫耗損——錢、時間、心力一直往外流，回不來。邵雍的原話很直白：「體生用，有耗失之患；用生體，有進益之喜。」",
     "想想你現在卡住的那件事：是它在養你，還是你在養它？光是這一句，很多人心裡就有答案了。工作也好、感情也好，一直付出卻被抽乾，就是體生用；這時候要調整的往往不是更努力，而是先留力、設停損。"]),
   ("推數又須明理：卦給方向，常識定答案",
    ["但邵雍也留了警告。有一晚有人敲門借東西，他兒子算出「金短木長」，斷是鋤頭。邵雍說不對，是斧頭——「夜裡誰用鋤頭？斧頭才合劈柴。」他留下一句：「推數又須明理，推數不推理，是不得也。」",
     "卦給方向，常識定答案。這也是我們解卦的方式：不鐵口直斷，把你和事情的關係攤開，陪你看清自己站在哪裡。卦不是替你做決定，是把「你」和「這件事」的關係攤開來看。"]),
  ],
  faqs=[("梅花起卦的體卦、用卦是什麼？","不動的那一卦叫體卦，代表你自己；有動爻的那一卦叫用卦，代表你問的事。看兩者五行相生相剋：事來生你，是進益；你一直生事，是耗損；中間的互卦看過程，變卦看結局。"),
        ("體生用是不是就代表不好？","不一定。體生用是你一直在付出、耗損自己，提醒你留力、設停損，不是判決。短期投入換長期回報，有時本來就要先付出；怕的是無止境地流出去、回不來。先看清關係，再決定怎麼調整。"),
        ("梅花起卦和擲銅錢有什麼不同？","擲銅錢看的是卦爻辭的故事與處境；梅花法用時間、字數等數字起卦，先分體用，看你和事情的關係。兩種看法可以對照：爻辭給畫面，體用給關係。")],
  related=[("/column/want-to-quit","想離職但不敢？"),("/ask/decision","二選一決策"),("/ask/daily","每日一卦"),("/gua/","六十四卦")]),
]

def article_page(a):
    canon = f"/column/{a['slug']}"
    href = f"/?q={quote(a['q'])}"
    secs = []
    for i, (h, ps) in enumerate(a["sections"]):
        secs.append(f'<h2 id="sec-{i}">{e(h)}</h2>' + "".join(f"<p>{e(p)}</p>" for p in ps))
        if i == 0:  # 文內嵌問事：讀完第一段就給入口
            secs.append(f'<a class="cta" href="{href}">{e(a["cta"])}</a>')
    guas = "".join(gua_ref(n) for n in a["guas"])
    others = "・".join(f'<a href="{u}">{e(n)}</a>' for u, n in a["related"])
    body = f"""
<header class="top">
<a class="back" href="/column/">← 易問專欄</a>
<h1>{e(a['title'])}</h1>
<p class="hint">{e(a['lede'])}</p>
</header>
<nav class="secnav" aria-label="本頁分段導覽">
{''.join(f'<a href="#sec-{i}">{e(h.split("：")[0].split("，")[0])}</a>' for i, (h, _) in enumerate(a["sections"]))}<a href="#sec-faq">常見問題</a>
</nav>
<main>
{''.join(secs)}
<h2>相關卦象</h2>
<p>下面幾卦，是這類處境最常碰到的。卦辭引自《周易》原文，附一句傳統解讀。先說好：卦象是換個角度想事情的線索，不會直接給你答案。</p>
{guas}
<a class="cta" href="{href}">{e(a['cta'])}</a>
<p class="hint">兩個選項都想對照看看：<a href="/?tab=ask&goto=decision&q={quote(a['q'])}">去決策卦陣，留與走各起一卦 →</a></p>
<h2 id="sec-faq">常見問題</h2>
{''.join(f"<h3>{e(q)}</h3><p>{e(x)}</p>" for q, x in a["faqs"])}
<p class="hint">提醒：本站解讀僅供思考角度之用，非專業建議。涉及金錢、法律、醫療的決定，請另行諮詢專業人士；決定永遠在你手上。</p>
<nav class="relhub" aria-label="相關入口"><div>接著看：{others}・<a href="/column/">易問專欄</a>・<a href="/ask/">問事題庫</a></div></nav>
<div class="navrow"><a href="/column/">← 回專欄</a><a href="/">回首頁問事 →</a></div>
</main>
"""
    jsonld = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "易問 YIWEN64", "item": "https://yiwen64.com/"},
        {"@type": "ListItem", "position": 2, "name": "易問專欄", "item": "https://yiwen64.com/column/"},
        {"@type": "ListItem", "position": 3, "name": a["title"], "item": f"https://yiwen64.com{canon}"}]},
        {"@context": "https://schema.org", "@type": "Article", "headline": a["title"],
         "description": a["desc"], "datePublished": a["date"], "inLanguage": "zh-Hant",
         "author": {"@type": "Organization", "name": "易問 YIWEN64"},
         "publisher": {"@type": "Organization", "name": "易問 YIWEN64"},
         "mainEntityOfPage": f"https://yiwen64.com{canon}"},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": x}}
            for q, x in a["faqs"]]}]
    return page_shell(f"{a['title']}｜易問專欄", a["desc"], canon, body, jsonld)

def index_page():
    rows = "".join(
        f'<a class="ask-row" data-cat="{e(a["cat"])}" href="/column/{a["slug"]}"><span>{e(a["title"])}</span><span class="ar-go">→</span></a>'
        for a in ARTICLES)
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>易問專欄</h1>
<p class="hint">寫給正在卡住的人：感情、工作、抉擇，先把問題想清楚，再起卦看節奏。白話寫，不鐵口直斷，決定永遠在你手上。</p>
</header>
<main>
<p class="sb-verdict">先想清楚，再起卦：目前 {len(ARTICLES)} 篇，搜標題或點左邊分類。<small>白話寫，不鐵口直斷；讀到有感的那篇，文內就能直接免費起卦。</small></p>
{rows}
<a class="cta" href="/">帶著你的問題，免費起一卦 →</a>
<nav class="relhub" aria-label="相關入口"><div>接著看：<a href="/ask/">問事題庫</a>・<a href="/ask/love">感情占卜</a>・<a href="/ask/work-choice">工作要不要換</a>・<a href="/gua/">六十四卦</a></div></nav>
<div class="navrow"><a href="/">← 回首頁問事</a></div>
</main>
"""
    cat_counts = {}
    for a in ARTICLES:
        cat_counts[a["cat"]] = cat_counts.get(a["cat"], 0) + 1
    cats = [("全部專欄", len(ARTICLES), "#", "")] + [
        (c, n, "#", c) for c, n in cat_counts.items()]
    latest = ARTICLES[-1]
    live = (f'<div class="sb-live"><div class="sb-h">最新一篇</div>'
            f'<a href="/column/{latest["slug"]}"><span class="g" style="font-size:17px;line-height:1.55">{e(latest["title"])}</span>'
            f'<span class="b">{latest["date"]}・{e(latest["cat"])}</span></a></div>')
    body = ('<div class="sb-layout">'
            + sidebar("column", "易問專欄", "搜專欄標題", cats, live_extra=live)
            + '<div class="sb-main">' + body + "</div></div>")
    jsonld = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "易問 YIWEN64", "item": "https://yiwen64.com/"},
        {"@type": "ListItem", "position": 2, "name": "易問專欄", "item": "https://yiwen64.com/column/"}]}]
    return page_shell("易問專欄：感情、工作、抉擇，先想清楚再起卦｜易問 YIWEN64",
                      "易問專欄：想離職但不敢、感情卡住、二選一猶豫，先用白話把問題拆清楚，再看易經卦象談的節奏與時機，文內可直接免費起卦。每天免費3次，不用註冊。",
                      "/column/", body, jsonld)

def main():
    os.makedirs("column", exist_ok=True)
    for a in ARTICLES:
        open(f"column/{a['slug']}.html", "w").write(article_page(a))
    open("column/index.html", "w").write(index_page())
    sm = open("sitemap.xml").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    for u in ["https://yiwen64.com/column/"] + [f"https://yiwen64.com/column/{a['slug']}" for a in ARTICLES]:
        if u not in locs:
            sm = sm.replace("</urlset>", f"<url><loc>{u}</loc></url>\n</urlset>")
    open("sitemap.xml", "w").write(sm)
    print(f"generated {len(ARTICLES)} column articles + index, sitemap now {len(re.findall(r'<loc>', sm))} urls")

if __name__ == "__main__":
    main()
