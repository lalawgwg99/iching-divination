/* 每日一卦專頁 /daily（2026-12-25）
   算法與 app.js glGuaForDate 完全一致：seed=YYYYMMDD（Asia/Taipei）、
   mulberry32(seed*7919) 取卦、再取今日之爻。全站同一卦，不可改。 */
(function () {
  "use strict";
  var SLUGS = ["01-qian","02-kun","03-zhun","04-meng","05-xu","06-song","07-shi","08-bi","09-xiaoxu","10-lu","11-tai","12-pi","13-tongren","14-dayou","15-qian2","16-yu","17-sui","18-gu","19-lin","20-guan","21-shike","22-bi2","23-bo","24-fu","25-wuwang","26-daxu","27-yi2","28-daguo","29-kan","30-li","31-xian","32-heng","33-dun","34-dazhuang","35-jin","36-mingyi","37-jiaren","38-kui","39-jian2","40-jie","41-sun","42-yi3","43-guai","44-gou","45-cui","46-sheng","47-kun2","48-jing","49-ge","50-ding","51-zhen","52-gen","53-jian3","54-guimei","55-feng","56-lu2","57-xun","58-dui","59-huan","60-jie2","61-zhongfu","62-xiaoguo","63-jiji","64-weiji"];
  var TRI = { "乾":[1,1,1], "兌":[1,1,0], "離":[1,0,1], "震":[1,0,0], "巽":[0,1,1], "坎":[0,1,0], "艮":[0,0,1], "坤":[0,0,0] };
  var DISP = { "无妄":"無妄", "恒":"恆" };
  function disp(n) { return DISP[n] || n; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function twParts(d) {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
    var o = {};
    p.forEach(function (x) { o[x.type] = +x.value; });
    return { y: o.year, m: o.month, d: o.day };
  }
  function guaFor(y, m, d, GUA) {
    var seed = y * 10000 + m * 100 + d;
    var r = mulberry32(seed * 7919);
    var g = GUA[Math.floor(r() * 64)];
    var mv = Math.floor(r() * 6);
    return { g: g, mv: mv, seed: seed };
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]; }); }
  var WD = ["日","一","二","三","四","五","六"];
  function weekdayOf(y, m, d) { return WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }

  Promise.all([
    fetch("/data/gua.json").then(function (r) { return r.json(); }),
    fetch("/data/baihua.json").then(function (r) { return r.json(); })
  ]).then(function (res) {
    var GUA = res[0], BH = res[1];
    var t = twParts(new Date());
    var today = guaFor(t.y, t.m, t.d, GUA);
    var g = today.g, name = disp(g.name);
    var bh = BH[g.name] || {};
    document.getElementById("dailyDate").textContent =
      t.y + " 年 " + t.m + " 月 " + t.d + " 日・星期" + weekdayOf(t.y, t.m, t.d) + "・今日一卦";
    document.getElementById("dailyName").innerHTML =
      esc(name) + "卦<small>第 " + g.n + " 卦・" + esc(g.lower_trigram) + "下" + esc(g.upper_trigram) + "上</small>";
    var bits = TRI[g.lower_trigram].concat(TRI[g.upper_trigram]);
    var lines = "";
    for (var i = 5; i >= 0; i--) {
      lines += '<div class="' + (i === today.mv ? "mv" : "") + '">' +
        (bits[i] ? "<span></span>" : "<span></span><span></span>") + "</div>";
    }
    document.getElementById("dailyLines").innerHTML = lines;
    document.getElementById("dailyBaihua").textContent = bh.baihua || "";
    document.getElementById("dailyGuaci").innerHTML = "卦辭原文：<b>" + esc(g.guaci) + "</b>";
    var yao = g.yao[today.mv];
    document.getElementById("dailyNote").innerHTML =
      "<b>今日提醒</b>　" + esc(bh.qishi || "") +
      "<br><b>今日之爻</b>　" + esc(yao.label) + "「" + esc(yao.text) + "」";
    var link = document.getElementById("dailyGuaLink");
    link.href = "/gua/" + SLUGS[g.n - 1];
    link.textContent = "看" + name + "卦全文 →";
    document.title = "每日一卦｜" + t.m + "/" + t.d + " " + name + "卦・今天的易經卦象與白話提醒｜易問 YIWEN64";
    if (window.GuaYin) {
      window.GuaYin.mount(document.getElementById("guayinDaily"), {
        bits: bits,
        moving: [0,1,2,3,4,5].map(function (i) { return i === today.mv; }),
        name: name, n: g.n, variant: "daily"
      });
    }
    var shareBtn = document.getElementById("dailyPageShare");
    if (shareBtn) shareBtn.onclick = function () {
      if (window.gtag) gtag("event", "share_card_click", { source: "daily_page" });
      var text = "我今天在易問看到每日一卦・" + name + "卦。出門前看一眼，今天適合快還是慢：https://yiwen64.com/daily?utm_source=share&utm_medium=card&utm_campaign=daily_page";
      if (navigator.share) { navigator.share({ title: "每日一卦・" + name + "卦", text: text }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function () { shareBtn.textContent = "已複製，貼給朋友吧"; }); }
    };
    var hist = "";
    for (var k = 1; k <= 14; k++) {
      var dt = new Date(Date.UTC(t.y, t.m - 1, t.d - k));
      var y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
      var h = guaFor(y, m, d, GUA).g;
      hist += '<a href="/gua/' + SLUGS[h.n - 1] + '"><span class="hd">' + m + " 月 " + d + " 日・週" + weekdayOf(y, m, d) +
        '</span><span class="hn">' + esc(disp(h.name)) + '卦</span><span class="hg">第 ' + h.n + " 卦 →</span></a>";
    }
    document.getElementById("dailyHist").innerHTML = hist;
  }).catch(function () {
    document.getElementById("dailyName").textContent = "今日一卦";
    document.getElementById("dailyBaihua").textContent = "卦象載入失敗，請重新整理，或回首頁看每日一卦。";
  });
})();
