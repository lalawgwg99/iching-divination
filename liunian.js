/* 易問 2027 流年命書 liunian.js */
const API_BASE = "https://yiwen-api.taicalc.com";
const $ = id => document.getElementById(id);
/* 開發者模式：與首頁共用裝置鑰匙（?dev=<鑰匙> 開啟、?dev=off 關閉） */
(function devCapture() { try { const q = new URLSearchParams(location.search); const v = q.get("dev"); if (v === null) return;
  if (v === "off") localStorage.removeItem("yw-dev-key");
  else if (v.length >= 12 && v.length <= 80) localStorage.setItem("yw-dev-key", v);
  q.delete("dev"); const qs = q.toString();
  history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {} })();
function devKey() { try { return localStorage.getItem("yw-dev-key") || ""; } catch (e) { return ""; } }
function fetchTimeout(url, opts, ms) { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 15000);
  opts = Object.assign({}, opts || {}); const dk = devKey();
  if (dk && String(url).startsWith(API_BASE)) opts.headers = Object.assign({}, opts.headers || {}, { "X-Dev-Key": dk });
  return fetch(url, Object.assign(opts, { signal: ctl.signal })).finally(() => clearTimeout(t)); }
const dispName = n => n === "恒" ? "恆" : n;
const esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function credToken() { try { return localStorage.getItem("yiwen_cred_token") || ""; } catch (e) { return ""; } }
function authHeaders() { const h = { "Content-Type": "application/json" }; const t = credToken(); if (t) h["Authorization"] = "Bearer " + t; const dk = devKey(); if (dk) h["X-Dev-Key"] = dk; return h; }
let GUA = [], BH = {}, SYM = {}, DAILY_GUA = [];
let PRE = null, CRED = null, REPORT = null, REF_STATE = null;
function lnClientId() {
  let id = null; try { id = localStorage.getItem("yiwen_client_id"); } catch (e) {}
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : "c" + Date.now() + Math.random().toString(36).slice(2, 10)); try { localStorage.setItem("yiwen_client_id", id); } catch (e) {} }
  return id;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/*LN-ALGO-START*/
const LN_TRIBITS = { "乾": [1,1,1], "兌": [1,1,0], "離": [1,0,1], "震": [1,0,0], "巽": [0,1,1], "坎": [0,1,0], "艮": [0,0,1], "坤": [0,0,0]};
const LN_GUA_TRI = {"乾": ["乾", "乾"], "坤": ["坤", "坤"], "屯": ["坎", "震"], "蒙": ["艮", "坎"], "需": ["坎", "乾"], "訟": ["乾", "坎"], "師": ["坤", "坎"], "比": ["坎", "坤"], "小畜": ["巽", "乾"], "履": ["乾", "兌"], "泰": ["坤", "乾"], "否": ["乾", "坤"], "同人": ["乾", "離"], "大有": ["離", "乾"], "謙": ["坤", "艮"], "豫": ["震", "坤"], "隨": ["兌", "震"], "蠱": ["艮", "巽"], "臨": ["坤", "兌"], "觀": ["巽", "坤"], "噬嗑": ["離", "震"], "賁": ["艮", "離"], "剝": ["艮", "坤"], "復": ["坤", "震"], "无妄": ["乾", "震"], "大畜": ["艮", "乾"], "頤": ["艮", "震"], "大過": ["兌", "巽"], "坎": ["坎", "坎"], "離": ["離", "離"], "咸": ["兌", "艮"], "恒": ["震", "巽"], "遯": ["乾", "艮"], "大壯": ["震", "乾"], "晉": ["離", "坤"], "明夷": ["坤", "離"], "家人": ["巽", "離"], "睽": ["離", "兌"], "蹇": ["坎", "艮"], "解": ["震", "坎"], "損": ["艮", "兌"], "益": ["巽", "震"], "夬": ["兌", "乾"], "姤": ["乾", "巽"], "萃": ["兌", "坤"], "升": ["坤", "巽"], "困": ["兌", "坎"], "井": ["坎", "巽"], "革": ["兌", "離"], "鼎": ["離", "巽"], "震": ["震", "震"], "艮": ["艮", "艮"], "漸": ["巽", "艮"], "歸妹": ["震", "兌"], "豐": ["震", "離"], "旅": ["離", "艮"], "巽": ["巽", "巽"], "兌": ["兌", "兌"], "渙": ["巽", "坎"], "節": ["坎", "兌"], "中孚": ["巽", "兌"], "小過": ["震", "艮"], "既濟": ["坎", "離"], "未濟": ["離", "坎"]};
function lnBits(name) { const t = LN_GUA_TRI[name]; return [...LN_TRIBITS[t[1]],...LN_TRIBITS[t[0]]];}
function lnYang(name) { return lnBits(name).reduce((s, b) => s + b, 0);}
function lnGuaByBits(bits) {
const tri = b => ({ "111": "乾", "110": "兌", "101": "離", "100": "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤"})[b];
const lower = tri(bits.slice(0, 3).join("")), upper = tri(bits.slice(3, 6).join(""));
return DAILY_GUA.find(g => LN_GUA_TRI[g.name][0] === upper && LN_GUA_TRI[g.name][1] === lower);
}
function lnCompute(y, m, d) {
const seed = y * 10000 + m * 100 + d;
const ming = DAILY_GUA[Math.floor(mulberry32(seed)() * 64)];
const ag = 2027 - y;
const r = mulberry32(seed * 131 + ag);
const yearGua = DAILY_GUA[Math.floor(r() * 64)];
const movingCount = Math.floor(r() * 4);
const movingIdx = [];
while (movingIdx.length < movingCount) { const ix = Math.floor(r() * 6); if (!movingIdx.includes(ix)) movingIdx.push(ix);}
movingIdx.sort((a, b) => a - b);
const zhiBits = lnBits(yearGua.name).map((b, i) => movingIdx.includes(i)? 1 - b: b);
const zhiGua = movingCount? lnGuaByBits(zhiBits): yearGua;
const yearScore = Math.round(lnYang(yearGua.name) / 6 * 100);
const PHASE = m => m<=3 ? "元・開始" : m<=6 ? "亨・貫通" : m<=9 ? "利・收穫" : "貞・守成";
const months = [];
for (let mo = 1; mo <= 12; mo++) {
const rr = mulberry32(seed * 1009 + 2027 * 12 + mo);
const g = DAILY_GUA[Math.floor(rr() * 64)];
const raw = Math.round(lnYang(g.name) / 6 * 100);
months.push({ month: mo, g, score: Math.round(raw * 0.7 + yearScore * 0.3)});
}
const domains = ["career", "wealth", "love", "health"].map((k, i) => {
const v = mulberry32(seed * 77 + i * 131 + 2027)();
const base = 45 + Math.round(v * 45);
return { key: k, score: Math.round((base + yearScore) / 2)};
});
return { seed, age: ag, ming, yearGua, zhiGua, movingIdx, yearScore, months, domains};
}
/*LN-ALGO-END*/
const byName = n => GUA.find(g => g.name === n);
const bhOf = n => (BH[n] && BH[n].baihua) || "";
const qsOf = n => (BH[n] && BH[n].qishi) || "";
function guaImgHTML(n, name, small) {
  if (!n) return "";
  return `<img class="gua-img${small ? " small" : ""}" src="img/gua/${String(n).padStart(2, "0")}.webp" alt="${esc(name)}卦意象圖" loading="lazy">`;
}
function guaLinesHTML(name) {
  const bits = lnBits(name); let h = '<div class="gua-lines" aria-hidden="true">';
  for (let p = 0; p < 6; p++) h += `<i class="${bits[5 - p] ? "yang" : "yin"}"></i>`;
  return h + "</div>";
}
function scoreHint(s) { return s >= 70 ? "節奏偏順，適合主動推進。" : s >= 50 ? "穩中求進，按部就班最划算。" : "節奏偏守，先穩住基本盤。"; }
function toast(msg) { const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el); setTimeout(() => el.remove(), 3400); }
function copyText(txt, okMsg) {
  const done = () => toast(okMsg);
  const fallback = () => {
    try {
      const ta = document.createElement("textarea");
      ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      if (document.execCommand("copy")) { document.body.removeChild(ta); done(); }
      else { document.body.removeChild(ta); toast("請手動選取複製"); }
    } catch (e) { toast("請手動選取複製"); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(fallback);
  else fallback();
}

async function loadData() {
  const [g, b, s] = await Promise.all([
    fetchTimeout("data/gua.json").then(r => r.json()),
    fetchTimeout("data/baihua.json").then(r => r.json()).catch(() => ({})),
    fetchTimeout("data/gua_symbols.json").then(r => r.json()).catch(() => ({})),
  ]);
  GUA = g; BH = b; SYM = s; DAILY_GUA = GUA;
}
async function loadCred() {
  try { const r = await fetchTimeout(API_BASE + "/api/cred", { headers: authHeaders() }); const d = await r.json(); CRED = d.cred; }
  catch (e) { CRED = null; }
  renderCredState();
}
let TRIAL = false;
async function loadRef() {
  try {
    const r = await fetchTimeout(API_BASE + "/api/ref/init", {
      method: "POST", headers: authHeaders(),
      body: JSON.stringify({ client_id: lnClientId() })
    });
    const d = await r.json();
    const s = d && (d.status || d);
    if (d && d.ok && s && s.ref_code) {
      REF_STATE = s;
      try { localStorage.setItem("yiwen_ref_code", s.ref_code); } catch (e) {}
    }
  } catch (e) {}
  renderCredState();
  renderRefUnlock();
}
function renderRefUnlock() {
  const box = $("refUnlockBox");
  if (!box || !REF_STATE) return;
  if (TRIAL) {
    box.innerHTML = `<div class="ln-ref-eyebrow">試用期間</div>
    <h3 class="ln-ref-title">試用期直接免費生成；邀朋友，開賣後也免費</h3>
    <p class="ln-ref-desc">現在不用邀人，填好生日就能免費生成完整命書。邀朋友完成首次解卦，雙方各得 7 天進階版，正式開賣後也能免費生成命書 1 份。</p>
    <div class="ln-ref-acts"><button type="button" class="ln-ref-gold" id="lnRefCopyBtn">複製邀請連結（已邀 ${Math.min(REF_STATE.valid_count,5)}/5）</button></div>
    <div class="ln-ref-meta">你的邀請碼：<b style="color:#d9c9a3;letter-spacing:.14em;">${esc(REF_STATE.ref_code)}</b></div>`;
    box.style.display = "";
    const cb0 = $("lnRefCopyBtn");
    if (cb0) cb0.onclick = () => copyText(`https://yiwen64.com/?ref=${REF_STATE.ref_code}`, "已複製邀請連結");
    return;
  }
  const s = REF_STATE;
  const url = `https://yiwen64.com/?ref=${s.ref_code}`;
  const lineUrl = "https://line.me/R/msg/text/?" + encodeURIComponent(`我剛在易問看了 2027 流年命書預覽，送你一卦，一起看。完成首次解卦，你我都可免費解鎖 7 天進階版＋2027 完整流年命書：${url}`);
  const pct = Math.min(100, Math.round((s.valid_count / 5) * 100));
  const quotaNote = s.ln_left > 0
    ? `你目前已有 <b style="color:#f3ecdc;">${s.ln_left} 份</b> 贈友免費命書額度，填好生日預覽後可直接按上方「生成我的命書」。`
    : `分享專屬連結給 1 位朋友並完成首次解卦，你與朋友雙雙立即獲得 <b style="color:#f3ecdc;">2027 完整命書 1 份（定價 NT$399）＋7 天進階版</b>。`;
  box.innerHTML = `<div class="ln-ref-eyebrow">贈友一卦・0 元解鎖完整命書</div>
    <h3 class="ln-ref-title">不想等開賣？邀 1 位朋友問一卦，免費解鎖定價 NT$399 命書</h3>
    <p class="ln-ref-desc">${quotaNote}</p>
    <div class="ln-ref-bar"><i style="width:${pct}%"></i></div>
    <div class="ln-ref-acts">
      <button type="button" class="ln-ref-gold" id="lnRefCopyBtn">複製贈友連結（已邀 ${Math.min(s.valid_count,5)}/5）</button>
      <a class="ln-ref-ghost" href="${lineUrl}" target="_blank" rel="noopener">用 LINE 贈友一卦</a>
    </div>
    <div class="ln-ref-meta">你的邀請碼：<b style="color:#d9c9a3;letter-spacing:.14em;">${esc(s.ref_code)}</b>・1 人送 1 份命書＋7 天進階・3 人升級 3 份＋30 天・5 人創始席（未來收費時保留進階資格）。<a href="/account#refSec" style="color:#d9c9a3;margin-left:6px;">查看進度 →</a></div>`;
  box.style.display = "";
  const cb = $("lnRefCopyBtn");
  if (cb) cb.onclick = () => copyText(url, "已複製贈友連結，好友完成首卦雙方即解鎖命書");
}
function renderCredState() {
  const el = $("credState"); if (!el) return;
  if (CRED && CRED.type === "liunian2027") {
    el.textContent = CRED.uses_left > 0 ? "命書已開通：填好生日後，按下方「生成我的命書」即可。" : "命書已開通：按下方按鈕查看你的命書。";
    $("genBtn").disabled = !PRE;
  } else if (REF_STATE && REF_STATE.ln_left > 0) {
    el.textContent = `已透過「贈友一卦」解鎖 ${REF_STATE.ln_left} 份免費命書額度：填好生日完成預覽後，按下方按鈕即可生成。`;
    $("genBtn").disabled = !PRE;
  } else if (TRIAL) {
    el.textContent = "免費試用中，不用開通碼：填好生日後按下方按鈕即可生成。";
    $("genBtn").disabled = !PRE;
  } else {
    el.textContent = "尚未開通命書。可透過下方「贈友一卦」0 元解鎖，或付款取得開通碼。";
    $("genBtn").disabled = true;
  }
}
function applyTrialUI() {
  if (!TRIAL) return;
  const pl = document.querySelector(".price-line");
  if (pl) pl.innerHTML = `<span class="price-n">免費試用</span><span class="price-d">定價 NT$399，試用期間免費生成・完整正文約 3,000–4,000 字<br>同網路（IP）每日限 3 份・生成後保存連結長期有效<br>每月 1 日推播本月流月（生成後開啟提醒），命書跟著你走完 2027</span>`;
  const banner = $("trialBanner"); if (banner) banner.style.display = "none"; /* 試用說明已合併進 trustTrial，不再重複顯示 */
  const ts = $("trustSale"); if (ts) ts.style.display = "none";
  const tt = $("trustTrial"); if (tt) tt.style.display = "";
  const of = $("orderForm"); if (of) of.style.display = "none";
  const rl = document.querySelector('label[for="redeemInput"]'); if (rl) rl.style.display = "none";
  const ri = $("redeemInput"); if (ri) ri.style.display = "none";
  const rb = $("redeemBtn"); if (rb) rb.style.display = "none";
  const faq = $("faqPay");
  if (faq) faq.innerHTML = `<summary>試用期間要付費嗎？</summary><p>不用。命書定價 NT$399，試用期間免費生成完整命書，不用付款、不用開通碼，同網路（IP）每日最多 3 份。正式開賣後恢復定價，試用期生成的命書保存連結照常有效。</p>`;
  const sub = document.querySelector(".ln-sub"); if (sub) sub.textContent = "免費生成完整命書 →";
  const pb = $("pvGotoBuy");
  if (pb) pb.textContent = "免費生成我的 2027 完整命書 ↓";
  renderCredState();
  renderRefUnlock();
}
function doPreview(silent) {
  const v = $("birthDate").value;
  const msg = $("previewMsg");
  if (!v) { if (!silent) msg.textContent = "請先選你的生日"; return; }
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!(y >= 1900 && y <= 2026) || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) { if (!silent) msg.textContent = "生日不正確，請再檢查"; return; }
  msg.textContent = "";
  try { localStorage.setItem("yiwen_birth", v); } catch (e) {}
  PRE = { y, m, d, C: lnCompute(y, m, d) };
  renderPreview();
  if (!silent) {
    try { if (window.gtag) gtag("event", "liunian_preview"); } catch (e) {}
    fetchTimeout(API_BASE + "/api/liunian/preview-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
  }
  renderCredState();
  if (!silent) $("previewBox").scrollIntoView({ behavior: "smooth", block: "start" });
}
function curveSVG(months) {
  const W = 640, H = 150, pl = 8, pr = 8, pt = 16, pb = 24;
  const px = i => pl + i / 11 * (W - pl - pr);
  const py = s => pt + (100 - s) / 100 * (H - pt - pb);
  const pts = months.map((mo, i) => `${px(i).toFixed(1)},${py(mo.score).toFixed(1)}`).join(" ");
  let dots = "";
  const hi = Math.max(...months.map(mo => mo.score)), lo = Math.min(...months.map(mo => mo.score));
  months.forEach((mo, i) => { const col = mo.score === hi ? "#e8c87a" : mo.score === lo ? "#c0392b" : "#d9c9a3"; dots += `<circle cx="${px(i).toFixed(1)}" cy="${py(mo.score).toFixed(1)}" r="${mo.score === hi || mo.score === lo ? 4.6 : 3.2}" fill="${col}"/><text x="${px(i).toFixed(1)}" y="${H - 6}" font-size="11" fill="rgba(243,236,220,.72)" text-anchor="middle">${mo.month}月</text>`; });
  const refs = [25, 50, 75].map(v => `<line x1="${pl}" y1="${py(v).toFixed(1)}" x2="${W - pr}" y2="${py(v).toFixed(1)}" stroke="rgba(217,201,163,.16)" stroke-width="1"/>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2027 十二個月運勢曲線" style="width:100%;height:auto;display:block;">${refs}<polyline points="${pts}" fill="none" stroke="#d9c9a3" stroke-width="2.4" stroke-linejoin="round"/>${dots}</svg>`;
}
function renderPreview() {
  const C = PRE.C;
  const sortedM = [...C.months].sort((a, b) => b.score - a.score);
  const hiM = sortedM[0], loM = sortedM[11];
  const DOM_LBL = { career: "事業", wealth: "財運", love: "感情", health: "健康" };
  const minDom = [...C.domains].sort((a, b) => a.score - b.score)[0];
  const domBars = C.domains.map(d => {
    const isLow = d.key === minDom.key;
    return `<div class="pv-dom"><div class="pv-dom-top"><span>${DOM_LBL[d.key]}${isLow ? ' <span class="trial-tag" style="margin-left:6px;">今年最需留意</span>' : ""}</span><b>${d.score}</b></div><div class="pv-dom-bar"><i class="${isLow ? "low" : ""}" style="width:${d.score}%"></i></div></div>`;
  }).join("");
  const rows = C.months.map((mo, i) => {
    if (i === 0) return `<div class="mrow open"><div class="mrow-h"><span>${mo.month} 月・${PHASE(mo.month)}</span><span class="mgua">第${mo.g.n}卦・${dispName(mo.g.name)} ${esc(SYM[mo.g.name] || "")}</span><span class="mscore">${mo.score}</span></div>
      <p class="mtrial"><span class="trial-tag">試閱</span>${esc(mo.g.guaci)}<br>${esc(bhOf(mo.g.name))} ${esc(qsOf(mo.g.name))}<br>${scoreHint(mo.score)}完整命書會把這個月寫成一段專屬解讀，並給出「宜／忌」各一項。</p></div>`;
    return `<div class="mrow"><div class="mrow-h"><span>${mo.month} 月・${PHASE(mo.month)}</span><span class="mgua">第${mo.g.n}卦・${dispName(mo.g.name)} ${esc(SYM[mo.g.name] || "")}</span><span class="mscore">${mo.score}</span></div><p class="mlock">逐月解讀與宜忌，解鎖全文後揭曉。</p></div>`;
  }).join("");
  const ctaLabel = TRIAL ? "免費生成我的 2027 完整命書 ↓" : "解鎖完整命書（NT$399・看 12 個月詳解與行動計劃）↓";
  $("previewBox").innerHTML = `
    <h3 class="pv-h">你的免費預覽</h3>
    <div class="pv-grid">
      <div><div class="pv-label">命卦</div>${guaLinesHTML(C.ming.name)}<div class="pv-name">第${C.ming.n}卦・${dispName(C.ming.name)}</div>${guaImgHTML(C.ming.n, C.ming.name, true)}<p>${esc(C.ming.guaci)}<br>${esc(bhOf(C.ming.name))}</p></div>
      <div><div class="pv-label">2027 流年卦</div>${guaLinesHTML(C.yearGua.name)}<div class="pv-name">第${C.yearGua.n}卦・${dispName(C.yearGua.name)}</div><p>${esc(C.yearGua.guaci)}<br>${esc(bhOf(C.yearGua.name))}</p></div>
    </div>
    <div class="pv-score"><span class="pv-score-n">${C.yearScore}</span><span>2027 全年運勢指標（滿分 100，本站算法）<br>${scoreHint(C.yearScore)}</span></div>
    <div class="hint">假設：以你的生日起命卦與 2027 流年卦，指標看流年卦陽爻多寡，逐月再混入流月卦。同一生日永遠同一組，是節奏參考，不是吉凶分數。</div>
    <div class="pv-hooks">
      <div><div class="pv-hook-tag">全年推進窗口（高點）</div><div class="pv-hook-val">${hiM.month} 月・${dispName(hiM.g.name)}卦（${hiM.score} 分）</div><div class="hint">完整命書詳解本月該如何出手</div></div>
      <div><div class="pv-hook-tag">全年防雷守成（低谷）</div><div class="pv-hook-val low">${loM.month} 月・${dispName(loM.g.name)}卦（${loM.score} 分）</div><div class="hint">完整命書詳解本月該避開什麼</div></div>
    </div>
    <div class="pv-label" style="margin-top:18px;">2027 十二個月運勢曲線</div>
      <div class="hint">逐月節奏照元亨利貞四階段走：1–3 月元・開始，4–6 月亨・貫通，7–9 月利・收穫，10–12 月貞・守成。講的是節奏，不是吉凶。</div>
    ${curveSVG(C.months)}
    <div class="pv-doms"><div class="pv-label">2027 四面向指標預覽（專屬解讀於完整命書解鎖）</div><div class="hint">分數越高，2027 那一面向節奏越順；最低的那一面向，就是今年最該先穩住的。</div>${domBars}</div>
    <div class="mrows">${rows}</div>
    <div class="pv-sample">
      <h3>完整命書長這樣（範例節錄）</h3>
      <p class="hint">約 3,000–4,000 字・相當於 8–10 頁 A4 排版・可一鍵存 PDF。以下節錄自公開樣張（虛構生辰 1990-01-15）：</p>
      <p><strong>命卦人物</strong>——「屯」是草木破土而出前的狀態，所以屯卦底色的人，很少是一上場就光鮮亮麗的類型，反而是把泥土撥開、替自己打地基的開荒者。</p>
      <p><strong>2027 總論</strong>——這一年是「從單打獨鬥轉向借力整合」的關鍵年份：先拿出讓人信服的成果，再推動改變。</p>
      <p><strong>1 月・大有（68）</strong>——開年拿到全年高點，適合主動提出關鍵提案；宜主動提案並分享功勞，忌剛開年就過度承諾。</p>
      <p class="hint"><a href="/sample" style="display:inline-flex;align-items:center;min-height:44px;">看完整命書樣張 →</a></p>
    </div>
    <div class="pv-fit">
      <div><h4>適合誰</h4><p>2027 有轉職、創業、買房、感情抉擇，想先看清哪幾個月該衝、哪幾個月該守的人。</p></div>
      <div class="no"><h4>不適合誰</h4><p>想聽鐵口直斷「必發財／必分手」，或要投資買賣點位的人——這本命書不給這些。</p></div>
    </div>
    <p class="pv-assure">先免費看預覽，確認節奏與寫法合你再決定。<br>一次買斷不續訂，未生成前全額退費。</p>
    <button class="btn full" type="button" id="pvGotoBuy">${ctaLabel}</button>`;
  $("previewBox").style.display = "block";
  const pb = $("pvGotoBuy");
  if (pb) pb.onclick = () => { const b = $("buySec"); if (b) b.scrollIntoView({ behavior: "smooth", block: "start" }); };
}
/* ---------- 下單（沿用 payinfo/order） ---------- */
let __payinfo = null;
async function loadPayinfo() {
  if (__payinfo) return __payinfo;
  try { const r = await fetchTimeout(API_BASE + "/api/payinfo"); if (!r.ok) throw new Error("payinfo"); __payinfo = await r.json(); }
  catch (e) { __payinfo = null; }
  return __payinfo;
}
async function initOrder() {
  const pi = await loadPayinfo();
  if (!pi) {
    const sk = $("paySkeleton"); if (sk) sk.textContent = "連線不穩，付款方式暫時載入不了。免費預覽照常可用，請稍後重新整理再看開通方式。";
    const cs = $("credState"); if (cs && !CRED) cs.textContent = "連線不穩，暫時確認不了開通狀態；免費預覽照常可用。";
    return;
  }
  TRIAL = !!pi.trial;
  if (TRIAL) { applyTrialUI(); return; }
  const of = $("orderForm"); if (of) of.style.display = "";
  const sk2 = $("paySkeleton"); if (sk2) sk2.style.display = "none";
  const vn = $("verifyNote"); if (vn) vn.textContent = pi.verify_note ? "⏳ " + pi.verify_note : "";
  const box = $("payMethods"); const methods = [];
  if (pi.bank && pi.bank.enabled) methods.push("bank");
  if (pi.linepay && pi.linepay.enabled) methods.push("linepay");
  if (!methods.length) { box.innerHTML = '<span class="hint">我們尚未開通線上付款，請直接聯絡我們。</span>'; return; }
  box.innerHTML = methods.map((mm, i) => `<label class="pm${i === 0 ? " on" : ""}" data-m="${mm}"><input type="radio" name="pm" value="${mm}" ${i === 0 ? "checked" : ""}><span>${mm === "bank" ? "銀行轉帳" : "LINE Pay"}</span></label>`).join("");
  const render = () => {
    const sel = document.querySelector('input[name="pm"]:checked'); const mm = sel ? sel.value : methods[0];
    box.querySelectorAll(".pm").forEach(l => l.classList.toggle("on", l.dataset.m === mm));
    const det = $("payDetail");
    if (mm === "bank") {
      det.innerHTML = `<p class="hint">轉帳帳號：<b>${esc(pi.bank.account)}</b><br><button type="button" class="copy-inline" id="copyPayBtn">複製轉帳帳號</button><br>金額 NT$399。轉帳完成後填帳號末五碼：</p><input id="ordLast5" placeholder="5 位數字" maxlength="5" inputmode="numeric" autocomplete="off">`;
      const cb = $("copyPayBtn");
      if (cb) cb.onclick = () => copyText(pi.bank.account, "已複製轉帳帳號");
    } else {
      det.innerHTML = `<p class="hint">${pi.linepay.code ? `打開 LINE → 錢包 → LINE Pay → 掃描，輸入轉帳代碼：<b>${esc(pi.linepay.code)}</b><br><button type="button" class="copy-inline" id="copyPayBtn">複製轉帳代碼</button>` : "請向我們索取 LINE Pay 轉帳代碼"}${pi.linepay.name ? `<br>收款人：${esc(pi.linepay.name)}` : ""}<br>金額 NT$399。轉帳完成後填你的 LINE 顯示名稱：</p><input id="ordPayRef" placeholder="例如：陳小明" maxlength="40" autocomplete="off">`;
      const cb = $("copyPayBtn");
      if (cb && pi.linepay.code) cb.onclick = () => copyText(pi.linepay.code, "已複製轉帳代碼");
    }
  };
  box.querySelectorAll('input[name="pm"]').forEach(r => r.addEventListener("change", render));
  render();
}
async function submitOrder() {
  const msg = $("orderMsg");
  const name = $("ordName").value.trim(), contact = $("ordContact").value.trim();
  const sel = document.querySelector('input[name="pm"]:checked');
  const pay_method = sel ? sel.value : "bank";
  const last5 = pay_method === "bank" && $("ordLast5") ? $("ordLast5").value.replace(/\D/g, "") : "";
  const pay_ref = pay_method === "linepay" && $("ordPayRef") ? $("ordPayRef").value.trim() : "";
  if (!name) { msg.textContent = "請填你的名字"; return; }
  if (!contact) { msg.textContent = "請填聯絡方式"; return; }
  if (pay_method === "bank" && last5.length !== 5) { msg.textContent = "末五碼要是 5 位數字"; return; }
  if (pay_method === "linepay" && !pay_ref) { msg.textContent = "請填你的 LINE 顯示名稱"; return; }
  msg.textContent = "送出中…";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetchTimeout(API_BASE + "/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buyer_name: name, contact, type: "liunian2027", pay_method, last5, pay_ref }) });
      const d = await r.json();
      if (d.ok) {
        $("orderForm").innerHTML = `<div class="order-done">${d.duplicate ? "這筆訂單之前已送出，不用重複付款" : "訂單已送出"}<div class="order-no">訂單編號 #${d.order_no || ""}</div><p class="hint">我們確認收到 NT$399 後，會把命書開通連結傳給你（${esc(contact)}）。${__payinfo.verify_note ? "<br>⏳ " + esc(__payinfo.verify_note) : ""}</p></div>`;
        return;
      }
      msg.textContent = d.error === "too_many" ? "送出太多次，請 10 分鐘後再試" : "送出失敗，請再試一次";
      return;
    } catch (e) { if (i < 2) await new Promise(r => setTimeout(r, 1200)); }
  }
  msg.textContent = "連線失敗，請檢查網路後再試一次";
}
/* ---------- 兌換與生成 ---------- */
async function doRedeem(codeInput) {
  const msg = $("redeemMsg");
  const code = (codeInput || $("redeemInput").value).trim();
  if (!code) { msg.textContent = "請輸入開通碼（付款後我們給你的開通代碼）"; return; }
  msg.textContent = "驗證中…";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetchTimeout(API_BASE + "/redeem", { method: "POST", headers: authHeaders(), body: JSON.stringify({ code }) });
      const d = await r.json();
      if (d.ok) {
        try { localStorage.setItem("yiwen_cred_token", d.token); } catch (e) {}
        await loadCred();
        if (d.type === "liunian2027") { msg.textContent = ""; toast("命書開通成功！填好生日就能生成"); }
        else msg.textContent = "這組碼開通的是問事權益，不是命書。命書需要專用開通碼。";
        return;
      }
      msg.textContent = d.error === "invalid_hint" ? d.hint : d.error === "too_many" ? "嘗試太多次，請 10 分鐘後再試" : "開通碼無效、已用過或已過期，請檢查";
      return;
    } catch (e) { if (i < 2) await new Promise(r => setTimeout(r, 1200)); }
  }
  msg.textContent = "連線失敗，請檢查網路後再試一次";
}
async function doGenerate() {
  const msg = $("genMsg");
  if (!PRE) { msg.textContent = "請先完成免費預覽（填生日）"; return; }
  const C = PRE.C;
  const yg = byName(C.yearGua.name);
  const moving = C.movingIdx.map(ix => ({ label: yg.yao[ix].label, text: yg.yao[ix].text }));
  const focus = (document.querySelector('input[name="focus"]:checked') || {}).value || "all";
  const payload = {
    y: PRE.y, m: PRE.m, d: PRE.d, focus, name: $("titleName").value.trim(),
    client_id: lnClientId(),
    texts: {
      ming: { n: C.ming.n, name: C.ming.name, baihua: bhOf(C.ming.name) },
      year: { n: C.yearGua.n, name: C.yearGua.name, baihua: bhOf(C.yearGua.name) },
      zhi: { n: C.zhiGua.n, name: C.zhiGua.name, baihua: bhOf(C.zhiGua.name) },
      moving,
      months: C.months.map(mo => ({ month: mo.month, n: mo.g.n, name: mo.g.name, baihua: bhOf(mo.g.name) })),
    },
  };
  $("genBtn").disabled = true;
  const _stages = ["正在排你的命卦與流年卦…", "正在寫命卦人物與 2027 總論…", "正在逐月寫 12 個月的節奏與宜忌…", "正在整理關鍵月份行動計劃…", "快好了，正在做最後檢查…"];
  let _si = 0;
  msg.textContent = _stages[0] + "（約 2–3 分鐘，請不要關閉頁面）";
  const _stageTimer = setInterval(() => { _si = Math.min(_si + 1, _stages.length - 1); msg.textContent = _stages[_si] + "（約 2–3 分鐘，請不要關閉頁面）"; }, 30000);
  try {
    const r = await fetchTimeout(API_BASE + "/api/liunian/generate", { method: "POST", headers: authHeaders(), body: JSON.stringify(payload) }, 240000);
    clearInterval(_stageTimer);
    const d = await r.json();
    if (d.ok) {
      if (d.reused) toast("這份命書之前已生成，直接打開給你，不會重複扣次數");
      REPORT = d;
      history.replaceState(null, "", location.pathname + "?report=" + d.report_id);
      renderReport(d.content, d.report_id);
      msg.textContent = "";
      await loadCred();
      await loadRef();
      return;
    }
    msg.textContent = d.message || ((d.error === "trial_limit" || d.error === "trial_global_limit") ? "今天的免費試用名額已用完，明天再來。" : d.error === "need_liunian_cred" ? "尚未開通命書，請先購買或輸入開通碼（付款後我們給你的開通代碼）" : (d.error === "busy" || r.status === 429) ? "現在人多，請稍後再試" : "生成失敗，請再試一次");
  } catch (e) { clearInterval(_stageTimer); msg.textContent = "連線失敗或等太久，請再試一次（不會扣次數）"; }
  $("genBtn").disabled = false;
}
function lnCurrentMonth() {
  const tw = new Date(Date.now() + 8 * 3600 * 1000);
  return tw.getUTCFullYear() === 2027 ? tw.getUTCMonth() + 1 : 1;
}
function renderReport(c, id) {
  const curM = lnCurrentMonth();
  const domRows = c.domains.map(x => `<div class="dom-row"><div class="dom-h"><span>${esc(x.label)}</span><span class="dom-score">${x.score}</span></div><p>${esc(x.text)}</p></div>`).join("");
  const mRows = c.months.map(mo => `<div class="rm-row${mo.month === curM ? " cur" : ""}" id="month-${mo.month}"><div class="rm-h"><span>${mo.month} 月・${PHASE(mo.month)}${mo.month === curM ? ' <span class="cur-tag">本月</span>' : ""}</span><span class="mgua">第${mo.n}卦・${mo.name} ${esc(SYM[mo.name] || "")}</span><span class="mscore">${mo.score}</span></div><p class="rm-gua">${esc(mo.guaci)}</p><p>${esc(mo.text)}</p><p class="rm-yiji">宜：${esc(mo.yi)}　忌：${esc(mo.ji)}</p></div>`).join("");
  const acts = (c.actions || []).map(a => `<div class="act-row"><div class="act-h">${a.month} 月・${esc(a.title)}</div><p>${esc(a.text)}</p></div>`).join("");
  const mv = c.moving && c.moving.length ? `<p class="hint">流年變爻：${c.moving.map(x => `${esc(x.label)}「${esc(x.text)}」`).join("；")}，之卦為第${c.zhi_gua.n}卦・${c.zhi_gua.name}。</p>` : `<p class="hint">2027 流年卦無變爻，格局偏向守成延續。</p>`;
  $("reportBox").innerHTML = `
    <div class="report-head"><div class="pv-label">易問・2027 流年易經命書</div>
    <h3>${c.title_name ? esc(c.title_name) + "的" : ""}2027 流年命書</h3>
    <p class="hint">2027 年 ${c.age} 歲・命卦第${c.ming.n}卦 ${c.ming.name}・流年卦第${c.year_gua.n}卦 ${c.year_gua.name}・全年運勢指標 ${c.year_gua.score}</p></div>
    <h4>一、命卦人物</h4>${guaLinesHTML(c.ming.name)}<p class="rm-gua">${esc(c.ming.guaci)}</p>${guaImgHTML(c.ming.n, c.ming.name)}<p>${esc(c.ming.text)}</p>
    <h4>二、2027 總論</h4>${guaLinesHTML(c.year_gua.name)}<p class="rm-gua">${esc(c.year_gua.guaci)}</p>${mv}${guaImgHTML(c.year_gua.n, c.year_gua.name)}<p>${esc(c.year_gua.text)}</p>
    <h4>三、四面向</h4>${domRows}
    <h4>四、逐月詳解</h4>${mRows}
    <h4>五、關鍵月份行動計劃</h4>${acts}
    <div class="closing">「${esc(c.closing)}」</div>
    <p class="hint">本命書由 AI 依《周易》卦象生成，僅供參考與決策反思，不構成醫療、法律或投資建議。保存連結：<span class="report-link">${location.origin}/liunian?report=${id}</span></p>
    <div class="report-tools"><button class="btn" onclick="window.print()">列印／存成 PDF</button><button class="btn ghost" id="copyLinkBtn">複製保存連結</button></div>
    <nav class="next-steps" aria-label="下一步"><button type="button" id="lnShareBtn">分享命書頁給朋友 →</button><a href="/daily?utm_source=liunian&amp;utm_medium=next_step&amp;utm_campaign=report_result">看今日每日一卦 →</a><a href="/?utm_source=liunian&amp;utm_medium=next_step&amp;utm_campaign=report_result">有事想問，回首頁起一卦 →</a></nav>
    <div id="lnPushBox" class="ln-push"></div>`;
  $("reportBox").style.display = "block";
  const cb = $("copyLinkBtn");
  if (cb) cb.addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.origin + "/liunian?report=" + id); toast("保存連結已複製"); } catch (e) { toast("複製失敗，請手動複製網址"); } });
  const sb = $("lnShareBtn");
  if (sb) sb.addEventListener("click", async () => {
    const url = location.origin + "/liunian?utm_source=share&utm_medium=next_step&utm_campaign=liunian_page";
    try { if (window.gtag) gtag("event", "share_card_click", { source: "liunian_page" }); } catch (e) {}
    try {
      if (navigator.share) await navigator.share({ title: "易問・2027 流年命書", text: "2027 流年命書，免費預覽先看。", url });
      else { await navigator.clipboard.writeText(url); toast("命書頁連結已複製"); }
    } catch (e) { if (e && e.name !== "AbortError") toast("分享失敗，請手動複製網址"); }
  });
  initLnPush(id);
  const hashM = location.hash.match(/^#month-(\d{1,2})$/);
  const target = hashM ? document.getElementById("month-" + hashM[1]) : null;
  if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
  else $("reportBox").scrollIntoView({ behavior: "smooth", block: "start" });
}
/* ---------- 流月推播訂閱（Wave 2） ---------- */
const LN_VAPID_PUB = "BBAhtLkok76TNAkf4jHKlC3oGjwqRneEIc4iybyMWfJdIf34Mlckhi3E6AdWlm6AeFUvq4Z7OHdtOQFTliX3MIQ";
function lnB64ToU8(s) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
async function initLnPush(reportId) {
  const box = $("lnPushBox"); if (!box) return;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || (isIOS && !standalone)) {
    box.innerHTML = `<p class="hint">每月提醒：iPhone 請先將本站加入主畫面，再開啟提醒。加入後每月 1 日早上會推播本月流月卦象與宜忌。</p>`;
    return;
  }
  let reg;
  try { reg = await navigator.serviceWorker.register("/sw.js"); } catch (e) { box.innerHTML = `<p class="hint">此瀏覽器暫不支援推播提醒。</p>`; return; }
  const render = async () => {
    let sub = null;
    try { sub = await reg.pushManager.getSubscription(); } catch (e) {}
    const bound = sub && localStorage.getItem("ln_push_report") === reportId;
    if (bound) {
      box.innerHTML = `<p class="hint">每月流月提醒已開啟：每月 1 日早上推播本月流月，點開直達命書當月段落。</p><button class="btn ghost" id="lnPushOff">關閉每月提醒</button>`;
      $("lnPushOff").addEventListener("click", async () => {
        try {
          await fetchTimeout(API_BASE + "/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
          await sub.unsubscribe(); localStorage.removeItem("ln_push_report");
          toast("已關閉每月提醒"); render();
        } catch (e) { toast("關閉失敗，請再試一次"); }
      });
    } else {
      box.innerHTML = `<p class="hint">開啟每月流月提醒：每月 1 日早上推播本月流月卦象與宜忌，點開直達命書當月段落，不用自己記得回來看。</p><button class="btn" id="lnPushOn">開啟每月流月提醒</button>`;
      $("lnPushOn").addEventListener("click", async () => {
        try {
          const perm = await Notification.requestPermission();
          if (perm !== "granted") { toast("需要允許通知才能開啟提醒"); return; }
          const s = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: lnB64ToU8(LN_VAPID_PUB) });
          const j = s.toJSON();
          const r = await fetchTimeout(API_BASE + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, report_id: reportId }) });
          if (!r.ok) throw new Error("srv");
          localStorage.setItem("ln_push_report", reportId);
          toast("已開啟！每月 1 日推播本月流月"); render();
        } catch (e) { toast("開啟失敗，請再試一次"); }
      });
    }
  };
  render();
}
async function loadReport(id) {
  try {
    const r = await fetchTimeout(API_BASE + "/api/liunian/report?id=" + encodeURIComponent(id));
    const d = await r.json();
    if (d.ok) { REPORT = d; renderReport(d.content, d.report_id); return true; }
  } catch (e) {}
  return false;
}
/* 手機鐵律第1條：命書頁 sticky 分段導覽 */
function initSecNav() {
  const nav = document.getElementById("lnNav");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a")];
  links.forEach(a => a.addEventListener("click", (e) => {
    e.preventDefault();
    const t = document.getElementById(a.dataset.sec);
    if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  const secs = ["lnToc", "lnPreview", "buySec", "lnFaq"]
    .map(id => document.getElementById(id)).filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle("on", a.dataset.sec === en.target.id));
    });
  }, { rootMargin: "-70px 0px -60% 0px" });
  secs.forEach(s => io.observe(s));
}
async function init() {
  await loadData();
  await loadCred();
  loadRef();
  initOrder();
  initSecNav();
  $("previewBtn").addEventListener("click", () => doPreview(false));
  $("waitlistBtn").addEventListener("click", submitWaitlist);
  $("orderBtn").addEventListener("click", submitOrder);
  $("redeemBtn").addEventListener("click", () => doRedeem());
  $("genBtn").addEventListener("click", doGenerate);
  const q = new URLSearchParams(location.search);
  if (q.get("report")) await loadReport(q.get("report"));
  else {
    try {
      const savedBirth = localStorage.getItem("yiwen_birth");
      if (savedBirth && /^\d{4}-\d{2}-\d{2}$/.test(savedBirth)) {
        $("birthDate").value = savedBirth;
        doPreview(true);
      }
    } catch (e) {}
  }
  if (q.get("code")) { $("redeemInput").value = q.get("code"); await doRedeem(q.get("code")); history.replaceState(null, "", location.pathname); }
}

async function submitWaitlist() {
  const email = $("waitlistEmail").value.trim();
  const msg = $("waitlistMsg");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "email 格式看起來不對，再檢查一下。"; return; }
  $("waitlistBtn").disabled = true;
  try {
    const r = await fetchTimeout(API_BASE + "/api/liunian/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) {
      msg.textContent = d.already ? "這個 email 已經登記過了，開賣時會通知你。" : "已登記，正式開賣時會寄信通知你。";
      try { if (window.gtag) gtag("event", "waitlist_signup"); } catch (e) {}
    } else {
      msg.textContent = d.message || "登記失敗，請稍後再試。";
      $("waitlistBtn").disabled = false;
    }
  } catch (e) {
    msg.textContent = "連線失敗，請稍後再試。";
    $("waitlistBtn").disabled = false;
  }
}
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", init);
