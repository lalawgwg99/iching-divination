#!/usr/bin/env python3
"""產生 2027 兩頁 SEO：犯太歲四生肖（易經角度）＋值年卦地澤臨。
事實查證（2026-12-14）：2027 丁未年，太歲在未；羊值、牛沖兼刑（丑未沖、丑戌未三刑）、
鼠害（子未害）、狗刑兼破（未戌刑、未戌破），地支關係依《三命通會》。
值年卦地澤臨依邵雍《皇極經世》後世推卦系統（鼎世／姤運／臨值年），頁面明示為推卦說法、非定論。
卦辭逐字引自 data/gua.json。紅線：不鐵口直斷、不承諾化解、不賣安太歲。"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_gua_pages import page_shell, e, PINYIN
from gen_ask_pages import gua_ref

CTA = ('<a class="cta" href="/liunian.html">看我的 2027 流年命書免費預覽 →</a>'
       '<p class="hint">預覽免費：先看你的命卦、2027 流年卦與逐月節奏，再決定要不要看完整命書。'
       '也可以先看<a href="/sample">公開樣張</a>。</p>')
DISCLAIMER = ('<p class="hint">提醒：太歲與值年卦是傳統民俗與術數的說法，本站解讀僅供思考角度之用，'
              '非專業建議，也不保證任何結果。涉及金錢、法律、醫療的決定，請另行諮詢專業人士。</p>')

def faq_ld(faqs):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
        for q, a in faqs]}

def taisui_page():
    faqs = [
        ("2027 年犯太歲的是哪幾個生肖？",
         "2027 是丁未年，太歲在未。屬羊值太歲（本命年）、屬牛沖太歲兼刑、屬鼠害太歲、屬狗刑太歲兼破，一共四個生肖。算法是拿生肖地支與年支「未」比對值、沖、刑、害、破的關係。"),
        ("犯太歲就一定會倒楣嗎？",
         "本站不這樣看。犯太歲是民俗提醒你「今年變動比較多、做事留點餘裕」，不是判決。易經的角度是：變動的年份更要看節奏，哪幾個月適合動、哪幾個月該守，比擔心一整年有用。"),
        ("安太歲有用嗎？易問有賣嗎？",
         "安太歲是民間信仰的儀式，信的人求心安，本站不賣、也不評斷。我們提供的是另一個角度：用易經看你 2027 年的逐月節奏，把注意力放在能控制的事情上。"),
        ("生肖以農曆年還是立春為界？",
         "民俗上多以農曆新年為界，八字命理以立春為界。2027 年立春在 2 月 4 日、農曆正月初一在 2 月 6 日，出生在這幾天前後的人，兩種算法生肖可能不同，查的時候留意一下。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 犯太歲四生肖：羊、牛、鼠、狗，易經怎麼看</h1>
<p class="hint">2027 是丁未年，太歲在未。屬羊值太歲、屬牛沖太歲、屬鼠害太歲、屬狗刑太歲。別人教你安太歲，易問陪你用易經看節奏：變動的年份，哪幾個月該動、哪幾個月該守。</p>
</header>
<nav class="secnav" aria-label="本頁分段導覽">
<a href="#sec-which">哪四個生肖</a>
<a href="#sec-guas">各生肖對照卦象</a>
<a href="#sec-how">犯太歲怎麼辦</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main>
<h2 id="sec-which">2027 丁未年，哪四個生肖犯太歲</h2>
<p>太歲是民間信仰裡每年輪值的歲神，2027 年輪到「未」。算法很簡單：拿你的生肖跟「未」比一比，看是撞上、沖到，還是相刑、相害、相破。2027 年被點名的有四個生肖：</p>
<p>屬羊——值太歲，就是本命年，跟太歲同一個生肖。<br>屬牛——沖太歲，跟太歲正面對沖，還兼帶相刑。<br>屬鼠——害太歲，暗地裡容易有耗損。<br>屬狗——刑太歲兼破，自己跟自己過不去的那種。</p>
<p>先講清楚：犯太歲是民俗提醒，不是命運判決。說穿了，它就是提醒你：今年變動比較多，做決定留一點餘裕，話不要說死，錢不要押滿。易經講的也是同一件事——情況變了，步調就要跟著調整。</p>
<h2 id="sec-guas">四個生肖，各對照一卦看節奏</h2>
<p>四個生肖，各配一卦看節奏。卦辭是《周易》原文，附一句白話。卦象是線索，不是答案，更不是保證。</p>
<h3>屬羊・值太歲（本命年）：看坤卦，承載與守成</h3>
<p>本命年最忌諱的是急著證明自己。坤卦講的是承載、順勢、把基本盤顧好——今年適合把手邊的事做扎實，大動作留給節奏對的月份。</p>
{gua_ref("坤")}
<h3>屬牛・沖太歲：看需卦，等待不是停滯</h3>
<p>沖是正面對撞，民間說法是變動大。需卦講「有孚，光亨」——等待的時候把準備做齊，衝突的年份先看清局勢再出手，比硬碰硬划算。</p>
{gua_ref("需")}
<h3>屬鼠・害太歲：看比卦，親近對的人</h3>
<p>害講的是暗地裡的耗損，多半來自人際。比卦講親比、結盟——今年把時間花在值得信任的人身上，合約與金錢往來白紙黑字，耗損自然少。</p>
{gua_ref("比")}
<h3>屬狗・刑太歲兼破：看謙卦，低調有終</h3>
<p>刑與破都帶著「自己跟自己過不去」的味道，口舌與自責最傷。謙卦是六十四卦裡少數六爻皆吉的卦，講的是放低姿態、把事情做完——今年少爭一口氣，多留一分餘地。</p>
{gua_ref("謙")}
<h2 id="sec-how">犯太歲，實際上可以做什麼</h2>
<p>三件實際的事，比什麼儀式都有用：</p>
<p>一、大決定拆小。換工作、買房、創業，不要在情緒最高的時候一次定案。先把數字算清楚，再用<a href="/?tab=ask&goto=decision">決策卦陣</a>把兩個選項攤開對照。</p>
<p>二、看月份。同樣是變動的一年，十二個月節奏不一樣。2027 流年命書免費預覽會先給你逐月曲線：哪幾個月適合往前衝、哪幾個月先守，先看再決定。</p>
<p>三、身體和錢都留餘裕。睡飽一點、存款多留一點，這比安什麼都實際。</p>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
<div class="navrow"><a href="/2027/lamp">2027 線上點心燈 →</a><a href="/2027/year-hexagram">2027 值年卦地澤臨 →</a></div>
</main>
"""
    return page_shell(
        "2027 犯太歲四生肖：羊牛鼠狗，易經怎麼看｜易問 YIWEN64",
        "2027 丁未年犯太歲：屬羊值太歲、屬牛沖太歲、屬鼠害太歲、屬狗刑太歲。易問不用安太歲嚇你，用易經坤、需、比、謙四卦陪你看節奏，附 2027 流年命書免費預覽。",
        "/2027/taisui", body, faq_ld(faqs))

def year_hexagram_page():
    faqs = [
        ("2027 值年卦為什麼是地澤臨？",
         "依邵雍《皇極經世》後世推卦系統：六十年鼎世（火風鼎）、十年姤運（天風姤）之下，2027 丁未年的年度值卦配地澤臨。這是術數推演的一種說法，各家排法不一，本站照實說明來源，不當成定論。"),
        ("臨卦「至于八月有凶」是什麼意思？",
         "臨卦卦辭「元亨。利貞。至于八月有凶」：大勢向好，但盛極之後要防轉折。傳統解讀把八月看成陰長陽消的敏感窗，提醒人在順境裡預留退路。放到個人身上，就是上半年推進、下半年守成的節奏參考。"),
        ("值年卦跟我個人的流年卦有什麼不同？",
         "值年卦看的是整年的大氣候，所有人同一卦；你的流年卦是依你的生日起的，看的是你個人在這一年裡的節奏。氣候相同，每個人的走法不同——想看自己的，用流年命書免費預覽。"),
        ("2027 是紅羊年，真的會出大事嗎？",
         "丙午、丁未相連，民間稱「赤馬紅羊」，歷史上被附會過幾次大事件。本站不做這類預言。臨卦本身講的是二陽漸長、親臨現場、逐項核對——把注意力放在自己能控制的事上，比猜大局有用。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 值年卦：地澤臨，元亨利貞，八月有凶</h1>
<p class="hint">「值年卦」就是古人替每一年配的一卦，用來看這一年的大氣候。依《皇極經世》這套推算法，2027 年配到第十九卦「臨」。卦辭本來一片大好，卻留了一句煞車——「至于八月有凶」。這一頁把這卦講清楚，再陪你看自己的節奏。</p>
</header>
<nav class="secnav" aria-label="本頁分段導覽">
<a href="#sec-why">為什麼是臨卦</a>
<a href="#sec-gua">臨卦原文</a>
<a href="#sec-you">跟你有什麼關係</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main>
<h2 id="sec-why">2027 丁未年，值年卦為什麼是地澤臨</h2>
<p>這套排法出自北宋邵雍的《皇極經世》。簡單說，他把時間切成大段落，每一段配一卦，後人再細分到每一年。照這套算法，2027 丁未年配到地澤臨。先說清楚：這是術數推演的一種說法，各家排法不完全一樣。我們照實交代來源，把它當看年份氣候的一個角度，不是預言。</p>
<p>臨卦的樣子是：下面是澤、上面是地，兩條陽爻在底部慢慢長起來。不是一下子衝出來，是慢慢回升——像冬天快結束，地底下的暖氣一點一點往上冒，慢，但方向定了。合起來看，2027 年的底色是：事情要親自到場看、好好談、逐項核對，不適合坐在上面發號施令。</p>
<h2 id="sec-gua">臨卦原文</h2>
<img class="hero-img" src="/img/gua/19.webp" alt="臨卦水墨圖" loading="lazy">
{gua_ref("臨")}
<p>卦辭前半「元亨。利貞」，意思是大勢可成、走正道有利。緊接著「至于八月有凶」，是整卦最重要的一句煞車：好到一個程度，要防轉折。傳統解讀認為，到了農曆八月前後，順境裡鬆懈埋下的問題會開始浮出來。放到一年節奏上很簡單：上半年往前推進，下半年守成收口——機會在前面，風險在後面。</p>
<h2 id="sec-you">值年卦是氣候，你的流年卦是走法</h2>
<p>值年卦所有人同一支，看的是大氣候；但同一年裡，每個人的節奏完全不同。易問的 2027 流年命書依你的生日起命卦與流年卦，逐月給分數與宜忌——哪幾個月適合推進、哪幾個月該守，先用免費預覽看曲線，再決定要不要看完整命書。犯太歲的羊、牛、鼠、狗，也建議一起看<a href="/2027/taisui">犯太歲四生肖</a>那頁的對照卦象。</p>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
<div class="navrow"><a href="/2027/taisui">← 2027 犯太歲四生肖</a><a href="/2027/lamp">2027 線上點心燈 →</a></div>
</main>
"""
    return page_shell(
        "2027 值年卦地澤臨：元亨利貞，八月有凶｜易問 YIWEN64",
        "2027 丁未年值年卦地澤臨，依《皇極經世》推卦：二陽漸長、親臨核對，卦辭元亨利貞、至于八月有凶。易問把卦講清楚，附你的 2027 流年命書免費預覽。",
        "/2027/year-hexagram", body, faq_ld(faqs))

QUIZ_JS = r"""
<script>
const $=id=>document.getElementById(id);
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const TRIBITS={"乾":[1,1,1],"兌":[1,1,0],"離":[1,0,1],"震":[1,0,0],"巽":[0,1,1],"坎":[0,1,0],"艮":[0,0,1],"坤":[0,0,0]};
const GUATRI={"乾":["乾","乾"],"坤":["坤","坤"],"屯":["坎","震"],"蒙":["艮","坎"],"需":["坎","乾"],"訟":["乾","坎"],"師":["坤","坎"],"比":["坎","坤"],"小畜":["巽","乾"],"履":["乾","兌"],"泰":["坤","乾"],"否":["乾","坤"],"同人":["乾","離"],"大有":["離","乾"],"謙":["坤","艮"],"豫":["震","坤"],"隨":["兌","震"],"蠱":["艮","巽"],"臨":["坤","兌"],"觀":["巽","坤"],"噬嗑":["離","震"],"賁":["艮","離"],"剝":["艮","坤"],"復":["坤","震"],"无妄":["乾","震"],"大畜":["艮","乾"],"頤":["艮","震"],"大過":["兌","巽"],"坎":["坎","坎"],"離":["離","離"],"咸":["兌","艮"],"恒":["震","巽"],"遯":["乾","艮"],"大壯":["震","乾"],"晉":["離","坤"],"明夷":["坤","離"],"家人":["巽","離"],"睽":["離","兌"],"蹇":["坎","艮"],"解":["震","坎"],"損":["艮","兌"],"益":["巽","震"],"夬":["兌","乾"],"姤":["乾","巽"],"萃":["兌","坤"],"升":["坤","巽"],"困":["兌","坎"],"井":["坎","巽"],"革":["兌","離"],"鼎":["離","巽"],"震":["震","震"],"艮":["艮","艮"],"漸":["巽","艮"],"歸妹":["震","兌"],"豐":["震","離"],"旅":["離","艮"],"巽":["巽","巽"],"兌":["兌","兌"],"渙":["巽","坎"],"節":["坎","兌"],"中孚":["巽","兌"],"小過":["震","艮"],"既濟":["坎","離"],"未濟":["離","坎"]};
const yang=n=>{const t=GUATRI[n];return [...TRIBITS[t[1]],...TRIBITS[t[0]]].reduce((s,b)=>s+b,0);};
const disp=s=>s.replace(/无/g,"無").replace(/恒/g,"恆");
let GUA=[],BH={},RESULT=null;
Promise.all([fetch("/data/gua.json").then(r=>r.json()),fetch("/data/baihua.json").then(r=>r.json())])
 .then(([g,b])=>{GUA=g;BH=b;$("goBtn").disabled=false;})
 .catch(()=>{$("msg").textContent="資料載入失敗，請重新整理再試。";});
function compute(y,m,d){
  const seed=y*10000+m*100+d, ag=2027-y;
  const ming=GUA[Math.floor(mulberry32(seed)()*64)];
  const r=mulberry32(seed*131+ag);
  const yearGua=GUA[Math.floor(r()*64)];
  const yearScore=Math.round(yang(yearGua.name)/6*100);
  const months=[];
  for(let mo=1;mo<=12;mo++){
    const rr=mulberry32(seed*1009+2027*12+mo);
    const g=GUA[Math.floor(rr()*64)];
    const raw=Math.round(yang(g.name)/6*100);
    months.push({month:mo,g,score:Math.round(raw*0.7+yearScore*0.3)});
  }
  return {ming,yearGua,months};
}
$("goBtn").onclick=()=>{
  const v=$("birthDate").value;
  if(!v){$("msg").textContent="請先選你的生日";return;}
  const [y,m,d]=v.split("-").map(Number);
  if(!(y>=1900&&y<=2026)){$("msg").textContent="生日不正確，請再檢查";return;}
  $("msg").textContent="";
  try{localStorage.setItem("yiwen_birth",v);}catch(e){}
  const C=compute(y,m,d);
  const sorted=[...C.months].sort((a,b)=>b.score-a.score);
  const top=sorted.slice(0,2), low=sorted[sorted.length-1];
  RESULT={C,top,low};
  const card=(x,tag,cls)=>`<div class="yao ${cls}"><div><span class="lab">${x.month} 月・${tag}</span> <span class="jingwen">${disp(x.g.guaci)}</span></div><p class="bh">第${x.g.n}卦・${disp(x.g.name)}｜節奏分數 ${x.score}。${(BH[x.g.name]||{}).baihua||""}</p></div>`;
  $("result").innerHTML=
    `<h2>你的 2027 關鍵 3 個月</h2>
     <p>命卦第${C.ming.n}卦・${disp(C.ming.name)}，2027 流年卦第${C.yearGua.n}卦・${disp(C.yearGua.name)}。十二個月裡，這三個月最值得你先記下來：</p>`
    + top.map(x=>card(x,"適合推進","")).join("")
    + card(low,"適合守成","")
    + `<p>其他九個月不是不重要，是節奏比較平。完整十二個月的逐月詳解、關鍵月份行動計劃，都在 2027 流年命書裡。</p>`;
  $("result").style.display="";
  $("shareBtn").style.display="";
  try{if(window.gtag)gtag("event","key_months_quiz");}catch(e){}
  $("result").scrollIntoView({behavior:"smooth",block:"start"});
};
$("shareBtn").onclick=()=>{
  if(!RESULT)return;
  const {C,top,low}=RESULT;
  const c=document.createElement("canvas");c.width=1080;c.height=1350;
  const x=c.getContext("2d");
  x.fillStyle="#f6f2e8";x.fillRect(0,0,1080,1350);
  x.strokeStyle="#1e3a2f";x.lineWidth=6;x.strokeRect(36,36,1008,1278);
  x.lineWidth=2;x.strokeRect(52,52,976,1246);
  x.textAlign="center";
  x.fillStyle="#b03a2e";x.fillRect(494,100,92,92);
  x.fillStyle="#fff";x.font="52px serif";x.fillText("易",540,168);
  x.fillStyle="#22201b";x.font="60px serif";x.fillText("我的 2027 關鍵 3 個月",540,290);
  x.fillStyle="#5c564a";x.font="32px serif";
  x.fillText(`命卦・${disp(C.ming.name)}　流年卦・${disp(C.yearGua.name)}`,540,355);
  let yy=480;
  const row=(m,tag)=>{x.fillStyle="#1e3a2f";x.font="bold 76px serif";x.fillText(`${m.month} 月`,540,yy);
    x.fillStyle="#b03a2e";x.font="34px serif";x.fillText(`${tag}・第${m.g.n}卦 ${disp(m.g.name)}`,540,yy+58);yy+=210;};
  top.forEach(m=>row(m,"適合推進"));row(low,"適合守成");
  x.fillStyle="#5c564a";x.font="30px serif";
  x.fillText("完整 12 個月節奏，看 2027 流年命書",540,yy+30);
  x.fillStyle="#8a8474";x.font="26px serif";
  x.fillText("易問 YIWEN64・yiwen.taicalc.com",540,1245);
  const a=document.createElement("a");a.download="易問_2027關鍵3個月.png";a.href=c.toDataURL("image/png");
  a.target="_blank";document.body.appendChild(a);a.click();a.remove();
  try{if(window.gtag)gtag("event","share_card_click");}catch(e){}
};
</script>
"""

def quiz_page():
    faqs = [
        ("關鍵 3 個月是怎麼算出來的？",
         "依你的生日起命卦與 2027 流年卦，再逐月起流月卦算節奏分數，挑分數最高的兩個月當推進月、最低的一個月當守成月。算法與流年命書同一套，結果可以對照。"),
        ("生日會被上傳嗎？",
         "不會。這個測驗全程在你的瀏覽器裡計算，生日只存在你的裝置上。生成完整命書時生日才會送到伺服器起卦，以雜湊保存、不存原文。"),
        ("分數低的月份是不是很倒楣？",
         "不是。分數講的是節奏：高分月適合主動推進，低分月適合守成、整理、蓄勢。沒有好壞，只有適不適合大動作。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 關鍵 3 個月：輸入生日，免費看你哪幾個月最該動</h1>
<p class="hint">不用註冊、不用付費。選你的生日，我們先算你的「命卦」（依生日起出、代表你性格底色的那一卦）和 2027 年的「流年卦」（你今年這一年的卦），再逐月算節奏，先給你最關鍵的三個月：兩個適合往前衝、一個適合守。</p>
<img class="hero-img" src="/img/gua/19.webp" alt="2027 值年卦臨卦水墨圖" loading="lazy">
</header>
<main>
<p><label for="birthDate">你的生日</label><br>
<input type="date" id="birthDate" min="1900-01-01" max="2026-12-31" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<button class="cta" id="goBtn" disabled style="border:none;cursor:pointer;width:100%;font-family:inherit;">看我的關鍵 3 個月 →</button>
<p class="hint" id="msg"></p>
<div id="result" style="display:none;"></div>
<button class="cta" id="shareBtn" style="display:none;border:none;cursor:pointer;width:100%;font-family:inherit;">下載分享圖卡</button>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
<div class="navrow"><a href="/2027/taisui">2027 犯太歲四生肖</a><a href="/2027/year-hexagram">2027 值年卦地澤臨 →</a></div>
</main>
{QUIZ_JS}
"""
    return page_shell(
        "2027 關鍵 3 個月測驗：輸入生日免費看｜易問 YIWEN64",
        "輸入生日免費看你 2027 年最關鍵的 3 個月：兩個適合推進、一個適合守成，附卦象與分享圖卡。完整 12 個月節奏在易問 2027 流年命書。",
        "/2027/key-months", body, faq_ld(faqs))

GIFT_JS = r"""
<script>
const $=id=>document.getElementById(id);
function wrap(x,text,maxW){const lines=[];let line="";for(const ch of text){if(x.measureText(line+ch).width>maxW){lines.push(line);line=ch;}else line+=ch;}if(line)lines.push(line);return lines;}
$("makeBtn").onclick=()=>{
  const to=$("toName").value.trim()||"朋友";
  const wish=$("wish").value.trim()||"願你 2027 年，節奏對、步子穩，該動的時候動，該守的時候守。";
  const code=$("code").value.trim();
  const c=document.createElement("canvas");c.width=1080;c.height=1350;
  const x=c.getContext("2d");
  x.fillStyle="#8e2f26";x.fillRect(0,0,1080,1350);
  x.strokeStyle="#e8c87a";x.lineWidth=4;x.strokeRect(40,40,1000,1270);
  x.lineWidth=1.5;x.strokeRect(58,58,964,1234);
  x.textAlign="center";
  x.fillStyle="#e8c87a";x.beginPath();x.arc(540,300,120,0,Math.PI*2);x.fill();
  x.fillStyle="#8e2f26";x.font="bold 110px serif";x.fillText("福",540,340);
  x.fillStyle="#f6ecd4";x.font="46px serif";x.fillText(`給 ${to}`,540,540);
  x.font="38px serif";
  wrap(x,wish,820).slice(0,4).forEach((ln,i)=>x.fillText(ln,540,640+i*62));
  x.fillStyle="#e8c87a";x.font="40px serif";
  x.fillText("2027 流年命書・易問 YIWEN64",540,980);
  x.fillStyle="#f6ecd4";x.font="30px serif";
  if(code){x.fillText(`兌換碼：${code}`,540,1050);x.fillText("到 yiwen.taicalc.com 輸入兌換碼開通",540,1105);}
  else{x.fillText("掃描或前往 yiwen.taicalc.com/liunian.html",540,1050);x.fillText("免費預覽你的 2027 節奏",540,1105);}
  const a=document.createElement("a");a.download="易問_2027命書紅包卡.png";a.href=c.toDataURL("image/png");
  a.target="_blank";document.body.appendChild(a);a.click();a.remove();
  try{if(window.gtag)gtag("event","gift_card_make");}catch(e){}
};
</script>
"""

def gift_page():
    faqs = [
        ("紅包卡要錢嗎？",
         "做卡免費。命書目前免費試用中，卡片先連到免費預覽；正式開賣後，把兌換碼填進卡片，收禮的人輸入兌換碼就能開通完整命書。"),
        ("兌換碼欄位要填什麼？",
         "如果你已經有命書兌換碼，填進去會印在卡片上。還沒有就留空，卡片會引導對方先看免費預覽。"),
        ("卡片怎麼傳給對方？",
         "下載圖片後，用 LINE 或任何訊息軟體傳過去就可以。手機長按圖片也能直接儲存到相簿再轉傳。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 命書紅包送禮卡：把一年的節奏，送給重要的人</h1>
<p class="hint">過年送禮不用想破頭。填對方的稱呼和一句祝福，我們幫你做一張紅包卡圖片，附上 2027 流年命書的入口。送的不是紅包，是一整年的節奏提醒。</p>
<img class="hero-img" src="/img/hero.webp" alt="易問水墨主視覺" loading="lazy">
</header>
<main>
<p><label for="toName">送給誰（稱呼）</label><br>
<input type="text" id="toName" maxlength="12" placeholder="例如：媽媽、阿哲、親愛的" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<p><label for="wish">祝福語（一句話）</label><br>
<input type="text" id="wish" maxlength="60" placeholder="願你 2027 年，節奏對、步子穩" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<p><label for="code">命書兌換碼（選填，開賣後填）</label><br>
<input type="text" id="code" maxlength="24" placeholder="留空則連到免費預覽" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<button class="cta" id="makeBtn" style="border:none;cursor:pointer;width:100%;font-family:inherit;">做我的紅包卡 →</button>
<p class="hint">圖片會直接下載，用 LINE 傳給對方即可。</p>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
<div class="navrow"><a href="/2027/key-months">先看我的關鍵 3 個月</a><a href="/">回首頁問事 →</a></div>
</main>
{GIFT_JS}
"""
    return page_shell(
        "2027 命書紅包送禮卡：免費做卡送人｜易問 YIWEN64",
        "農曆年送禮新選擇：免費做一張 2027 流年命書紅包卡，填稱呼與祝福下載傳給對方，附命書免費預覽入口。易問 YIWEN64。",
        "/2027/gift-card", body, faq_ld(faqs))

# ── 2027 丁未年線上點心燈（2026-12-15 榮德下令，Gemini Pro 規格協作）──
# 定位：歲首立心與易理備忘，非廟宇科儀；不宣稱效力、不賣符、正式安太歲導回廟宇。
# 值年太歲繆丙大將軍（2027 丁未年，已核實）；立春 2027-02-04、正月初一 02-06、元宵 02-20、謝太歲 2028-01-20。
LAMP_CSS = """
<style>
.lamp-hero{text-align:center;padding:28px 0 6px}
.lamp-hero h1{font-size:30px;line-height:1.45}
.lantern-wrap{position:relative;width:210px;height:250px;margin:6px auto 2px}
.lamp-glow{position:absolute;inset:18px 8px;border-radius:50%;background:radial-gradient(ellipse at center,rgba(255,196,96,.34),rgba(255,170,60,.10) 55%,transparent 72%);opacity:.45;transition:opacity .6s}
.lantern-wrap.lit .lamp-glow{opacity:1;animation:flicker 3.2s ease-in-out infinite}
@keyframes flicker{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
.lantern-svg{position:relative;width:100%;height:100%}
.lamp-days{color:#d9c9a3;letter-spacing:.2em;font-size:.95rem;min-height:1.6em}
.lamp-grid{display:block}
.field{margin:20px 0}
.field label{display:block;font-size:.95rem;color:#d9c9a3;letter-spacing:.12em;margin-bottom:8px}
.field input[type=text],.field input[type=number],.field input[type=date]{width:100%;min-height:52px;padding:10px 14px;border:1px solid rgba(217,201,163,.35);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chips button{flex:1 1 30%;min-height:48px;padding:10px 8px;border:1px solid rgba(217,201,163,.4);border-radius:999px;background:transparent;color:#f3ecdc;font-family:inherit;font-size:.98rem;cursor:pointer}
.chips button[aria-pressed=true]{background:#c0392b;border-color:#c0392b;color:#fff}
.zodiac-line{font-size:1.02rem;color:#f3ecdc;min-height:1.7em}
.zodiac-line b{color:#e8c87a}
.tie{margin:26px auto;max-width:520px;background:#f3ecdc;color:#2a2418;padding:30px 26px 24px;position:relative;box-shadow:0 18px 50px rgba(0,0,0,.45)}
.tie::before{content:"";position:absolute;inset:10px;border:1px solid rgba(176,58,46,.45);pointer-events:none}
.tie .tie-title{text-align:center;letter-spacing:.5em;color:#8e2f26;font-size:1rem;margin-bottom:14px}
.tie .tie-body{font-size:1.06rem;line-height:2.05;min-height:8.2em}
.tie .tie-date{text-align:right;color:#6b5d43;font-size:.9rem;margin-top:10px}
.tie-seal{position:absolute;right:22px;bottom:44px;width:54px;height:54px;background:#b03a2e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.05rem;letter-spacing:.1em;writing-mode:vertical-rl;opacity:0;transform:scale(1.6) rotate(-6deg)}
.tie-seal.stamped{opacity:.92;transform:scale(1) rotate(-3deg);transition:all .28s ease-in}
.press-zone{text-align:center;margin:30px 0 8px}
.press-btn{position:relative;width:168px;height:168px;border-radius:50%;border:1px solid rgba(217,201,163,.5);background:radial-gradient(circle at center,rgba(255,196,96,.16),rgba(20,41,31,.2) 70%);color:#f3ecdc;font-family:inherit;font-size:1.12rem;letter-spacing:.3em;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.press-btn svg{position:absolute;inset:-2px;width:172px;height:172px;transform:rotate(-90deg)}
.press-btn .ring-bg{fill:none;stroke:rgba(217,201,163,.22);stroke-width:3}
.press-btn .ring-fg{fill:none;stroke:#c0392b;stroke-width:3;stroke-linecap:round;stroke-dasharray:502.65;stroke-dashoffset:502.65}
.press-phase{min-height:1.8em;color:#d9c9a3;letter-spacing:.35em;margin-top:12px}
.lamp-cta{display:block;max-width:480px;margin:14px auto;text-align:center;background:#c0392b;color:#fff;text-decoration:none;padding:14px 22px;border-radius:8px;min-height:52px;font-size:1.02rem;border:none;cursor:pointer;font-family:inherit;width:100%}
.lamp-ghost{display:block;max-width:480px;margin:10px auto;text-align:center;background:transparent;color:#d9c9a3;border:1px solid rgba(217,201,163,.45);padding:13px 22px;border-radius:8px;min-height:52px;font-size:1rem;cursor:pointer;font-family:inherit;width:100%}
.gua-read{text-align:left;margin:8px 0}
#resultZone{scroll-margin-top:76px}
.gua-read .dx{font-size:1.22rem;line-height:1.9;color:#f3ecdc}
.gua-read .gc{color:#b9bfae}
.xinnian{border-top:1px solid rgba(217,201,163,.28);padding-top:6px}
.xinnian p{color:#b9bfae}
@media (min-width:1024px){
 .wrap{max-width:1100px}
 .lamp-hero h1{font-size:40px}
 .lamp-grid{display:grid;grid-template-columns:1fr 420px;gap:56px;align-items:start}
 .tie-col{position:sticky;top:76px}
 .tie{max-width:400px}
 .tie .tie-body{writing-mode:vertical-rl;text-orientation:upright;height:340px;margin:0 auto;line-height:2.3}
 .tie .tie-date{text-align:left}
}
@media (prefers-reduced-motion:reduce){.lantern-wrap.lit .lamp-glow{animation:none}.tie-seal.stamped{transition:none}}
</style>
"""

LAMP_JS = r"""
<script>
const LAMP_GUA=__LAMP_GUA__, GUA_NAMES=__GUA_NAMES__, GUA_YANG=__GUA_YANG__;
const $=id=>document.getElementById(id);
const STEMS="甲乙丙丁戊己庚辛壬癸", BRANCH="子丑寅卯辰巳午未申酉戌亥", ZOD="鼠牛虎兔龍蛇馬羊猴雞狗豬";
const FAN={"羊":{t:"值太歲（本命年）",g:"坤",note:"本命年最忌急著證明自己。今年把基本盤顧好，大動作留給節奏對的月份，守得住就是贏。"},
"牛":{t:"沖太歲，兼刑",g:"需",note:"沖是正面對撞，變動難免。等待不是停滯——先把準備做齊、看清局勢再出手，比硬碰硬划算。"},
"鼠":{t:"害太歲",g:"比",note:"害講暗地裡的耗損，多半來自人際。今年親近值得信任的人，合約與金錢往來白紙黑字，耗損自然少。"},
"狗":{t:"刑太歲，兼破",g:"謙",note:"刑與破帶著自己跟自己過不去的味道。今年少爭一口氣、多留一分餘地，放低姿態把事情做完。"}};
const state={name:"",year:null,zod:"",fan:null,gua:"臨",care:"家人健康",promise:"",birth:"",litAt:null,keyMonth:null};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function lunarToday(){try{return new Intl.DateTimeFormat("zh-Hant-u-ca-chinese",{year:"numeric",month:"long",day:"numeric"}).format(new Date());}catch(e){return new Date().toLocaleDateString("zh-TW");}}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function disp(s){return s.replace(/无/g,"無").replace(/恒/g,"恆");}
function keyMonthOf(birth){
  const [y,m,d]=birth.split("-").map(Number), seed=y*10000+m*100+d, ag=2027-y;
  const r=mulberry32(seed*131+ag); const yg=Math.floor(r()*64);
  const ys=Math.round(GUA_YANG[yg]/6*100); let low=null;
  for(let mo=1;mo<=12;mo++){const rr=mulberry32(seed*1009+2027*12+mo);const gi=Math.floor(rr()*64);
    const sc=Math.round(Math.round(GUA_YANG[gi]/6*100)*0.7+ys*0.3);
    if(!low||sc<low.score)low={month:mo,score:sc,gua:disp(GUA_NAMES[gi])};}
  return low;
}
function renderTie(){
  const who=state.name||"○○", yr=state.year?STEMS[(state.year-4)%10]+BRANCH[(state.year-4)%12]+"年生、屬"+state.zod:"生年未題";
  const pr=state.promise||"（寫一句今年的承諾）";
  $("tieBody").textContent="丁未年歲首，弟子"+who+"，"+yr+"。心念"+state.care+"，願"+pr+"。燈下立心，歲末回望，不負此念。";
  $("tieDate").textContent=lunarToday()+"・題";
}
function onYear(){
  const y=parseInt($("birthYear").value,10);
  if(y>=1920&&y<=2027){state.year=y;state.zod=ZOD[(y-4)%12];state.fan=FAN[state.zod]||null;state.gua=state.fan?state.fan.g:"臨";
    $("zodiacLine").innerHTML="你屬<b>"+state.zod+"</b>（"+STEMS[(y-4)%10]+BRANCH[(y-4)%12]+"年）。"+
      (state.fan?"2027 丁未年，你<b>"+state.fan.t+"</b>，今年陪你看節奏的是<b>"+state.gua+"卦</b>。":"2027 丁未年你不在犯太歲四生肖之列，陪你看這一年的是值年卦<b>臨卦</b>。")+
      "<br><span class='hint'>小提醒：出生在立春（2/4）或農曆新年（2/6）前後的人，生肖算法可能差一年，拿不準就以家裡習慣的為準。</span>";
  }else{state.year=null;state.zod="";state.fan=null;state.gua="臨";$("zodiacLine").textContent="填出生年，我們即時幫你算生肖與犯太歲。";}
  renderTie();
}
function chipGroup(id,key,customId){
  $(id).addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;
    [...$(id).children].forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));
    if(customId&&b.dataset.v==="__custom"){$("promiseCustom").style.display="";state[key]=$("promiseCustom").value.trim();}
    else{if(customId)$("promiseCustom").style.display="none";state[key]=b.dataset.v;}
    renderTie();});
}
chipGroup("careChips","care"); chipGroup("promiseChips","promise",true);
$("promiseCustom").addEventListener("input",e=>{state.promise=e.target.value.trim();renderTie();});
$("nameInput").addEventListener("input",e=>{state.name=e.target.value.trim();renderTie();});
$("birthYear").addEventListener("input",onYear);
$("birthDate").addEventListener("change",e=>{state.birth=e.target.value;
  if(state.birth&&!$("birthYear").value){$("birthYear").value=state.birth.slice(0,4);onYear();}});
function ga(ev){try{if(window.gtag)gtag("event",ev);}catch(e){}}
let pressing=false,pressStart=0,raf=0;
const CIRC=502.65;
function setRing(p){$("ringFg").style.strokeDashoffset=String(CIRC*(1-p));}
function phase(p){$("pressPhase").textContent=p<0.4?"靜 心":p<0.8?"收 念":"落 印";}
function pressTick(){if(!pressing)return;const p=Math.min(1,(performance.now()-pressStart)/1800);
  setRing(p);phase(p);$("lanternWrap").querySelector(".lamp-glow").style.opacity=String(0.45+0.55*p);
  if(p>=1){pressing=false;lightLamp();return;} raf=requestAnimationFrame(pressTick);}
function pressDown(ev){if(state.litAt)return;ev.preventDefault();
  if(reduced){setRing(1);phase(1);lightLamp();return;}
  pressing=true;pressStart=performance.now();raf=requestAnimationFrame(pressTick);}
function pressUp(){if(!pressing)return;pressing=false;cancelAnimationFrame(raf);setRing(0);
  $("pressPhase").textContent="再按住一次，慢慢來";$("lanternWrap").querySelector(".lamp-glow").style.opacity="";}
const pb=$("pressBtn");
pb.addEventListener("pointerdown",pressDown);
pb.addEventListener("pointerup",pressUp);pb.addEventListener("pointerleave",pressUp);pb.addEventListener("pointercancel",pressUp);
pb.addEventListener("contextmenu",e=>e.preventDefault());
if(reduced)$("pressHint").textContent="點一下圓鈕，燈就亮了。";
function lightLamp(){
  state.litAt=new Date().toISOString();
  state.keyMonth=state.birth?keyMonthOf(state.birth):null;
  try{localStorage.setItem("yiwen64_lamp_2027_v1",JSON.stringify(state));
      if(state.birth)localStorage.setItem("yiwen_birth",state.birth);}catch(e){}
  ga("lamp_lit"); showLit(true);
}
function showLit(justLit){
  $("lanternWrap").classList.add("lit");
  $("tieSeal").classList.add("stamped");
  const days=Math.max(1,Math.floor((Date.now()-new Date(state.litAt).getTime())/86400000)+1);
  $("lampDays").textContent="心燈已亮・第 "+days+" 天";
  $("pressZone").style.display="none";
  const g=LAMP_GUA[state.gua];
  $("guaRead").innerHTML="<p class='hint'>"+(state.zod?"屬"+state.zod+(state.fan?"・"+state.fan.t:"")+"，":"")+"今年陪你的是第"+g.n+"卦・"+state.gua+"卦。卦辭與大象傳是《周易》原文：</p>"+
    "<p class='dx'>「"+g.daxiang+"」</p><p class='gc'>卦辭："+g.guaci+"</p>"+
    "<p>"+(state.fan?state.fan.note:"臨卦講親臨現場、逐項核對：事情到場看、好好談，上半年推進、下半年守成。")+"</p>"+
    (state.keyMonth?"<p>依你的生日算，你 2027 年最需要放慢的是 <b>"+state.keyMonth.month+" 月</b>（"+state.keyMonth.gua+"卦，節奏分數 "+state.keyMonth.score+"）。那個月大決定先緩、留餘裕。其他十一個月的節奏，在命書免費預覽裡。</p>"
      :"<p>2027 值年卦臨卦的卦辭留了一句煞車：「至于八月有凶」。農曆八月前後記得放慢腳步、預留退路。想知道你個人最需要放慢的是哪個月，填生日就能算。</p>")+
    "<p>想正式安太歲，請到你信任的廟宇登記——記得帶：姓名、農曆生辰、住址。2027 年立春 2 月 4 日、正月初一 2 月 6 日、元宵 2 月 20 日前後是登記旺季；年底 2028 年 1 月 20 日（農曆十二月廿四）是謝太歲的日子，記得回去道謝。</p>";
  $("resultZone").style.display="";
  if(justLit)$("resultZone").scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"});
}
$("icsBtn").onclick=()=>{
  const km=state.keyMonth;const pad=n=>String(n).padStart(2,"0");
  const ev=(uid,dt,sum,desc)=>["BEGIN:VEVENT","UID:"+uid+"@yiwen.taicalc.com","DTSTAMP:20261215T000000Z",
    "DTSTART:"+dt,"DTEND:"+dt.slice(0,8)+"T100000","SUMMARY:"+sum,"DESCRIPTION:"+desc,"END:VEVENT"].join("\r\n");
  const parts=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//YIWEN64//lamp//ZH"];
  if(km)parts.push(ev("lamp-keymonth","2027"+pad(km.month)+"01T090000","易問提醒：這個月放慢腳步",
    "你點心燈時算出的守成月（"+km.gua+"卦）。大決定先緩、留餘裕。回望你的心念：https://yiwen.taicalc.com/2027/lamp"));
  else parts.push(ev("lamp-august","20270901T090000","易問提醒：農曆八月前後放慢腳步",
    "臨卦「至于八月有凶」：順境裡預留退路。回望你的心念：https://yiwen.taicalc.com/2027/lamp"));
  parts.push(ev("lamp-thanks","20280120T090000","謝太歲：回望今年的心念",
    "農曆十二月廿四謝太歲。若有到廟宇登記，記得回去道謝；也回易問看看你的心燈亮了幾天：https://yiwen.taicalc.com/2027/lamp"));
  parts.push("END:VCALENDAR");
  const blob=new Blob([parts.join("\r\n")],{type:"text/calendar"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="易問_2027心燈提醒.ics";
  document.body.appendChild(a);a.click();a.remove();
};
function wrapText(x,text,maxW){const lines=[];let line="";for(const ch of text){
  if(x.measureText(line+ch).width>maxW){lines.push(line);line=ch;}else line+=ch;}if(line)lines.push(line);return lines;}
$("shareBtn").onclick=()=>{
  const g=LAMP_GUA[state.gua];
  const c=document.createElement("canvas");c.width=1080;c.height=1920;const x=c.getContext("2d");
  x.fillStyle="#14291f";x.fillRect(0,0,1080,1920);
  const grd=x.createRadialGradient(540,560,40,540,560,460);
  grd.addColorStop(0,"rgba(255,196,96,.85)");grd.addColorStop(.45,"rgba(255,170,60,.28)");grd.addColorStop(1,"rgba(255,170,60,0)");
  x.fillStyle=grd;x.fillRect(0,60,1080,1000);
  x.strokeStyle="#d9c9a3";x.lineWidth=5;
  x.beginPath();x.moveTo(540,180);x.lineTo(540,300);x.stroke();
  x.beginPath();x.moveTo(330,430);x.lineTo(540,300);x.lineTo(750,430);x.stroke();
  x.strokeRect(370,430,340,380);
  x.beginPath();x.moveTo(370,430);x.lineTo(470,810);x.moveTo(710,430);x.lineTo(610,810);x.stroke();
  x.fillStyle="#ffd98a";x.beginPath();x.arc(540,620,54,0,Math.PI*2);x.fill();
  x.beginPath();x.moveTo(470,810);x.lineTo(610,810);x.lineTo(540,960);x.closePath();
  x.strokeStyle="#c0392b";x.stroke();
  x.textAlign="center";x.fillStyle="#f3ecdc";x.font="64px serif";
  x.fillText("丁未年・心燈",540,1120);
  x.fillStyle="#d9c9a3";x.font="38px serif";
  x.fillText((state.name?state.name+"・":"")+(state.zod?"屬"+state.zod+"・":"")+state.gua+"卦",540,1200);
  x.fillStyle="#f3ecdc";x.font="44px serif";
  wrapText(x,"「"+g.daxiang+"」",880).forEach((ln,i)=>x.fillText(ln,540,1310+i*68));
  x.fillStyle="#b9bfae";x.font="36px serif";
  if(state.promise)wrapText(x,"願"+state.promise,880).slice(0,2).forEach((ln,i)=>x.fillText(ln,540,1560+i*58));
  x.fillStyle="#8a9a8c";x.font="30px serif";
  x.fillText("易問 YIWEN64・yiwen.taicalc.com/2027/lamp",540,1810);
  const a=document.createElement("a");a.download="易問_2027心燈.png";a.href=c.toDataURL("image/png");
  a.target="_blank";document.body.appendChild(a);a.click();a.remove();
  ga("lamp_share");
};
$("liunianBtn").addEventListener("click",()=>ga("lamp_to_liunian"));
$("clearBtn").onclick=()=>{try{localStorage.removeItem("yiwen64_lamp_2027_v1");}catch(e){}location.reload();};
(function restore(){
  let saved=null;try{saved=JSON.parse(localStorage.getItem("yiwen64_lamp_2027_v1")||"null");}catch(e){}
  renderTie();
  if(saved&&saved.litAt){Object.assign(state,saved);
    $("nameInput").value=state.name||"";if(state.year)$("birthYear").value=state.year;
    if(state.birth)$("birthDate").value=state.birth;
    onYear();renderTie();showLit(false);}
})();
</script>
"""

def lamp_page():
    import json as _json
    gua = _json.load(open("data/gua.json"))
    tx = _json.load(open("data/tuanxiang.json"))
    by = {g["name"]: g for g in gua}
    lamp_gua = {name: {"n": by[name]["n"], "guaci": by[name]["guaci"], "daxiang": tx[name]["daxiang"]}
                for name in ["坤", "需", "比", "謙", "臨"]}
    bits = {"乾": [1,1,1], "兌": [1,1,0], "離": [1,0,1], "震": [1,0,0],
            "巽": [0,1,1], "坎": [0,1,0], "艮": [0,0,1], "坤": [0,0,0]}
    names = [g["name"] for g in gua]
    yang = [sum(bits[g["lower_trigram"]] + bits[g["upper_trigram"]]) for g in gua]
    js = (LAMP_JS.replace("__LAMP_GUA__", _json.dumps(lamp_gua, ensure_ascii=False))
                 .replace("__GUA_NAMES__", _json.dumps(names, ensure_ascii=False))
                 .replace("__GUA_YANG__", _json.dumps(yang)))
    lantern_svg = """<svg class="lantern-svg" viewBox="0 0 210 250" role="img" aria-label="宮燈">
<line x1="105" y1="4" x2="105" y2="42" stroke="#d9c9a3" stroke-width="2"/>
<path d="M38 78 L105 42 L172 78" fill="none" stroke="#d9c9a3" stroke-width="3"/>
<path d="M52 78 L158 78 L142 168 L68 168 Z" fill="rgba(255,196,96,.14)" stroke="#d9c9a3" stroke-width="2.5"/>
<line x1="86" y1="78" x2="92" y2="168" stroke="rgba(217,201,163,.55)" stroke-width="1.5"/>
<line x1="124" y1="78" x2="118" y2="168" stroke="rgba(217,201,163,.55)" stroke-width="1.5"/>
<circle cx="105" cy="122" r="17" fill="#ffd98a"/>
<path d="M68 168 L142 168 L105 208 Z" fill="none" stroke="#c0392b" stroke-width="2.5"/>
<line x1="105" y1="208" x2="105" y2="238" stroke="#c0392b" stroke-width="2.5"/>
</svg>"""
    faqs = [
        ("線上點心燈是安太歲嗎？有效嗎？",
         "不是廟宇儀式，我們也不宣稱任何效力。點心燈是歲首給自己的一個定心時刻：寫下心念、看一眼今年的節奏、把提醒放進行事曆。想正式安太歲，請到你信任的廟宇登記，帶姓名、農曆生辰與住址。"),
        ("2027 年值年太歲是哪一位？",
         "2027 是丁未年，值年太歲為繆丙大將軍。屬羊值太歲、屬牛沖太歲兼刑、屬鼠害太歲、屬狗刑太歲兼破。"),
        ("我的名字和生日會被上傳嗎？",
         "不會。題名帖的內容只存在你自己的瀏覽器裡，不上傳、不進網址、也不進統計。完成頁有清除按鈕，隨時可以刪掉。"),
        ("關鍵月份是怎麼算的？",
         "依你的生日起命卦與 2027 流年卦，再逐月起流月卦算節奏分數，挑分數最低的一個月提醒你放慢。算法與易問流年命書、關鍵 3 個月測驗同一套，可以互相對照。"),
    ]
    body = f"""
{LAMP_CSS}
<header class="top lamp-hero">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<div class="lantern-wrap" id="lanternWrap"><div class="lamp-glow"></div>{lantern_svg}</div>
<h1>丁未年，替自己留一盞安靜的燈</h1>
<p class="lamp-days" id="lampDays"></p>
<p class="hint" style="max-width:640px;margin:8px auto;">2027 丁未年，值年太歲繆丙大將軍。屬羊、牛、鼠、狗的朋友今年犯太歲——先說清楚：這裡不是廟宇儀式，我們不賣符、也不宣稱能替你做什麼。這盞燈是給你自己的：歲首寫一句心念，看一眼今年的節奏，把提醒放進行事曆。想正式安太歲，我們陪你把該帶的東西準備好，去你信任的廟宇登記。</p>
</header>
<nav class="secnav" aria-label="本頁分段導覽">
<a href="#sec-write">題名立心</a>
<a href="#sec-light">啟燈</a>
<a href="#sec-read">落燈讀卦</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main>
<div class="lamp-grid">
<div>
<h2 id="sec-write">題名立心</h2>
<p>廟裡點燈要先題名——把名字寫上燈牌。我們仿這個規矩：你寫下的字，會即時題到右邊（手機在下方）那張題名帖上。「疏文」就是廟裡寫給神明的文書，我們借它的莊重，寫給自己看。</p>
<div class="field"><label for="nameInput">你的稱呼（選填）</label>
<input type="text" id="nameInput" maxlength="12" placeholder="例如：阿哲、媽媽、自己的名字"></div>
<div class="field"><label for="birthYear">出生年（算生肖與犯太歲）</label>
<input type="number" id="birthYear" min="1920" max="2027" inputmode="numeric" placeholder="例如：1991"></div>
<p class="zodiac-line" id="zodiacLine">填出生年，我們即時幫你算生肖與犯太歲。</p>
<div class="field"><label for="birthDate">生日（選填，算你 2027 最需要放慢的月份）</label>
<input type="date" id="birthDate" min="1920-01-01" max="2026-12-31"></div>
<div class="field"><label>今年，你最在意什麼？</label>
<div class="chips" id="careChips">
<button type="button" data-v="家人健康" aria-pressed="true">家人健康</button>
<button type="button" data-v="工作順利" aria-pressed="false">工作順利</button>
<button type="button" data-v="錢財安穩" aria-pressed="false">錢財安穩</button>
<button type="button" data-v="感情和睦" aria-pressed="false">感情和睦</button>
<button type="button" data-v="自己平安" aria-pressed="false">自己平安</button>
</div></div>
<div class="field"><label>給自己一句承諾</label>
<div class="chips" id="promiseChips">
<button type="button" data-v="大決定先睡一晚再說" aria-pressed="false">大決定先睡一晚</button>
<button type="button" data-v="錢留餘裕，不押滿" aria-pressed="false">錢留餘裕</button>
<button type="button" data-v="話說慢一點，留三分" aria-pressed="false">話說慢一點</button>
<button type="button" data-v="每月留一天給家人" aria-pressed="false">每月陪家人</button>
<button type="button" data-v="__custom" aria-pressed="false">自己寫</button>
</div>
<input type="text" id="promiseCustom" maxlength="30" placeholder="寫一句你今年想守住的話" style="display:none;margin-top:10px;">
</div>
<p class="hint">以上只存在你的瀏覽器裡，不上傳。寫完，往下啟燈。</p>
</div>
<div class="tie-col">
<div class="tie" aria-label="題名帖預覽">
<div class="tie-title">題 名 帖</div>
<div class="tie-body" id="tieBody"></div>
<div class="tie-seal" id="tieSeal">立心</div>
<div class="tie-date" id="tieDate"></div>
</div>
</div>
</div>
<div class="press-zone" id="pressZone">
<h2 id="sec-light" style="text-align:center;">啟燈</h2>
<p class="hint" id="pressHint">按住圓鈕，慢慢數到三。燈亮之前，先把心放下來。</p>
<button class="press-btn" id="pressBtn" aria-label="按住啟燈">
<svg viewBox="0 0 172 172"><circle class="ring-bg" cx="86" cy="86" r="80"/><circle class="ring-fg" id="ringFg" cx="86" cy="86" r="80"/></svg>
啟 燈</button>
<p class="press-phase" id="pressPhase"></p>
</div>
<div id="resultZone" style="display:none;">
<h2 id="sec-read">落燈讀卦</h2>
<div class="gua-read" id="guaRead"></div>
<button class="lamp-ghost" id="icsBtn">把提醒放進行事曆（.ics）</button>
<button class="lamp-ghost" id="shareBtn">下載心燈圖卡</button>
<a class="lamp-cta" id="liunianBtn" href="/liunian.html">看我的 2027 流年命書免費預覽 →</a>
<p class="hint" style="text-align:center;">這一頁只給你一個月份，其餘十一個月的節奏在命書預覽裡，生日不用重填。</p>
<button class="lamp-ghost" id="clearBtn">清除這台裝置上的心燈紀錄</button>
</div>
<h2>心念錄</h2>
<div class="xinnian">
<p class="hint">以下是我們整理的心念範例，不是即時數字，也不是別人的紀錄——給你寫承諾時參考。</p>
<p>「屬牛，今年換工作。大決定先睡一晚再說。」</p>
<p>「屬羊，本命年。錢留餘裕，不押滿。」</p>
<p>「屬狗，少爭一口氣。每月留一天給家人。」</p>
</div>
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
<p class="hint">再說一次，免得誤會：點心燈是歲首立心的個人儀式感練習，不是廟宇科儀，本站不宣稱任何效力、不賣符、不保證任何結果。正式安太歲請至你信任的廟宇登記（帶姓名、農曆生辰、住址）。太歲與卦象是傳統民俗與術數的說法，解讀僅供思考角度之用，非專業建議；金錢、法律、醫療決定請諮詢專業人士。</p>
<div class="navrow"><a href="/2027/taisui">← 2027 犯太歲四生肖</a><a href="/2027/key-months">關鍵 3 個月測驗 →</a></div>
</main>
{js}
"""
    return page_shell(
        "2027 線上點心燈：丁未年犯太歲，替自己留一盞燈｜易問 YIWEN64",
        "2027 丁未年線上點心燈：屬羊值太歲、牛沖、鼠害、狗刑，先題名立心、長按啟燈，再讀你的對照卦象與最需要放慢的月份。非廟宇儀式、不賣符，正式安太歲導回廟宇，附流年命書免費預覽。",
        "/2027/lamp", body, faq_ld(faqs))

def main():
    os.makedirs("2027", exist_ok=True)
    open("2027/taisui.html", "w").write(taisui_page())
    open("2027/year-hexagram.html", "w").write(year_hexagram_page())
    open("2027/key-months.html", "w").write(quiz_page())
    open("2027/gift-card.html", "w").write(gift_page())
    open("2027/lamp.html", "w").write(lamp_page())
    sm = open("sitemap.xml").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    for u in ["https://yiwen.taicalc.com/2027/taisui",
              "https://yiwen.taicalc.com/2027/year-hexagram",
              "https://yiwen.taicalc.com/2027/key-months",
              "https://yiwen.taicalc.com/2027/gift-card",
              "https://yiwen.taicalc.com/2027/lamp"]:
        if u not in locs:
            sm = sm.replace("</urlset>", f"<url><loc>{u}</loc></url>\n</urlset>")
    open("sitemap.xml", "w").write(sm)
    print(f"generated 2 pages, sitemap now {len(re.findall(r'<loc>', sm))} urls")
    return 0

if __name__ == "__main__":
    sys.exit(main())
