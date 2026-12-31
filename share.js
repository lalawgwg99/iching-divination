// 分享這一頁：系統分享，沒支援就複製連結。連結帶 UTM，GA 記 share_card_click。
(function () {
  var path = location.pathname.replace(/\.html$/, "");
  var seg = path.split("/").filter(Boolean);
  var campaign = seg[0] || "home";
  var source = campaign + "_page";
  var en = (document.documentElement.lang || "").indexOf("en") === 0;
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "share-page-btn";
  btn.textContent = en ? "Share this page" : "分享這一頁";
  btn.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;margin:28px 0 4px;padding:12px 22px;background:transparent;color:var(--brand,#2e7d6b);border:1px solid var(--line,#ccc);border-radius:6px;font-size:15px;font-family:inherit;cursor:pointer";
  var main = document.querySelector("main");
  if (main) main.appendChild(btn);
  else document.body.appendChild(btn);
  btn.onclick = function () {
    if (window.gtag) gtag("event", "share_card_click", { source: source });
    var url = "https://yiwen64.com" + path + "?utm_source=share&utm_medium=card&utm_campaign=" + campaign;
    var title = document.title.split("｜")[0];
    var text = title + " " + url;
    if (navigator.share) { navigator.share({ title: title, text: text }).catch(function () {}); }
    else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = en ? "Link copied" : "已複製連結";
      });
    }
  };
})();
