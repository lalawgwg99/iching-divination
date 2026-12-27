#!/usr/bin/env python3
"""產生 2027 兩頁 SEO：犯太歲四生肖（易經角度）＋值年卦地澤臨。
事實查證（2026-12-14）：2027 丁未年，太歲在未；羊值、牛沖兼刑（丑未沖、丑戌未三刑）、
鼠害（子未害）、狗刑兼破（未戌刑、未戌破），地支關係依《三命通會》。
值年卦地澤臨依邵雍《皇極經世》後世推卦系統（鼎世／姤運／臨值年），頁面明示為推卦說法、非定論。
卦辭逐字引自 data/gua.json。紅線：不鐵口直斷、不承諾化解、不賣安太歲。"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_gua_pages import page_shell, e, PINYIN, ilinks_html
from gen_ask_pages import gua_ref

CTA = ('<a class="cta" href="/liunian">看我的 2027 流年命書免費預覽 →</a>'
       '<p class="hint">預覽免費：先看你的命卦、2027 流年卦與逐月節奏，再決定要不要看完整命書。'
       '也可以先看<a href="/sample">公開樣張</a>。</p>')
DISCLAIMER = ('<p class="hint">提醒：太歲與值年卦是傳統民俗與術數的說法，本站解讀僅供思考角度之用，'
              '非專業建議，也不保證任何結果。涉及金錢、法律、醫療的決定，請另行諮詢專業人士。</p>')

SUBPAGES = [("/2027/taisui", "犯太歲四生肖"), ("/2027/year-hexagram", "值年卦地澤臨"),
            ("/2027/key-months", "關鍵 3 個月"), ("/2027/tianshe", "天赦日"),
            ("/2027/lamp", "線上點心燈"), ("/2027/gift-card", "命書紅包卡")]

def subnav(current):
    links = "".join(f'<a href="{u}">{t}</a>' for u, t in SUBPAGES if u != current)
    return (f'<nav class="subnav2027" aria-label="2027 其他子頁">'
            f'<a href="/2027">2027 總覽</a>{links}</nav>')

DATE3_HTML = """<div class="date3">
<div class="d-y"><label for="birthY">出生年</label><input type="number" id="birthY" min="1900" max="2026" inputmode="numeric" placeholder="西元年"></div>
<div class="d-m"><label for="birthM">月</label><input type="number" id="birthM" min="1" max="12" inputmode="numeric" placeholder="月"></div>
<div class="d-d"><label for="birthD">日</label><input type="number" id="birthD" min="1" max="31" inputmode="numeric" placeholder="日"></div>
</div>
<input type="hidden" id="birthDate">"""

DATE3_JS = r"""
<script>
(function(){
  var Y=document.getElementById("birthY"),M=document.getElementById("birthM"),
      D=document.getElementById("birthD"),H=document.getElementById("birthDate");
  if(!Y||!M||!D||!H)return;
  function pad(n){return String(n).padStart(2,"0");}
  function sync(){
    var y=+Y.value,m=+M.value,d=+D.value;
    if(y>=1900&&y<=2026&&m>=1&&m<=12&&d>=1&&d<=31){
      var dt=new Date(y,m-1,d);
      H.value=(dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d)
        ? y+"-"+pad(m)+"-"+pad(d) : "";
    }else H.value="";
    H.dispatchEvent(new Event("change"));
  }
  [Y,M,D].forEach(function(el){el.addEventListener("input",sync);});
  try{var saved=localStorage.getItem("yiwen_birth");
    if(saved&&/^\d{4}-\d{2}-\d{2}$/.test(saved)){
      Y.value=saved.slice(0,4);M.value=+saved.slice(5,7);D.value=+saved.slice(8,10);sync();
    }}catch(e){}
})();
</script>
"""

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
<h1>2027 犯太歲四生肖</h1>
<p class="hint">羊、牛、鼠、狗——易經怎麼看</p>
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
<nav class="relhub" aria-label="相關入口">{ilinks_html("taisui")}</nav>
{subnav("/2027/taisui")}
</main>
"""
    return page_shell(
        "2027 犯太歲生肖：羊牛鼠狗安太歲前先看，易經怎麼看｜易問 YIWEN64",
        "2027 丁未年犯太歲生肖：屬羊值太歲（本命年）、屬牛沖太歲、屬鼠害太歲、屬狗刑太歲。安太歲之外，易問用易經坤、需、比、謙四卦陪你看逐月節奏，附流年命書免費預覽與線上點心燈。",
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
<h1>2027 值年卦：地澤臨</h1>
<p class="hint">元亨利貞，至于八月有凶</p>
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
<img class="hero-img" style="width:min(100%,760px);margin:16px auto 8px;height:auto;max-height:400px;object-fit:contain;background:#f4efe6;border:1px solid rgba(201,162,39,.4);border-radius:6px" src="/img/gua/19-640.webp" srcset="/img/gua/19-640.webp 640w, /img/gua/19.webp 1200w" sizes="100vw" alt="臨卦水墨圖" loading="lazy">
{gua_ref("臨")}
<p>卦辭前半「元亨。利貞」，意思是大勢可成、走正道有利。緊接著「至于八月有凶」，是整卦最重要的一句煞車：好到一個程度，要防轉折。傳統解讀認為，到了農曆八月前後，順境裡鬆懈埋下的問題會開始浮出來。放到一年節奏上很簡單：上半年往前推進，下半年守成收口——機會在前面，風險在後面。</p>
<h2 id="sec-you">值年卦是氣候，你的流年卦是走法</h2>
<p>值年卦所有人同一支，看的是大氣候；但同一年裡，每個人的節奏完全不同。易問的 2027 流年命書依你的生日起命卦與流年卦，逐月給分數與宜忌——哪幾個月適合推進、哪幾個月該守，先用免費預覽看曲線，再決定要不要看完整命書。犯太歲的羊、牛、鼠、狗，也建議一起看<a href="/2027/taisui">犯太歲四生肖</a>那頁的對照卦象。</p>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
{subnav("/2027/year-hexagram")}
</main>
"""
    return page_shell(
        "2027 值年卦地澤臨：元亨利貞，八月有凶｜易問 YIWEN64",
        "2027 丁未年值年卦地澤臨，依《皇極經世》推卦：二陽漸長、親臨核對，卦辭元亨利貞、至于八月有凶。易問把卦講清楚，附你的 2027 流年命書免費預覽。",
        "/2027/year-hexagram", body, faq_ld(faqs))

QUIZ_JS = r"""
<script>
const $=id=>document.getElementById(id);
// 分享圖卡（2026-12-16）：連結寫進 text、不放 url 欄位，files+url 同送 LINE 會丟圖。
function shareToast(msg){const d=document.createElement("div");d.textContent=msg;
  d.style.cssText="position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#14291f;color:#f3ecdc;border:1px solid #d9c9a3;padding:12px 18px;border-radius:6px;font-size:.95rem;z-index:9999;max-width:88vw;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45)";
  document.body.appendChild(d);setTimeout(()=>d.remove(),3600);}
async function shareCardFile(canvas,filename,text){
  const dataURL=canvas.toDataURL("image/png");
  const fallback=()=>{
    const a=document.createElement("a");a.download=filename;a.href=dataURL;
    document.body.appendChild(a);a.click();a.remove();
    const done=()=>shareToast("圖卡已下載、文案已複製，貼到 LINE 即可");
    if(text&&navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(()=>{shareToast("圖卡已下載，貼到 LINE 即可");});
    }else shareToast("圖卡已下載，貼到 LINE 即可");
  };
  try{
    const bin=atob(dataURL.split(",")[1]||"");const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const file=new File([new Blob([bytes],{type:"image/png"})],filename,{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],text:text||""});return;
    }
  }catch(e){if(e&&e.name==="AbortError")return;}
  fallback();
}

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
  if(!v){$("msg").textContent="請先填你的生日（年、月、日三格都要填）";return;}
  const [y,m,d]=v.split("-").map(Number);
  if(!(y>=1900&&y<=2026)){$("msg").textContent="生日不正確，請再檢查";return;}
  $("msg").textContent="";
  try{localStorage.setItem("yiwen_birth",v);}catch(e){}
  const C=compute(y,m,d);
  const sorted=[...C.months].sort((a,b)=>b.score-a.score);
  const top=sorted.slice(0,2), low=sorted[sorted.length-1];
  RESULT={C,top,low};
  const card=(x,tag,cls)=>`<div class="yao ${cls}"><div><span class="lab">${x.month} 月・${tag}</span> <span class="jingwen">${disp(x.g.guaci)}</span></div><p class="bh">第${x.g.n}卦・${disp(x.g.name)}｜節奏分數 ${x.score}（滿分 100，本站算法）。${(BH[x.g.name]||{}).baihua||""}</p></div>`;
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
  x.fillText("易問 YIWEN64・yiwen64.com",540,1245);
  shareCardFile(c,"易問_2027關鍵3個月.png",`我用易問算了 2027 關鍵 3 個月：${top.map(x=>x.month+" 月適合推進").join("、")}，${low.month} 月適合守成。你也免費算算看自己哪幾個月最該動：https://yiwen64.com/2027/key-months`);
  try{if(window.gtag)gtag("event","share_card_click",{source:"key_months"});}catch(e){}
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
        ("關鍵 3 個月和完整流年命書差在哪？",
         "這一頁只挑三個月給你先記下來：兩個推進月、一個守成月。完整命書則是十二個月逐月寫滿，含每月卦象、白話解讀、宜忌與關鍵月份行動計劃，還有命卦人物、2027 總論和事業、財運、感情、健康四面向。想先看格式，可以看公開樣張；想看自己的，先用免費預覽。"),
        ("同一個生日，結果會變嗎？",
         "不會。這套算法以生日為種子固定推演，同一生日永遠排出同一組命卦、流年卦與流月卦，隨時可以回來複算對照。它看的是一整年的節奏安排，不是每天變動的運勢籤。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 關鍵 3 個月</h1>
<p class="hint">輸入生日，免費看你哪幾個月最該動</p>
<p class="hint">不用註冊、不用付費。選你的生日，我們先算你的「命卦」（依生日起出、代表你性格底色的那一卦）和 2027 年的「流年卦」（你今年這一年的卦），再逐月算節奏，先給你最關鍵的三個月：兩個適合往前衝、一個適合守。</p>
<img class="hero-img" style="width:min(100%,760px);margin:16px auto 8px;height:auto;max-height:400px;object-fit:contain;background:#f4efe6;border:1px solid rgba(201,162,39,.4);border-radius:6px" src="/img/gua/19-640.webp" srcset="/img/gua/19-640.webp 640w, /img/gua/19.webp 1200w" sizes="100vw" alt="2027 值年卦臨卦水墨圖" loading="lazy">
</header>
<main>
<div class="field"><p style="margin:0 0 6px;">你的生日</p>
{DATE3_HTML}</div>
<button class="cta" id="goBtn" disabled style="border:none;cursor:pointer;width:100%;font-family:inherit;">看我的關鍵 3 個月 →</button>
<p class="hint" id="msg"></p>
<div id="result" style="display:none;"></div>
<button class="cta" id="shareBtn" style="display:none;border:none;cursor:pointer;width:100%;font-family:inherit;">分享圖卡</button>
{CTA}
<h2>這個測驗在算什麼</h2>
<p>先講三個名詞，都是白話。「命卦」是依你的生日起出的那一卦，代表你的性格底色——你做事的習慣、容易卡住的地方。「流年卦」是你 2027 這一整年的卦，看的是全年的主題與節奏。「流月卦」再把一年細分到每個月，一個月一卦，各有一個節奏分數：分數高，代表這個月順風、適合主動推進；分數低，代表逆風、適合守成整理。這個測驗把十二個月的分數排出來，挑最高的兩個月和最低的一個月，就是你的關鍵 3 個月。</p>
<p>分數不是吉凶，也不是保證。它比較像天氣預報裡的風向：順風的時候出門辦大事省力，逆風的時候不是不能出門，是要多留一點力氣和緩衝。知道哪幾個月順、哪幾個月逆，你排事情的順序就會不一樣。</p>
<h2>算完之後怎麼用</h2>
<p>兩個推進月，拿來排需要主動出手的事：提案、談判、面試、開店、告白、把拖了很久的計畫正式啟動。這些事本來就要靠你推，放在順風的月份，阻力通常小一點。守成月則反過來用：整理財務、清掉舊帳、修補關係、把身體和作息養回來，重大決定能延後就延後，真的不能延，也先把風險和退路想清楚再動。</p>
<p>適合在年初或生日後排一整年計畫的人先算一次，把三個月記進行事曆；也適合正考慮轉職、創業、搬家這類有時機問題的大事，先看哪幾個月適合啟動，再回<a href="/ask/">問事題庫</a>把問題本身想清楚。測驗全程在你的瀏覽器裡計算，不用註冊、不用付費，生日不會上傳。想看十二個月逐月詳解與行動計劃，再到 2027 流年命書免費預覽。</p>
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
{subnav("/2027/key-months")}
</main>
{QUIZ_JS}
{DATE3_JS}
"""
    return page_shell(
        "2027 關鍵 3 個月測驗：輸入生日免費看｜易問 YIWEN64",
        "輸入生日免費看你 2027 年最關鍵的 3 個月：兩個適合推進、一個適合守成，附卦象與分享圖卡。完整 12 個月節奏在易問 2027 流年命書。",
        "/2027/key-months", body, faq_ld(faqs))

GIFT_JS = r"""
<script>
const $=id=>document.getElementById(id);
// 分享圖卡（2026-12-16）：連結寫進 text、不放 url 欄位，files+url 同送 LINE 會丟圖。
function shareToast(msg){const d=document.createElement("div");d.textContent=msg;
  d.style.cssText="position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#14291f;color:#f3ecdc;border:1px solid #d9c9a3;padding:12px 18px;border-radius:6px;font-size:.95rem;z-index:9999;max-width:88vw;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45)";
  document.body.appendChild(d);setTimeout(()=>d.remove(),3600);}
async function shareCardFile(canvas,filename,text){
  const dataURL=canvas.toDataURL("image/png");
  const fallback=()=>{
    const a=document.createElement("a");a.download=filename;a.href=dataURL;
    document.body.appendChild(a);a.click();a.remove();
    const done=()=>shareToast("圖卡已下載、文案已複製，貼到 LINE 即可");
    if(text&&navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(()=>{shareToast("圖卡已下載，貼到 LINE 即可");});
    }else shareToast("圖卡已下載，貼到 LINE 即可");
  };
  try{
    const bin=atob(dataURL.split(",")[1]||"");const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const file=new File([new Blob([bytes],{type:"image/png"})],filename,{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],text:text||""});return;
    }
  }catch(e){if(e&&e.name==="AbortError")return;}
  fallback();
}

// QR 矩陣：https://yiwen64.com/liunian（29x29，canvas 直接繪製）
const QR_ROWS="11111110011001101011001111111/10000010110110101010101000001/10111010111001000010101011101/10111010000000111101101011101/10111010011111000001001011101/10000010001011010111101000001/11111110101010101010101111111/00000000000101000100100000000/01110110001011101110000000110/10001000001111011011101111101/10000010000111101110001001010/01100001111000011011000010001/11000110110011001100010100111/10010000011100011001001101101/11110010011110000001111111011/10101000110011010010000011001/11100110010010010011110111000/00001000001010001110100100100/10001010110000110100101011000/00000000110101101100111010100/01001010001000011100111111101/00000000110011000001100011011/11111110000011100111101010110/10000010111100100000100010000/10111010010101110100111111101/10111010111110011101000011001/10111010110011100110100100101/10000010111111111010101011010/11111110010111011001101100010".split("/");
function drawQR(x,cx,cy,size){
  const n=QR_ROWS.length,cell=size/n;
  x.fillStyle="#fff";x.fillRect(cx-size/2-14,cy-size/2-14,size+28,size+28);
  x.fillStyle="#1c1a14";
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)
    if(QR_ROWS[r][c]==="1")x.fillRect(cx-size/2+c*cell,cy-size/2+r*cell,Math.ceil(cell),Math.ceil(cell));
}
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
  if(code){x.fillText(`兌換碼：${code}`,540,1040);x.fillText("掃描 QR 或到 yiwen64.com 輸入兌換碼",540,1100);drawQR(x,540,1225,150);}
  else{x.fillText("掃描 QR，免費預覽你的 2027 節奏",540,1040);x.fillText("yiwen64.com/liunian",540,1100);drawQR(x,540,1225,150);}
  shareCardFile(c,"易問_2027命書紅包卡.png",`給${to}：${wish} 這是我在易問做的 2027 命書紅包卡，點進去可以免費預覽你 2027 年的節奏：https://yiwen64.com/liunian`);
  try{if(window.gtag){gtag("event","gift_card_make");gtag("event","share_card_click",{source:"gift_card"});}}catch(e){}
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
         "做好後會開啟分享選單，直接選 LINE 傳給對方就可以。裝置不支援分享時，會下載圖片並複製文案，貼到 LINE 一樣送得到。"),
        ("對方收到卡片之後，會看到什麼？",
         "卡片上有你的稱呼與祝福，附上 2027 流年命書的入口。對方點進去先看免費預覽：用自己的生日排出命卦、2027 流年卦與逐月節奏，再決定要不要看完整命書。你的祝福和他的命書是分開的——卡片是你寫的，命書是依他的生日起的卦。"),
        ("什麼時候送最適合？",
         "農曆年前後送，是一年開始的祝福；對方生日、新年、換工作或搬新家時送，也很貼切。命書看的是 2027 一整年的節奏，越早送，對方越能把關鍵月份先記進行事曆。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 命書紅包送禮卡</h1>
<p class="hint">把一年的節奏，送給重要的人</p>
<p class="hint">過年送禮不用想破頭。填對方的稱呼和一句祝福，我們幫你做一張紅包卡圖片，附上 2027 流年命書的入口。送的不是紅包，是一整年的節奏提醒。</p>
<img class="hero-img" src="/img/home-hero-800.webp" srcset="/img/home-hero-800.webp 800w, /img/home-hero.webp 1920w" sizes="100vw" alt="觀星台夜色：雲海山巒、滿月與宮燈" loading="lazy">
</header>
<main>
<p><label for="toName">送給誰（稱呼）</label><br>
<input type="text" id="toName" maxlength="12" placeholder="例如：媽媽、阿哲、親愛的" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<p><label for="wish">祝福語（一句話）</label><br>
<input type="text" id="wish" maxlength="60" placeholder="願你 2027 年，節奏對、步子穩" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<p><label for="code">命書兌換碼（選填，開賣後填）</label><br>
<input type="text" id="code" maxlength="24" placeholder="留空則連到免費預覽" style="width:100%;min-height:52px;padding:10px 12px;border:1px solid var(--line,#d8d0bc);border-radius:8px;font-size:1rem;font-family:inherit;background:rgba(243,236,220,.06);color:#f3ecdc;color-scheme:dark;box-sizing:border-box;"></p>
<button class="cta" id="makeBtn" style="border:none;cursor:pointer;width:100%;font-family:inherit;">做紅包卡並分享 →</button>
<p class="hint">按下去會開啟分享，可直接傳到 LINE；裝置不支援分享時，會下載圖片並複製文案，貼過去即可。</p>
{CTA}
<h2>這張卡怎麼用</h2>
<p>三步就好。第一，填對方的稱呼——媽媽、阿哲、親愛的，怎麼叫就怎麼寫，卡片上會直接印出來。第二，寫一句祝福，不用長，真心比文采重要；不知道寫什麼，可以從對方今年最在意的事下手：身體、工作、考試、搬家，一句「願你今年該動的時候動、該守的時候守」就很夠。第三，按「做紅包卡並分享」，選 LINE 傳過去；裝置不支援分享時，圖片會下載、文案會複製好，貼到對話框一樣送得到。</p>
<p>卡片附的是 2027 流年命書的入口。對方收到之後，點進去用自己的生日先看免費預覽——命卦（依生日起出、代表性格底色的那一卦）、2027 流年卦、還有十二個月的節奏曲線。等於你送的不是一句制式賀詞，而是一整年可以回頭對照的節奏提醒。</p>
<h2>適合送給誰</h2>
<p>送給爸媽，是比紅包多一層心意的年節祝福，讓他們先看看自己 2027 哪幾個月適合出門走走、哪幾個月適合在家養身體。送給正在轉職、創業、備考的朋友，是一句「我有在替你想今年」的具體表示。送給伴侶，可以把兩個人的關鍵月份對照著排旅行和大事。命書目前免費試用中，做卡也免費；正式開賣後若你買了兌換碼，把碼填進上面的欄位，就會一起印在卡片上，對方輸入即可開通完整命書。還沒買也沒關係，留空就連到免費預覽，一樣完整。</p>
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
{subnav("/2027/gift-card")}
</main>
{GIFT_JS}
"""
    return page_shell(
        "2027 命書紅包送禮卡：免費做卡送人｜易問 YIWEN64",
        "農曆年送禮新選擇：免費做一張 2027 流年命書紅包卡，填稱呼與祝福下載傳給對方，附命書免費預覽入口。易問 YIWEN64。",
        "/2027/gift-card", body, faq_ld(faqs))

# ── 2027 丁未年線上點心燈 ──
# 定位：歲首立心與易理備忘，非廟宇科儀；不宣稱效力、不賣符、正式安太歲導回廟宇。
# 值年太歲繆丙大將軍（2027 丁未年，已核實）；立春 2027-02-04、正月初一 02-06、元宵 02-20、謝太歲 2028-01-20。
LAMP_CSS = """
<style>
/* 點心燈：真宮燈圖主角＋動畫 */
.lamp-back{position:absolute;z-index:5;top:14px;left:16px;color:#f3ecdc!important;background:rgba(14,31,23,.6);backdrop-filter:blur(6px);padding:0 16px;border-radius:6px}
.lamp-hero{position:relative;width:100vw;margin-left:calc(50% - 50vw);min-height:92svh;overflow:hidden;background:#0b1a13}
.lantern-stage{position:absolute;inset:0;transform-origin:50% 0;animation:sway 9s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(.45deg)}50%{transform:rotate(-.45deg)}}
.lamp-img{width:100%;height:100%;object-fit:cover;object-position:50% 32%;display:block;filter:brightness(.72) saturate(.92);transition:filter 1.6s ease;animation:kenburns 26s ease-in-out infinite alternate}
@keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.07)}}
.lamp-hero.lit .lamp-img{filter:brightness(1.06) saturate(1.05)}
.lamp-glow{position:absolute;left:50%;top:30%;width:78vmin;height:78vmin;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,196,96,.38),rgba(255,170,60,.12) 52%,transparent 72%);opacity:.35;pointer-events:none;animation:breathe 5.2s ease-in-out infinite;will-change:opacity,transform}
@keyframes breathe{0%,100%{opacity:.30;transform:translate(-50%,-50%) scale(1)}50%{opacity:.48;transform:translate(-50%,-50%) scale(1.05)}}
.lamp-hero.lit .lamp-glow{animation:breatheLit 4.6s ease-in-out infinite}
@keyframes breatheLit{0%,100%{opacity:.74;transform:translate(-50%,-50%) scale(1)}13%{opacity:.92;transform:translate(-50.4%,-50.3%) scale(1.05)}26%{opacity:.68;transform:translate(-49.7%,-50%) scale(.98)}41%{opacity:.97;transform:translate(-50.3%,-50.5%) scale(1.07)}57%{opacity:.78;transform:translate(-50%,-49.8%) scale(1.02)}72%{opacity:.9;transform:translate(-49.6%,-50.4%) scale(1.05)}86%{opacity:.7;transform:translate(-50.2%,-50%) scale(.99)}}
.lamp-shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(11,26,19,.55),transparent 26%,transparent 52%,rgba(11,26,19,.88) 88%,#14291f)}
.lamp-inscription{position:absolute;left:50%;top:32.5%;transform:translate(-50%,-50%) rotate(-.6deg);writing-mode:vertical-rl;font-family:"Kaiti TC","DFKai-SB","標楷體","KaiTi","STKaiti",serif;font-size:clamp(19px,4.8vw,29px);font-weight:600;letter-spacing:.2em;line-height:1.2;white-space:nowrap;color:rgba(38,26,14,.88);opacity:0;transition:opacity 1.4s ease;text-shadow:0 0 3px rgba(60,40,16,.45),0 0 14px rgba(255,214,140,.7);pointer-events:none}
.lamp-hero.lit .lamp-inscription,.result-lamp .lamp-inscription{opacity:1}
/* 燭火：焰心搖曳＋光暈閃爍，screen 疊在燈圖上 */
.lamp-flame{position:absolute;left:50%;top:35.8%;width:38px;height:82px;margin:-74px 0 0 -19px;border-radius:50% 50% 50% 50%/64% 64% 36% 36%;background:radial-gradient(ellipse 60% 56% at 50% 74%,rgba(255,255,238,.98),rgba(255,220,130,.95) 30%,rgba(255,158,40,.88) 54%,rgba(226,96,18,.55) 72%,rgba(190,64,10,.18) 86%,transparent 94%);filter:blur(2.5px) saturate(1.25);opacity:.16;pointer-events:none;transform-origin:50% 96%;animation:flameDance 2.35s ease-in-out infinite;transition:opacity 1.4s ease;will-change:transform,opacity}
.lamp-flame::before{content:"";position:absolute;left:50%;bottom:-16px;width:150px;height:150px;margin-left:-75px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,96,.5),rgba(255,160,60,.16) 52%,transparent 72%);filter:blur(10px);animation:haloFlicker 1.7s ease-in-out infinite}
.lamp-flame::after{content:"";position:absolute;left:50%;bottom:3px;width:11px;height:30px;margin-left:-5.5px;border-radius:50% 50% 50% 50%/66% 66% 34% 34%;background:radial-gradient(ellipse at 50% 78%,rgba(255,255,244,1),rgba(255,226,150,.85) 55%,transparent 82%);filter:blur(2px)}
@keyframes flameDance{0%,100%{transform:rotate(-2.2deg) scaleY(1) scaleX(1)}9%{transform:rotate(1.6deg) scaleY(1.09) scaleX(.94)}18%{transform:rotate(-3.4deg) scaleY(.93) scaleX(1.05)}27%{transform:rotate(.8deg) scaleY(1.13) scaleX(.92)}38%{transform:rotate(3.1deg) scaleY(.96) scaleX(1.03)}47%{transform:rotate(-1.4deg) scaleY(1.07) scaleX(.96)}58%{transform:rotate(-3.8deg) scaleY(.9) scaleX(1.07)}66%{transform:rotate(2deg) scaleY(1.11) scaleX(.93)}76%{transform:rotate(-.6deg) scaleY(.98) scaleX(1.01)}87%{transform:rotate(2.8deg) scaleY(1.05) scaleX(.95)}}
@keyframes haloFlicker{0%,100%{opacity:.78;transform:scale(1)}14%{opacity:.96;transform:scale(1.07)}29%{opacity:.66;transform:scale(.94)}43%{opacity:.9;transform:scale(1.04)}61%{opacity:.72;transform:scale(.97)}78%{opacity:1;transform:scale(1.09)}90%{opacity:.82;transform:scale(1.01)}}
.lamp-hero.lit .lamp-flame{opacity:1}
.press-stage .lamp-flame{top:45%;opacity:calc(var(--p,0)*1)}
.result-lamp .lamp-flame{top:39%;opacity:.96}
.lamp-hero-txt{position:absolute;left:0;right:0;bottom:0;padding:64px 22px 34px;text-align:center;background:linear-gradient(to bottom,transparent,rgba(11,26,19,.72) 42%,rgba(11,26,19,.94))}
.lamp-eyebrow{color:#e8d9b0;text-shadow:0 1px 14px rgba(0,0,0,.85);letter-spacing:.5em;font-size:.82rem;margin:0 0 10px}
.lamp-hero h1{font-size:clamp(30px,7.4vw,46px);line-height:1.5;letter-spacing:.14em;margin:0;text-shadow:0 2px 24px rgba(0,0,0,.7)}
.lamp-sub{color:#f0e7d2;text-shadow:0 1px 14px rgba(0,0,0,.8);font-size:1rem;line-height:1.9;margin:14px auto 4px;max-width:560px}
.lamp-note{color:rgba(243,236,220,.66);font-size:.82rem;margin:6px auto 18px}
.lamp-start{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:14px 40px;background:linear-gradient(180deg,#1d3a2c,#12241b);color:#e8d5a8;border:1px solid #d9c9a3;text-decoration:none;font-size:1.05rem;letter-spacing:.3em;border-radius:6px;box-shadow:inset 0 0 0 3px #14291f,inset 0 0 0 4px rgba(217,201,163,.45)}
.lamp-days{color:#e8c87a;letter-spacing:.3em;font-size:.95rem;min-height:1.6em;margin:12px 0 0}
.fade-line{opacity:0;transform:translateY(14px);animation:riseIn 1.1s ease forwards}
.fade-line.d1{animation-delay:.25s}.fade-line.d2{animation-delay:.55s}.fade-line.d3{animation-delay:.85s}.fade-line.d4{animation-delay:1.15s}
@keyframes riseIn{to{opacity:1;transform:none}}
.rv{opacity:0;transform:translateY(22px);transition:opacity .9s ease,transform .9s ease}
.rv.in{opacity:1;transform:none}
.lamp-grid{display:block}
.field{margin:26px 0}
.field label{display:block;font-size:.95rem;color:#d9c9a3;letter-spacing:.14em;margin-bottom:10px}
.field input[type=text],.field input[type=number],.field input[type=date]{width:100%;min-height:54px;padding:12px 4px;border:none;border-bottom:1px solid rgba(217,201,163,.4);border-radius:0;font-size:1.05rem;font-family:inherit;background:transparent;color:#f3ecdc;color-scheme:dark;box-sizing:border-box;outline:none}
.field input:focus{border-bottom-color:#e8c87a}
.field .date3 input{border:1px solid rgba(217,201,163,.4);border-radius:6px;padding:10px 12px;min-height:52px}
.chips{display:flex;flex-wrap:wrap;gap:10px}
.chips button{flex:1 1 30%;min-height:50px;padding:10px 8px;border:1px solid rgba(217,201,163,.35);border-radius:6px;background:transparent;color:#f3ecdc;font-family:inherit;font-size:.98rem;cursor:pointer;transition:background .3s,color .3s}
.chips button[aria-pressed=true]{background:linear-gradient(180deg,#1d3a2c,#12241b);border-color:#d9c9a3;color:#e8d5a8;box-shadow:inset 0 0 0 3px #14291f,inset 0 0 0 4px rgba(217,201,163,.45)}
.zodiac-line{font-size:1.02rem;color:#f3ecdc;min-height:1.7em;line-height:1.9}
.zodiac-line b{color:#e8c87a}
.tie{margin:30px auto;max-width:520px;background:linear-gradient(160deg,#f6efdd,#efe3c8 60%,#e9dbba);color:#2a2418;padding:38px 30px 28px;position:relative;box-shadow:0 24px 60px rgba(0,0,0,.55)}
.tie::before{content:"";position:absolute;inset:12px;border:1px solid rgba(176,58,46,.5);pointer-events:none}
.tie::after{content:"";position:absolute;inset:16px;border:1px solid rgba(176,58,46,.22);pointer-events:none}
.tie .tie-title{text-align:center;letter-spacing:.6em;color:#8e2f26;font-size:1.02rem;margin-bottom:18px}
.tie .tie-body{font-size:1.08rem;line-height:2.15;min-height:8.6em}
.tie .seg.ink{animation:inkIn .9s ease}
@keyframes inkIn{from{opacity:0;filter:blur(3px)}to{opacity:1;filter:none}}
.tie .tie-date{text-align:right;color:#6b5d43;font-size:.9rem;margin-top:12px}
.tie-seal{position:absolute;right:26px;bottom:50px;width:56px;height:56px;background:#b03a2e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.05rem;letter-spacing:.12em;writing-mode:vertical-rl;opacity:0;transform:scale(1.7) rotate(-8deg)}
.tie-seal.stamped{opacity:.94;transform:scale(1) rotate(-3deg);transition:all .38s cubic-bezier(.2,1.6,.4,1)}
.press-zone{text-align:center;margin:56px 0 8px}
.press-stage{position:relative;max-width:520px;margin:0 auto;overflow:hidden;border-radius:6px}
.press-stage img{width:100%;height:520px;object-fit:cover;object-position:50% 20%;display:block;filter:brightness(calc(.5 + var(--p,0)*.62)) saturate(calc(.85 + var(--p,0)*.25))}
.press-stage .lamp-glow{top:36%;opacity:calc(.15 + var(--p,0)*.8);animation:none}
.press-stage .lamp-shade{background:linear-gradient(to bottom,transparent 55%,rgba(11,26,19,.92))}
.press-btn{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);width:132px;height:132px;border-radius:50%;border:1px solid rgba(243,236,220,.65);background:rgba(11,26,19,.45);backdrop-filter:blur(3px);color:#f3ecdc;font-family:inherit;font-size:1.15rem;letter-spacing:.34em;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.press-btn svg{position:absolute;inset:-2px;width:136px;height:136px;transform:rotate(-90deg)}
.press-btn .ring-bg{fill:none;stroke:rgba(243,236,220,.25);stroke-width:3}
.press-btn .ring-fg{fill:none;stroke:#e8c87a;stroke-width:3.5;stroke-linecap:round;stroke-dasharray:502.65;stroke-dashoffset:502.65}
.press-phase{min-height:1.9em;color:#d9c9a3;letter-spacing:.5em;margin-top:16px;font-size:1.02rem}
.result-lamp{position:relative;width:100vw;margin-left:calc(50% - 50vw);overflow:hidden;background:#0b1a13}
.result-lamp img{width:100%;height:min(72svh,640px);object-fit:cover;object-position:50% 30%;display:block;filter:brightness(1.06);animation:kenburns 26s ease-in-out infinite alternate}
.result-lamp .lamp-shade{background:linear-gradient(to bottom,transparent 58%,#14291f 98%)}
.dust{position:absolute;bottom:18%;width:5px;height:5px;border-radius:50%;background:radial-gradient(circle,#ffe9b0,rgba(255,200,100,0));opacity:0;pointer-events:none;animation:dustRise 5.5s ease-out forwards}
@keyframes dustRise{0%{opacity:0;transform:translateY(0)}18%{opacity:.9}100%{opacity:0;transform:translateY(-240px) translateX(18px)}}
.gua-read{text-align:center;max-width:680px;margin:0 auto;padding:6px 4px 0}
.gua-read .dx{font-size:clamp(24px,5.6vw,32px);line-height:1.85;color:#f3ecdc;letter-spacing:.06em;margin:18px 0}
.gua-read .gc{color:#b9bfae}
.gua-read p{line-height:2;text-align:left}.gua-read .dx{text-align:center}
.lamp-cta{display:flex;align-items:center;justify-content:center;max-width:480px;margin:34px auto 8px;text-align:center;background:linear-gradient(180deg,#1d3a2c,#12241b);color:#e8d5a8;border:1px solid #d9c9a3;text-decoration:none;padding:16px 22px;border-radius:6px;min-height:56px;font-size:1.05rem;letter-spacing:.22em;box-shadow:inset 0 0 0 3px #14291f,inset 0 0 0 4px rgba(217,201,163,.45)}
.lamp-ask{display:flex;align-items:center;justify-content:center;max-width:480px;margin:14px auto 4px;text-align:center;background:transparent;color:#f3ecdc;border:1px solid rgba(217,201,163,.55);text-decoration:none;padding:13px 18px;border-radius:6px;min-height:52px;font-size:1rem;letter-spacing:.08em}
.lamp-links{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 30px;margin:18px auto 4px;max-width:640px}
.lamp-links button{background:none;border:none;color:#d9c9a3;font-family:inherit;font-size:1rem;min-height:48px;padding:8px 4px;cursor:pointer;text-decoration:underline;text-underline-offset:6px;text-decoration-color:rgba(217,201,163,.45)}
.lamp-links button.quiet{color:#8a9a8c;font-size:.92rem}
.xinnian{border-top:1px solid rgba(217,201,163,.28);padding-top:6px}
.xinnian p{color:#b9bfae}
#resultZone{scroll-margin-top:60px}
@media (min-width:1024px){
 .wrap{max-width:1100px}
 .lamp-hero{min-height:96svh}
 .lamp-hero{min-height:88svh}.lamp-img{object-position:50% 40%}.press-stage img{height:600px;object-position:50% 34%}.result-lamp img{object-position:50% 38%}
 .lamp-grid{display:grid;grid-template-columns:1fr 430px;gap:64px;align-items:start}
 .tie-col{position:sticky;top:76px}
 .tie{max-width:410px}
 .tie .tie-body{writing-mode:vertical-rl;text-orientation:upright;height:360px;margin:0 auto;line-height:2.35}
 .tie .tie-date{text-align:left}
 .press-stage{max-width:620px}
 .press-stage img{height:540px}
}
@keyframes flameSwaySlow{0%,100%{transform:rotate(-.8deg) scaleY(1)}50%{transform:rotate(.8deg) scaleY(1.025)}}
@keyframes haloSwaySlow{0%,100%{opacity:.82}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){
 .lantern-stage,.lamp-img,.lamp-glow,.result-lamp img{animation:none}
 .lamp-flame{animation:flameSwaySlow 6s ease-in-out infinite}
 .lamp-flame::before{animation:haloSwaySlow 7s ease-in-out infinite}
 .fade-line,.rv{opacity:1;transform:none;animation:none;transition:none}
 .tie-seal.stamped{transition:none}
 .dust{display:none}
}
</style>
"""

LAMP_JS = r"""
<script>

// 分享圖卡（2026-12-16）：連結寫進 text、不放 url 欄位，files+url 同送 LINE 會丟圖。
function shareToast(msg){const d=document.createElement("div");d.textContent=msg;
  d.style.cssText="position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#14291f;color:#f3ecdc;border:1px solid #d9c9a3;padding:12px 18px;border-radius:6px;font-size:.95rem;z-index:9999;max-width:88vw;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45)";
  document.body.appendChild(d);setTimeout(()=>d.remove(),3600);}
async function shareCardFile(canvas,filename,text){
  const dataURL=canvas.toDataURL("image/png");
  const fallback=()=>{
    const a=document.createElement("a");a.download=filename;a.href=dataURL;
    document.body.appendChild(a);a.click();a.remove();
    const done=()=>shareToast("圖卡已下載、文案已複製，貼到 LINE 即可");
    if(text&&navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done).catch(()=>{shareToast("圖卡已下載，貼到 LINE 即可");});
    }else shareToast("圖卡已下載，貼到 LINE 即可");
  };
  try{
    const bin=atob(dataURL.split(",")[1]||"");const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const file=new File([new Blob([bytes],{type:"image/png"})],filename,{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],text:text||""});return;
    }
  }catch(e){if(e&&e.name==="AbortError")return;}
  fallback();
}
const LAMP_GUA=__LAMP_GUA__, GUA_NAMES=__GUA_NAMES__, GUA_YANG=__GUA_YANG__;
const $=id=>document.getElementById(id);
const STEMS="甲乙丙丁戊己庚辛壬癸", BRANCH="子丑寅卯辰巳午未申酉戌亥", ZOD="鼠牛虎兔龍蛇馬羊猴雞狗豬";
const FAN={"羊":{t:"值太歲（本命年）",g:"坤",note:"本命年最忌急著證明自己。今年把基本盤顧好，大動作留給節奏對的月份，守得住就是贏。"},
"牛":{t:"沖太歲，兼刑",g:"需",note:"沖是正面對撞，變動難免。等待不是停滯——先把準備做齊、看清局勢再出手，比硬碰硬划算。"},
"鼠":{t:"害太歲",g:"比",note:"害講暗地裡的耗損，多半來自人際。今年親近值得信任的人，合約與金錢往來白紙黑字，耗損自然少。"},
"狗":{t:"刑太歲，兼破",g:"謙",note:"刑與破帶著自己跟自己過不去的味道。今年少爭一口氣、多留一分餘地，放低姿態把事情做完。"}};
const state={name:"",year:null,zod:"",fan:null,gua:"臨",care:"家人健康",promise:"",birth:"",litAt:null,keyMonth:null};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function lunarToday(){try{let t=new Intl.DateTimeFormat("zh-Hant-u-ca-chinese",{year:"numeric",month:"long",day:"numeric"}).format(new Date());
  const CN="零一二三四五六七八九十";t=t.replace(/^\d+\((.)(.)\)/,"$1$2年").replace(/(\d+)日/,(m,n)=>{n=+n;return (n>19?CN[Math.floor(n/10)]+"十"+(n%10?CN[n%10]:""):n>9?"十"+(n%10?CN[n%10]:""):CN[n])+"日";});return t;}catch(e){return new Date().toLocaleDateString("zh-TW");}}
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
  const yr=state.year?STEMS[(state.year-4)%10]+BRANCH[(state.year-4)%12]+"年生、屬"+state.zod:"";
  const esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;");
  const html="丁未年歲首，弟子"+(state.name?"<span class='seg' data-k='who'>"+esc(state.name)+"</span>":"")+
    (yr?"，<span class='seg' data-k='yr'>"+esc(yr)+"</span>":"")+
    "。心念<span class='seg' data-k='care'>"+esc(state.care)+"</span>"+
    (state.promise?"，願<span class='seg' data-k='pr'>"+esc(state.promise)+"</span>":"")+
    "。燈下立心，歲末回望，不負此念。";
  if($("tieBody").dataset.html!==html){const prev={};document.querySelectorAll("#tieBody .seg").forEach(el=>prev[el.dataset.k]=el.textContent);
    $("tieBody").innerHTML=html;$("tieBody").dataset.html=html;
    document.querySelectorAll("#tieBody .seg").forEach(el=>{if(prev[el.dataset.k]!==undefined&&prev[el.dataset.k]!==el.textContent)el.classList.add("ink");});}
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
function ga(ev,params){try{if(window.gtag)gtag("event",ev,params||{});}catch(e){}}
let pressing=false,pressStart=0,raf=0;
const CIRC=502.65;
function setRing(p){$("ringFg").style.strokeDashoffset=String(CIRC*(1-p));}
function phase(p){$("pressPhase").textContent=p<0.4?"靜 心":p<0.8?"收 念":"落 印";}
function pressTick(){if(!pressing)return;const p=Math.min(1,(performance.now()-pressStart)/1800);
  setRing(p);phase(p);$("pressStage").style.setProperty("--p",p.toFixed(3));
  if(p>=1){pressing=false;lightLamp();return;} raf=requestAnimationFrame(pressTick);}
function pressDown(ev){if(state.litAt)return;ev.preventDefault();
  if(reduced){setRing(1);phase(1);lightLamp();return;}
  pressing=true;pressStart=performance.now();raf=requestAnimationFrame(pressTick);}
function pressUp(){if(!pressing)return;pressing=false;cancelAnimationFrame(raf);setRing(0);
  $("pressPhase").textContent="再按住一次，慢慢來";$("pressStage").style.setProperty("--p",0);}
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
function spawnDust(host){if(reduced)return;for(let i=0;i<16;i++){const d=document.createElement("span");d.className="dust";
  d.style.left=(38+Math.random()*24)+"%";d.style.animationDelay=(Math.random()*2.2)+"s";
  d.style.width=d.style.height=(3+Math.random()*4)+"px";host.appendChild(d);
  setTimeout(()=>d.remove(),8500);}}
function showLit(justLit){
  $("lampHero").classList.add("lit");
  const inscName=state.name?state.name.slice(0,6):"心燈";
  const insc=inscName+"・"+state.gua+"卦";
  const inscSize=insc.length>9?"13px":insc.length>7?"15px":"";
  const inscLs=insc.length>7?".05em":"";
  $("heroInsc").textContent=insc;$("resultInsc").textContent=insc;
  $("heroInsc").style.fontSize=inscSize;$("resultInsc").style.fontSize=inscSize;
  $("heroInsc").style.letterSpacing=inscLs;$("resultInsc").style.letterSpacing=inscLs;
  if(justLit)spawnDust($("resultLamp"));
  $("tieSeal").classList.add("stamped");
  const days=Math.max(1,Math.floor((Date.now()-new Date(state.litAt).getTime())/86400000)+1);
  $("lampDays").textContent="心燈已亮・第 "+days+" 天";
  $("pressZone").style.display="none";
  const g=LAMP_GUA[state.gua];
  $("guaRead").innerHTML="<p class='hint'>"+(state.zod?"屬"+state.zod+(state.fan?"・"+state.fan.t:"")+"，":"")+"今年陪你的是第"+g.n+"卦・"+state.gua+"卦。卦辭與大象傳是《周易》原文：</p>"+
    "<p class='dx'>「"+g.daxiang+"」</p><p class='gc'>卦辭："+g.guaci+"</p>"+
    "<p>"+(state.fan?state.fan.note:"臨卦講親臨現場、逐項核對：事情到場看、好好談，上半年推進、下半年守成。")+"</p>"+
    (state.keyMonth?"<p>依你的生日算，你 2027 年最需要放慢的是 <b>"+state.keyMonth.month+" 月</b>（"+state.keyMonth.gua+"卦，節奏分數 "+state.keyMonth.score+"，滿分 100，本站算法）。那個月大決定先緩、留餘裕。其他十一個月的節奏，在命書免費預覽裡。</p>"
      :"<p>2027 值年卦臨卦的卦辭留了一句煞車：「至于八月有凶」。農曆八月前後記得放慢腳步、預留退路。想知道你個人最需要放慢的是哪個月，填生日就能算。</p>")+
    "<p>想正式安太歲，請到你信任的廟宇登記——記得帶：姓名、農曆生辰、住址。2027 年立春 2 月 4 日、正月初一 2 月 6 日、元宵 2 月 20 日前後是登記旺季；年底 2028 年 1 月 20 日（農曆十二月廿四）是謝太歲的日子，記得回去道謝。</p>";
  $("resultZone").style.display="";
  if(justLit)$("resultZone").scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"});
}
$("icsBtn").onclick=()=>{
  const km=state.keyMonth;const pad=n=>String(n).padStart(2,"0");
  const ev=(uid,dt,sum,desc)=>["BEGIN:VEVENT","UID:"+uid+"@yiwen64.com","DTSTAMP:20261215T000000Z",
    "DTSTART:"+dt,"DTEND:"+dt.slice(0,8)+"T100000","SUMMARY:"+sum,"DESCRIPTION:"+desc,"END:VEVENT"].join("\r\n");
  const parts=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//YIWEN64//lamp//ZH"];
  if(km)parts.push(ev("lamp-keymonth","2027"+pad(km.month)+"01T090000","易問提醒：這個月放慢腳步",
    "你點心燈時算出的守成月（"+km.gua+"卦）。大決定先緩、留餘裕。回望你的心念：https://yiwen64.com/2027/lamp"));
  else parts.push(ev("lamp-august","20270901T090000","易問提醒：農曆八月前後放慢腳步",
    "臨卦「至于八月有凶」：順境裡預留退路。回望你的心念：https://yiwen64.com/2027/lamp"));
  parts.push(ev("lamp-thanks","20280120T090000","謝太歲：回望今年的心念",
    "農曆十二月廿四謝太歲。若有到廟宇登記，記得回去道謝；也回易問看看你的心燈亮了幾天：https://yiwen64.com/2027/lamp"));
  parts.push("END:VCALENDAR");
  const blob=new Blob([parts.join("\r\n")],{type:"text/calendar"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="易問_2027心燈提醒.ics";
  document.body.appendChild(a);a.click();a.remove();
};
function wrapText(x,text,maxW){const lines=[];let line="";for(const ch of text){
  if(x.measureText(line+ch).width>maxW){lines.push(line);line=ch;}else line+=ch;}if(line)lines.push(line);return lines;}
$("shareBtn").onclick=()=>{
  const g=LAMP_GUA[state.gua];
  const img=new Image();img.onload=()=>drawCard(img);img.onerror=()=>drawCard(null);img.src="/img/lamp.webp";
  function drawCard(img){
  const c=document.createElement("canvas");c.width=1080;c.height=1920;const x=c.getContext("2d");
  x.fillStyle="#0b1a13";x.fillRect(0,0,1080,1920);
  if(img){const sc=Math.max(1080/img.width,1180/img.height);const w=img.width*sc,h=img.height*sc;
    x.drawImage(img,(1080-w)/2,-140,w,h);
    const sh=x.createLinearGradient(0,760,0,1250);sh.addColorStop(0,"rgba(11,26,19,0)");sh.addColorStop(1,"#0b1a13");
    x.fillStyle=sh;x.fillRect(0,760,1080,490);}
  const grd=x.createRadialGradient(540,560,40,540,560,460);
  grd.addColorStop(0,"rgba(255,196,96,.85)");grd.addColorStop(.45,"rgba(255,170,60,.28)");grd.addColorStop(1,"rgba(255,170,60,0)");
  x.fillStyle=grd;x.fillRect(0,60,1080,1000);
  if(!img){x.strokeStyle="#d9c9a3";x.lineWidth=5;
  x.beginPath();x.moveTo(540,180);x.lineTo(540,300);x.stroke();
  x.beginPath();x.moveTo(330,430);x.lineTo(540,300);x.lineTo(750,430);x.stroke();
  x.strokeRect(370,430,340,380);
  x.beginPath();x.moveTo(370,430);x.lineTo(470,810);x.moveTo(710,430);x.lineTo(610,810);x.stroke();
  x.fillStyle="#ffd98a";x.beginPath();x.arc(540,620,54,0,Math.PI*2);x.fill();
  x.beginPath();x.moveTo(470,810);x.lineTo(610,810);x.lineTo(540,960);x.closePath();
  x.strokeStyle="#c0392b";x.stroke();}
  x.textAlign="center";x.fillStyle="#f3ecdc";x.font="64px serif";
  x.fillText("丁未年・心燈",540,1120);
  x.fillStyle="#d9c9a3";x.font="38px serif";
  x.fillText((state.name?state.name+"・":"")+(state.zod?"屬"+state.zod+"・":"")+state.gua+"卦",540,1200);
  x.fillStyle="#f3ecdc";x.font="44px serif";
  wrapText(x,"「"+g.daxiang+"」",880).forEach((ln,i)=>x.fillText(ln,540,1310+i*68));
  x.fillStyle="#b9bfae";x.font="36px serif";
  if(state.promise)wrapText(x,"願"+state.promise,880).slice(0,2).forEach((ln,i)=>x.fillText(ln,540,1560+i*58));
  x.fillStyle="#8a9a8c";x.font="30px serif";
  x.fillText("易問 YIWEN64・yiwen64.com/2027/lamp",540,1810);
  shareCardFile(c,"易問_2027心燈.png","我在易問替自己點了一盞 2027 心燈。歲首寫一句心念，看一眼今年的節奏，你也來留一盞安靜的燈：https://yiwen64.com/2027/lamp");
  ga("lamp_share");ga("share_card_click",{source:"lamp"});
  }
};
$("liunianBtn").addEventListener("click",()=>ga("lamp_to_liunian"));
$("clearBtn").onclick=()=>{try{localStorage.removeItem("yiwen64_lamp_2027_v1");}catch(e){}location.reload();};
(function reveal(){const els=document.querySelectorAll(".rv");
  if(reduced||!("IntersectionObserver" in window)){els.forEach(el=>el.classList.add("in"));return;}
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}}),{threshold:.12});
  els.forEach(el=>io.observe(el));})();
(function restore(){
  let saved=null;try{saved=JSON.parse(localStorage.getItem("yiwen64_lamp_2027_v1")||"null");}catch(e){}
  renderTie();
  if(saved&&saved.litAt){Object.assign(state,saved);
    $("nameInput").value=state.name||"";if(state.year)$("birthYear").value=state.year;
    if(state.birth){$("birthDate").value=state.birth;
      $("birthY").value=state.birth.slice(0,4);$("birthM").value=+state.birth.slice(5,7);$("birthD").value=+state.birth.slice(8,10);}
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
<header class="lamp-hero" id="lampHero">
<a class="back lamp-back" href="/">← 返回問事</a>
<div class="lantern-stage"><img class="lamp-img" src="/img/lamp.webp" alt="深青綠夜色裡的一盞中式宮燈，宣紙燈面透著暖金燭光，朱紅流蘇垂下" fetchpriority="high"></div>
<div class="lamp-glow"></div>
<div class="lamp-flame" aria-hidden="true"></div>
<div class="lamp-shade"></div>
<div class="lamp-inscription" id="heroInsc"></div>
<div class="lamp-hero-txt">
<p class="lamp-eyebrow fade-line">歲次丁未・值年太歲繆丙大將軍</p>
<h1 class="fade-line d1">丁未年，替自己<br>留一盞安靜的燈</h1>
<p class="lamp-sub fade-line d2">屬羊、牛、鼠、狗，今年犯太歲。<br>歲首寫一句心念，看一眼今年的節奏。</p>
<p class="lamp-note fade-line d3">非廟宇儀式、不賣符；正式安太歲請至廟宇登記。</p>
<a class="lamp-start fade-line d4" href="#sec-write">開始題名</a>
<p class="lamp-days" id="lampDays"></p>
</div>
</header>
<nav class="secnav" aria-label="本頁分段導覽">
<a href="#sec-write">題名立心</a>
<a href="#sec-light">啟燈</a>
<a href="#sec-read">落燈讀卦</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main>
<div class="lamp-grid rv">
<div>
<h2 id="sec-write">題名立心</h2>
<p>廟裡點燈要先題名——把名字寫上燈牌。我們仿這個規矩：你寫下的字，會即時題到右邊（手機在下方）那張題名帖上。「疏文」就是廟裡寫給神明的文書，我們借它的莊重，寫給自己看。</p>
<div class="field"><label for="nameInput">你的稱呼（選填）</label>
<input type="text" id="nameInput" maxlength="12" placeholder="例如：阿哲、媽媽、自己的名字"></div>
<div class="field"><label for="birthYear">出生年（算生肖與犯太歲）</label>
<input type="number" id="birthYear" min="1920" max="2027" inputmode="numeric" placeholder="例如：1991"></div>
<p class="zodiac-line" id="zodiacLine">填出生年，我們即時幫你算生肖與犯太歲。</p>
<div class="field"><label>生日（選填，算你 2027 最需要放慢的月份）</label>
{DATE3_HTML}</div>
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
<p class="hint">你寫的內容只存在你的瀏覽器裡，不上傳、也不進統計。寫完，往下啟燈。</p>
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
<div class="press-zone rv" id="pressZone">
<h2 id="sec-light" style="text-align:center;">啟燈</h2>
<p class="hint" id="pressHint">按住圓鈕約 2 秒（1.8 秒）不要放。燈亮之前，先把心放下來。</p>
<div class="press-stage" id="pressStage">
<img src="/img/lamp.webp" alt="未點亮的宮燈" loading="lazy">
<div class="lamp-glow"></div><div class="lamp-flame" aria-hidden="true"></div><div class="lamp-shade"></div>
<button class="press-btn" id="pressBtn" aria-label="按住啟燈">
<svg viewBox="0 0 172 172"><circle class="ring-bg" cx="86" cy="86" r="80"/><circle class="ring-fg" id="ringFg" cx="86" cy="86" r="80"/></svg>
啟 燈</button>
</div>
<p class="press-phase" id="pressPhase"></p>
</div>
<div id="resultZone" style="display:none;">
<div class="result-lamp" id="resultLamp">
<img src="/img/lamp.webp" alt="點亮的宮燈，暖金燭光透出宣紙燈面" loading="lazy">
<div class="lamp-glow" style="opacity:.85"></div><div class="lamp-flame" aria-hidden="true"></div><div class="lamp-shade"></div>
<div class="lamp-inscription" id="resultInsc"></div>
</div>
<h2 id="sec-read" style="text-align:center;">落燈讀卦</h2>
<div class="gua-read" id="guaRead"></div>
<a class="lamp-cta" id="liunianBtn" href="/liunian">看我的 2027 流年命書免費預覽 →</a>
<p class="hint" style="text-align:center;">這一頁只給你一個月份，其餘十一個月的節奏在命書預覽裡，生日不用重填。</p>
<a class="lamp-ask" href="/">心裡有件事放不下？去問事起一卦 →</a>
<div class="lamp-links">
<button id="icsBtn">把提醒放進行事曆</button>
<button id="shareBtn">分享心燈圖卡</button>
<button class="quiet" id="clearBtn">清除心燈紀錄</button>
</div>
</div>
<h2 class="rv">心念錄</h2>
<div class="xinnian">
<p class="hint">以下是我們整理的心念範例，不是即時數字，也不是別人的紀錄——給你寫承諾時參考。</p>
<p>「屬牛，今年換工作。大決定先睡一晚再說。」</p>
<p>「屬羊，本命年。錢留餘裕，不押滿。」</p>
<p>「屬狗，少爭一口氣。每月留一天給家人。」</p>
</div>
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
<p class="hint">再說一次，免得誤會：點心燈是歲首立心的個人儀式感練習，不是廟宇科儀，本站不宣稱任何效力、不賣符、不保證任何結果。正式安太歲請至你信任的廟宇登記（帶姓名、農曆生辰、住址）。太歲與卦象是傳統民俗與術數的說法，解讀僅供思考角度之用，非專業建議；金錢、法律、醫療決定請諮詢專業人士。</p>
<nav class="relhub" aria-label="相關入口">{ilinks_html("lamp")}</nav>
{subnav("/2027/lamp")}
</main>
{js}
{DATE3_JS}
"""
    return page_shell(
        "2027 線上點心燈：犯太歲安太歲，替自己留一盞燈｜易問 YIWEN64",
        "2027 丁未年線上點心燈：屬羊值太歲、牛沖、鼠害、狗刑，先題名立心、長按啟燈，再讀你的對照卦象與最需要放慢的月份。非廟宇儀式、不賣符，正式安太歲導回廟宇，附流年命書免費預覽。",
        "/2027/lamp", body, faq_ld(faqs))

def tianshe_page():
    # 查證（2026-12-17）：規則春戊寅、夏甲午、秋戊申、冬甲子，以立春/立夏/立秋/立冬分季；
    # 六日干支逐日推算與曆法來源一致（日本國立天文台曆要項節氣＋干支曆，台灣媒體亦載 2027 首日 2/28）。
    days = [
        ("2 月 28 日（週日）", "農曆正月廿二", "春・戊寅日", "農曆新年剛過，年節的熱鬧退了，正好把今年想改的一個習慣寫下來，重新開始。"),
        ("4 月 29 日（週四）", "農曆三月廿三", "春・戊寅日", "春末的一天。年初立的目標走到三分之一，適合盤點：哪件該繼續、哪件該放下。"),
        ("5 月 15 日（週六）", "農曆四月初十", "夏・甲午日", "入夏後第一個天赦日，落在週六。適合整理家裡與帳目，把拖著的小事一次清掉。"),
        ("7 月 14 日（週三）", "農曆六月十一", "夏・甲午日", "年中。適合跟一直掛心的那個人把話說開，或把下半年的計劃重新排一次。"),
        ("9 月 26 日（週日）", "農曆八月廿六", "秋・戊申日", "秋天唯一的一個，落在週日。適合安靜反省、道歉與道謝，不必趕行程。"),
        ("12 月 11 日（週六）", "農曆十一月十四", "冬・甲子日", "年底最後一個。適合結清舊帳、整理錢包與文件，替新年留一個乾淨的開始。"),
    ]
    rows = "".join(f'<div class="row"><b>{d}</b><span>{l}・{g}。{note}</span></div>'
                   for d, l, g, note in days)
    faqs = [
        ("2027 年天赦日有哪幾天？",
         "2027 年共有六天：2 月 28 日（農曆正月廿二，戊寅日）、4 月 29 日（三月廿三，戊寅日）、5 月 15 日（四月初十，甲午日）、7 月 14 日（六月十一，甲午日）、9 月 26 日（八月廿六，戊申日）、12 月 11 日（十一月十四，甲子日）。"),
        ("天赦日是怎麼算出來的？",
         "依干支曆法：春天（立春到立夏前）的戊寅日、夏天（立夏到立秋前）的甲午日、秋天（立秋到立冬前）的戊申日、冬天（立冬到立春前）的甲子日，就是天赦日。一年大約五到六天，所以才顯得珍貴。古書口訣說：「春赦戊寅夏甲午，戊申赦日喜秋逢，三冬甲子甚為吉。」"),
        ("天赦日補財庫，真的會發財嗎？",
         "本站不保證這種事。補財庫是民間習俗，沒有證據顯示拜了就會發財。天赦日比較實在的用法，是當成一個提醒自己反省、整理財務、重新立目標的日子——錢要靠儲蓄與理財規劃，不靠日子。"),
        ("天赦日一定要去廟裡拜嗎？",
         "不一定。想去天公廟（拜玉皇大帝）參拜，是很多人的習慣，出發前先看該廟公告；在家靜心反省、把想改的事寫下來，也完全可以。重點是誠心面對自己，不是形式。"),
        ("天赦日有什麼禁忌？",
         "民間常說這天不宜殺生、不要與人爭吵說惡言。說穿了就是：上天赦人的日子，自己也別為難別人。醫療、簽約這類大事，該照專業安排就照專業安排，不必為了選日子延誤。"),
    ]
    body = f"""
<header class="top">
<a class="back" href="/">← 回易問 YIWEN64 首頁</a>
<h1>2027 天赦日</h1>
<p class="hint">一年只有六天——把日子先標進行事曆</p>
<p class="hint">天赦日，說白了就是民間信仰裡「上天赦免過錯」的日子，一年只有五、六天。2027 年有六天，其中四天落在週末。這一頁把六天的日期、農曆與干支列清楚，再老實講：這天適合做什麼、不適合拿來保證什麼。</p>
<img class="hero-img" src="/img/home-hero-800.webp" srcset="/img/home-hero-800.webp 800w, /img/home-hero.webp 1920w" sizes="100vw" alt="觀星台夜色：雲海、滿月與宮燈" loading="lazy">
</header>
<nav class="secnav" aria-label="本頁分段導覽">
<a href="#sec-days">六天日期</a>
<a href="#sec-what">天赦日是什麼</a>
<a href="#sec-do">適合做什麼</a>
<a href="#sec-faq">常見問題</a>
</nav>
<main>
<h2 id="sec-days">2027 年六個天赦日</h2>
{rows}
<p class="hint">算法：春天看戊寅日、夏天看甲午日、秋天看戊申日、冬天看甲子日，季節以立春、立夏、立秋、立冬切分。2027 年立春在 2 月 4 日、立夏 5 月 6 日、立秋 8 月 8 日、立冬 11 月 8 日。</p>
<h2 id="sec-what">天赦日是什麼</h2>
<p>「赦」就是赦免。民間信仰認為，這天是玉皇大帝（天公）赦免眾生過錯的日子，清代曆法典籍《欽定協紀辨方書》也把天赦記為「赦過宥罪之辰」。所以這天的重點從來不是許願要好運，而是懺悔：先誠實面對自己做錯、拖著、欠著的事，再談往後怎麼改。</p>
<p>這跟易經講的其實是同一件事。復卦講「不遠復，無祇悔」——走偏了不要走太遠，及早回頭，就不至於後悔。天赦日一年給你六次回頭的提醒，日子本身沒有魔法，願意回頭才是重點。</p>
{gua_ref("復")}
<h2 id="sec-do">這天適合做什麼</h2>
<p>一、反省與道歉。把一直掛心的事寫下來：欠誰一句道歉、哪個習慣該改、哪筆帳該結清。寫下來，挑一件當天就做。</p>
<p>二、整理財務。民間愛在這天「補財庫」，我們講實在的：整理錢包、盤點帳戶、把自動扣款與訂閱看一遍、訂一個存得下來的目標。這些做完，比任何儀式都更接近「財庫」。</p>
<p>三、重新開始。換新錢包、啟用新計劃、戒掉一個壞習慣——選在這天開始，是給自己一個好記的起點。想去天公廟參拜也可以，供品簡單就好：清茶與水果，稟告姓名、生辰、住址，誠心懺悔；各廟規定不同，以現場公告為準。</p>
<p>先講清楚，免得誤會：天赦日不是百無禁忌的萬能吉日，拜了不保證補財庫、不保證消災解厄，更不能取代醫療、法律與理財的專業安排。明知故犯、拜完照舊，日子再好也沒用。它的價值，是提醒你停下來、回頭看、重新開始。</p>
<h2>把六天跟你的節奏對照</h2>
<p>日子是大家共用的，你的節奏是你自己的。易問的<a href="/2027/lamp">線上點心燈</a>可以先替 2027 立一句心念、算出你最需要放慢的月份；想看整年十二個月的節奏，用 2027 流年命書免費預覽，輸入生日先看曲線。</p>
{CTA}
<h2 id="sec-faq">常見問題</h2>
{"".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in faqs)}
{DISCLAIMER}
{subnav("/2027/tianshe")}
</main>
"""
    return page_shell(
        "2027 天赦日六天日期：2/28、4/29、5/15、7/14、9/26、12/11｜易問 YIWEN64",
        "2027 年天赦日共有六天：2 月 28 日、4 月 29 日、5 月 15 日、7 月 14 日、9 月 26 日、12 月 11 日，附農曆日期與干支（春戊寅、夏甲午、秋戊申、冬甲子）。天赦日是什麼、適合拜拜補財庫嗎，易問白話講清楚，不保證補財庫，附點心燈與流年命書免費預覽。",
        "/2027/tianshe", body, faq_ld(faqs))

def main():
    os.makedirs("2027", exist_ok=True)
    open("2027/taisui.html", "w").write(taisui_page())
    open("2027/year-hexagram.html", "w").write(year_hexagram_page())
    open("2027/key-months.html", "w").write(quiz_page())
    open("2027/gift-card.html", "w").write(gift_page())
    open("2027/lamp.html", "w").write(lamp_page())
    open("2027/tianshe.html", "w").write(tianshe_page())
    sm = open("sitemap.xml").read()
    locs = re.findall(r"<loc>([^<]+)</loc>", sm)
    for u in ["https://yiwen64.com/2027/taisui",
              "https://yiwen64.com/2027/year-hexagram",
              "https://yiwen64.com/2027/key-months",
              "https://yiwen64.com/2027/gift-card",
              "https://yiwen64.com/2027/lamp",
              "https://yiwen64.com/2027/tianshe"]:
        if u not in locs:
            sm = sm.replace("</urlset>", f"<url><loc>{u}</loc></url>\n</urlset>")
    open("sitemap.xml", "w").write(sm)
    print(f"generated 2 pages, sitemap now {len(re.findall(r'<loc>', sm))} urls")
    return 0

if __name__ == "__main__":
    sys.exit(main())
