/* 易問 app.js */
const API_BASE = "https://yiwen-api.taicalc.com";
/* GA4 事件（G-1T4PRD48L1）：gtag 未載入時靜默略過 */
function gaEvent(name, params) { try { if (window.gtag) gtag("event", name, params || {}); } catch (e) {} }
document.addEventListener("click", (e) => {
  const g = e.target.closest && e.target.closest("[data-ga-event]");
  if (g) gaEvent(g.dataset.gaEvent, { source: g.dataset.gaSource || "" });
  const a = e.target.closest && e.target.closest('a[href*="taicalc.com"]');
  if (a && !a.href.includes("yiwen64.com")) gaEvent("crosslink_taicalc_click", { link_url: a.href });
});
// 2026-10-11 兌換碼制：憑證走 Authorization Bearer，不再依賴 cookie
//（iPhone Safari 擋跨站 credentials:include 會導致請求直接失敗）
function credToken() { try { return localStorage.getItem("yiwen_cred_token") || ""; } catch (e) { return ""; } }
/* 開發者模式（2026-12-23）：專屬連結 ?dev=<鑰匙> 開啟存裝置，?dev=off 關閉。
   鑰匙只存在裝置 localStorage，請求帶 X-Dev-Key 由後端驗證；頁面不公開寫法。 */
(function devCapture() {
  try {
    const q = new URLSearchParams(location.search);
    const v = q.get("dev");
    if (v === null) return;
    if (v === "off") localStorage.removeItem("yw-dev-key");
    else if (v.length >= 12 && v.length <= 80) localStorage.setItem("yw-dev-key", v);
    q.delete("dev");
    const qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  } catch (e) {}
})();
function devKey() { try { return localStorage.getItem("yw-dev-key") || ""; } catch (e) { return ""; } }
function isDevMode() { return !!devKey(); }
function authHeaders() {
  const h = { "Content-Type": "application/json" };
  const t = credToken();
  if (t) h["Authorization"] = "Bearer " + t;
  const dk = devKey();
  if (dk) h["X-Dev-Key"] = dk;
  return h;
}
/* AI fetch 逾時：請求掛住不回來時中止，進失敗/fallback UI，不無限卡 */
function fetchTimeout(url, opts, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms || 15000);
  opts = Object.assign({}, opts || {});
  const dk = devKey();
  if (dk && String(url).startsWith(API_BASE)) {
    opts.headers = Object.assign({}, opts.headers || {}, { "X-Dev-Key": dk });
  }
  return fetch(url, Object.assign(opts, { signal: ctl.signal })).finally(() => clearTimeout(t));
}
const TESTING_UNLIMITED = false; // 2026-10-11 兌換碼試點：關閉無限免費
let GUA = [], SYM = {}, BH = {};
let cur = null;
let ME = null;
async function loadMe() {
  try {
    const r = await fetchTimeout(API_BASE + "/api/me", { credentials: "include" });
    ME = await r.json();
  } catch (e) { ME = { loggedIn: false }; }
  renderAuth(); renderQuota();
  if (ME && ME.loggedIn) { syncHistory(); }
}
function renderAuth() {
  // 2026-11-26 先開放：密碼入口整顆拿掉（兌換碼制程式保留在檔內，翻回來就能用）
  const box = $("authBox");
  if (box) box.innerHTML = "";
}
/* ---------- 兌換碼（2026-10-11 Phase 0） ---------- */
let CRED = null;   // {type, uses_left, expires_at} | null
let FREE_LEFT = 3;
async function loadCred() {
  try {
    const r = await fetchTimeout(API_BASE + "/api/cred", { headers: authHeaders() });
    const d = await r.json();
    CRED = d.cred; FREE_LEFT = d.freeLeft;
  } catch (e) { CRED = null; }
  renderQuota();
}
async function doRedeem(codeInput) {
  const inp = $("redeemInput"), msg = $("redeemMsg");
  const code = (codeInput || (inp ? inp.value : "")).trim();
  const setMsg = t => { if (msg) msg.textContent = t; };
  if (!code) { setMsg("請輸入開通碼（付款後我們給你的開通代碼）"); return; }
  setMsg("驗證中…");
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetchTimeout(API_BASE + "/redeem", { method: "POST",
        headers: authHeaders(), body: JSON.stringify({ code }) });
      const d = await r.json();
      if (d.ok) {
        try { localStorage.setItem("yiwen_cred_token", d.token); } catch (e) {}
        setMsg("");
        if (inp) inp.value = "";
        await loadCred();
        toast(d.type === "liunian2027" ? "命書開通成功！到命書頁填生日就能生成" : "開通成功！權益已入帳");
        return;
      }
      setMsg(d.error === "invalid_hint" ? d.hint
        : d.error === "too_many" ? "嘗試太多次，請 10 分鐘後再試"
        : "開通碼無效、已用過或已過期，請檢查");
      return;
    } catch (e) { if (i < 2) await new Promise(r => setTimeout(r, 1200)); }
  }
  setMsg("連線失敗，請檢查網路後再試一次");
}
function openRedeem() {
  const p = $("authPanel");
  if (p) { p.classList.add("open"); const i = $("redeemInput"); if (i) i.focus(); }
  else { const t = $("authToggle"); if (t) t.click(); }
}
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
} // {ben, zhi, yaos:[{type,label,moving}], movingIdx:[], question, method}

const $ = id => document.getElementById(id);

async function load() {
const [g, s, b, ge] = await Promise.all([
fetchTimeout("data/gua.json").then(r => r.json()),
fetchTimeout("data/gua_symbols.json").then(r => r.json()),
fetchTimeout("data/baihua.json").then(r => r.json()).catch(() => ({})),
(typeof LANG !== "undefined" && LANG === "en") ? fetchTimeout("data/gua_en.json").then(r => r.json()).catch(() => []) : Promise.resolve([]),
]);
GUA = g; SYM = s; BH = b; GUA_EN = {}; (ge || []).forEach(x => GUA_EN[x.n] = x);
buildPick(); renderHist();
applyGuaParam();
if (typeof qijuInit === "function") qijuInit(); renderQuota(); renderDaily(); renderGuali(); renderDiscCenter();
const _due = getHist().filter(x => rvStageOf(x, Date.now())).length;
if (_due > 0) setTimeout(() => toast(`有 ${_due} 筆占問可以驗卦回訪了`), 2600);
const yr = $("year"); if (yr) yr.textContent = new Date().getFullYear();
const _codeQ = new URLSearchParams(location.search).get("code");
if (_codeQ) { await doRedeem(_codeQ); const _p = new URLSearchParams(location.search); _p.delete("code"); const _qs = _p.toString(); history.replaceState(null, "", location.pathname + (_qs ? "?" + _qs : "") + location.hash); }
}
const byName = n => GUA.find(g => g.name === n);
const symOf = n => SYM[n] || "";
let GUA_EN = {};
const isEN = () => (typeof LANG !== "undefined" && LANG === "en");
const bhOf = n => (BH[n]? BH[n].baihua: "");
const plainEnOf = g => (g && GUA_EN[g.n] ? GUA_EN[g.n].plain_en : "");
const qsOf = n => (BH[n]? BH[n].qishi: "");

/* ---------- 起卦 ---------- */
const TRILBL = {乾:"乾 ☰",兌:"兌 ☱",離:"離 ☲",震:"震 ☳",巽:"巽 ☴",坎:"坎 ☵",艮:"艮 ☶",坤:"坤 ☷"};

// coin: 每爻擲三枚， 字=3 / 花=2 ； 6老陰(變) 7少陽 8少陰 9老陽(變)
function coinToss() {
const faces = [0, 0, 0].map(() => Math.random() < 0.5 ? 3 : 2);
return { v: faces[0] + faces[1] + faces[2], faces }; // 6,7,8,9
}
/* 銅錢音效（WebAudio 合成，無需音檔） */
let _AC = null;
function clink(delay) {
if (window.__ywMuted) return;
try {
_AC = _AC || new (window.AudioContext || window.webkitAudioContext)();
if (_AC.state === "suspended") _AC.resume();
const t = _AC.currentTime + (delay || 0);
const o = _AC.createOscillator(), g = _AC.createGain();
o.type = "triangle"; o.frequency.value = 2600 + Math.random() * 900;
g.gain.setValueAtTime(0.0001, t);
g.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
o.connect(g); g.connect(_AC.destination);
o.start(t); o.stop(t + 0.25);
} catch (e) {}
}
function labelOf(yang, i) {
const p = ["初", "二", "三", "四", "五", "上"][i];
return p + (yang? "九": "六");
}
function findGua(yaos) {
// yaos: bottom-up [{yang}]
const bits = yaos.map(y => y.yang? "1": "0");
const tri = b => ({ "111": "乾", "110": "兌", "101": "離", "100": "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤"})[b];
const lower = tri(bits.slice(0, 3).join(""));
const upper = tri(bits.slice(3, 6).join(""));
return GUA.find(g => g.lower_trigram === lower && g.upper_trigram === upper);
}
const TRIBITS = {乾:[1,1,1],兌:[1,1,0],離:[1,0,1],震:[1,0,0],巽:[0,1,1],坎:[0,1,0],艮:[0,0,1],坤:[0,0,0]};
function yaoBitsOf(name) {
const g = byName(name);
return [...TRIBITS[g.lower_trigram], ...TRIBITS[g.upper_trigram]];
}
function guaLinesHTML(name, movingIdx, mini) {
const bits = yaoBitsOf(name);
let h = `<div class="gua-lines${mini ? " mini" : ""}">`;
for (let p = 0; p < 6; p++) {
const bi = 5 - p;
const mv = movingIdx && movingIdx.indexOf(bi) >= 0;
h += `<i class="${bits[bi] ? "yang" : "yin"}${mv ? " mv" : ""}"></i>`;
}
return h + "</div>";
}

let mode = "coin";
/* 物象取象庫（依《說卦傳》八卦取象，節錄常見物象） */
const WX_ITEMS = [
{ label: "天・晴空", tri: "乾" }, { label: "馬", tri: "乾" }, { label: "父親・長者", tri: "乾" }, { label: "金屬・圓物", tri: "乾" },
{ label: "湖澤・水窪", tri: "兌" }, { label: "羊", tri: "兌" }, { label: "少女", tri: "兌" }, { label: "口・說話聲", tri: "兌" },
{ label: "火・燈光", tri: "離" }, { label: "太陽", tri: "離" }, { label: "閃電", tri: "離" }, { label: "中女", tri: "離" },
{ label: "雷聲", tri: "震" }, { label: "龍・蛇", tri: "震" }, { label: "長男", tri: "震" }, { label: "腳・足音", tri: "震" },
{ label: "風", tri: "巽" }, { label: "樹木・花草", tri: "巽" }, { label: "長女", tri: "巽" }, { label: "雞・鳥", tri: "巽" },
{ label: "雨・流水", tri: "坎" }, { label: "月亮", tri: "坎" }, { label: "豬", tri: "坎" }, { label: "中男", tri: "坎" },
{ label: "山・石頭", tri: "艮" }, { label: "狗", tri: "艮" }, { label: "少男", tri: "艮" }, { label: "手", tri: "艮" },
{ label: "大地・田野", tri: "坤" }, { label: "牛", tri: "坤" }, { label: "母親", tri: "坤" }, { label: "布・衣物", tri: "坤" },
];
const WX_DIRS = [
{ label: "西北", tri: "乾" }, { label: "西", tri: "兌" }, { label: "南", tri: "離" }, { label: "東", tri: "震" },
{ label: "東南", tri: "巽" }, { label: "北", tri: "坎" }, { label: "東北", tri: "艮" }, { label: "西南", tri: "坤" },
];
let wxPick = null, wxDir = null;
let STROKES = null;
async function loadStrokes() {
if (STROKES) return STROKES;
try { const r = await fetchTimeout("data/strokes.json"); STROKES = await r.json(); } catch (e) { STROKES = {}; }
return STROKES;
}
$("modes").addEventListener("click", e => {
const b = e.target.closest("button"); if (!b) return;
if (b.id === "modeBird") { switchTab("qian"); return; }
mode = b.dataset.m;
document.querySelectorAll("#modes button").forEach(x => x.classList.toggle("on", x === b));
renderModeExtra();
});
function renderModeExtra() {
const MODE_DESC = {
coin: "心裡有事，讓機率決定卦象——最傳統的問法。傳統以三枚錢幣擲六次成卦，此處以數位隨機模擬，誠心則靈。",
time: "用現在的時間起卦，適合隨手一問，不用錢幣。",
number: "梅花易數數字起卦：憑直覺報兩個數，第一數定上卦、第二數定下卦，兩數和定動爻。算式會攤開給你看。",
cezi: "梅花易數測字起卦：寫下你心中浮現的一個字，以筆畫數起卦（筆畫依 Unicode Unihan 資料庫）。查不到筆畫的字會請你改用數字起卦。",
wuxiang: "梅花易數物象起卦：選一個你剛才注意到或心中浮現的物象（取象依《說卦傳》），再選它所在的方位，時辰定動爻。",
pick: "不問事，直接查卦：當易經辭典用，看某卦的卦辭、爻辭與白話。"
};
const ex = $("modeExtra");
let h = `<div class="hint" style="margin-bottom:10px;">${MODE_DESC[mode]}</div>`;
if (mode === "time") {
const d = new Date();
h += `<div class="hint">將以現在時間起卦：${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}時</div>`;
} else if (mode === "number") {
h += `<div class="mode-inputs"><input id="numA" inputmode="numeric" placeholder="第一個數（如 7）"><input id="numB" inputmode="numeric" placeholder="第二個數（如 12）"></div>`;
} else if (mode === "cezi") {
h += `<div class="mode-inputs"><input id="ceziChar" maxlength="4" placeholder="心中浮現的一個字（如 德）"></div><div class="hint" id="ceziHint" style="margin-top:8px;"></div>`;
} else if (mode === "wuxiang") {
wxPick = null; wxDir = null;
h += `<div class="hint" style="margin-bottom:4px;">第一步・選物象</div><div class="wx-grid" id="wxGrid">` +
  WX_ITEMS.map((it, i) => `<button data-i="${i}">${it.label}</button>`).join("") + `</div>` +
  `<div class="hint" style="margin:12px 0 4px;">第二步・選方位</div><div class="wx-dir" id="wxDir">` +
  WX_DIRS.map((d, i) => `<button data-i="${i}">${d.label}</button>`).join("") + `</div>`;
} else if (mode === "pick") {
pickUpper = null; pickLower = null;
h += `<div id="pickGrids"></div>`;
}
ex.innerHTML = h;
if (mode === "pick") renderPickGrids();
if (mode === "wuxiang") {
$("wxGrid").addEventListener("click", e => {
const b = e.target.closest("button"); if (!b) return;
wxPick = WX_ITEMS[parseInt(b.dataset.i)];
document.querySelectorAll("#wxGrid button").forEach(x => x.classList.toggle("on", x === b));
});
$("wxDir").addEventListener("click", e => {
const b = e.target.closest("button"); if (!b) return;
wxDir = WX_DIRS[parseInt(b.dataset.i)];
document.querySelectorAll("#wxDir button").forEach(x => x.classList.toggle("on", x === b));
});
}
if (mode === "cezi") {
$("ceziChar").addEventListener("input", async e => {
const ch = [...e.target.value.trim()][0] || "";
const hint = $("ceziHint");
if (!ch) { hint.textContent = ""; return; }
const st = await loadStrokes();
hint.textContent = st[ch] ? `「${ch}」筆畫 ${st[ch]}（Unihan 資料庫）` : `查不到「${ch}」的筆畫資料，請換個字，或改用數字起卦。`;
});
}
$("goDivine").textContent = mode === "pick" ? "查 卦" : "立即起卦";
$("q").placeholder = mode === "pick" ? "查卦不用寫問題，直接選卦即可（也可以寫下想了解的角度）" : "把你心裡的事寫下來，越具體越好。例如：我該不該接下這個新專案？";
}
function buildPick() { renderModeExtra();}
/* SEO 卦頁入口：?gua=N 直達查卦典預選該卦（須在 GUA 載入後執行，load() 內呼叫） */
function applyGuaParam() {
  const m = location.search.match(/[?&]gua=(\d{1,2})/);
  if (!m) return;
  const g = GUA.find(x => x.n === parseInt(m[1]));
  if (!g) return;
  mode = "pick";
  document.querySelectorAll("#modes button").forEach(x => x.classList.toggle("on", x.dataset.m === "pick"));
  renderModeExtra();
  pickUpper = g.upper_trigram; pickLower = g.lower_trigram;
  renderPickGrids();
}
const TRI_SYM = {乾:"☰",兌:"☱",離:"☲",震:"☳",巽:"☴",坎:"☵",艮:"☶",坤:"☷"};
const TRIS = ["乾","兌","離","震","巽","坎","艮","坤"];
let pickUpper = null, pickLower = null;
function triGridHTML(sel, step) {
return `<div class="tri-grid">` + TRIS.map(t =>
`<button class="tri-cell${sel === t ? " on" : ""}" data-tri="${t}" data-step="${step}"><span class="ts">${TRI_SYM[t]}</span><span class="tn">${t}</span></button>`).join("") + `</div>`;
}
function renderPickGrids() {
const w = $("pickGrids"); if (!w) return;
let h = `<div class="hint" style="margin-bottom:6px;">第一步・選上卦</div>` + triGridHTML(pickUpper, "up");
if (pickUpper) {
h += `<div class="hint" style="margin:10px 0 6px;">上卦已定：${pickUpper}${TRI_SYM[pickUpper]}・<a href="#" id="pickReset" style="color:var(--cinnabar);">重選</a></div>`;
h += `<div class="reveal"><div class="hint" style="margin-bottom:6px;">第二步・選下卦</div>` + triGridHTML(pickLower, "lo") + `</div>`;
}
w.innerHTML = h;
w.querySelectorAll(".tri-cell").forEach(b => b.onclick = () => {
if (b.dataset.step === "up") { pickUpper = b.dataset.tri; pickLower = null; }
else pickLower = b.dataset.tri;
renderPickGrids();
});
const rs = $("pickReset");
if (rs) rs.onclick = e => { e.preventDefault(); pickUpper = null; pickLower = null; renderPickGrids(); };
}
function pickedGua() {
if (!pickUpper || !pickLower) return null;
return GUA.find(g => g.upper_trigram === pickUpper && g.lower_trigram === pickLower) || null;
}

async function doDivine() {
$("followWrap").style.display = "none";
let q = $("q").value.trim();
if (!q) {
if (mode === "pick") { const pg = pickedGua(); if (!pg) { toast("請先選上卦、下卦"); return; } q = `我想了解「${pg.name}」卦`; }
else { toast("請先寫下你想問的事"); $("q").focus(); return;}
}
let yaos;
let castFormula = "";
let castAnim = null;
const triBitsAll = { 乾: [1,1,1], 兌: [1,1,0], 離: [1,0,1], 震: [1,0,0], 巽: [0,1,1], 坎: [0,1,0], 艮: [0,0,1], 坤: [0,0,0]};
const yaosFromTri = (upN, loN, mvIdx) => [...triBitsAll[loN], ...triBitsAll[upN]].map((b, i) => ({ yang: !!b, moving: i === mvIdx, label: labelOf(!!b, i) }));
if (mode === "coin") {
yaos = []; for (let i = 0; i < 6; i++) { const { v, faces } = coinToss(); const yg = (v === 7 || v === 9); yaos.push({yang: yg, moving: (v === 6 || v === 9), label: labelOf(yg, i), faces});}
} else if (mode === "time") {
const d = new Date();
const up = (d.getFullYear() + d.getMonth() + 1 + d.getDate()) % 8;
const lo = (d.getFullYear() + d.getMonth() + 1 + d.getDate() + d.getHours()) % 8;
const mv = (d.getFullYear() + d.getMonth() + 1 + d.getDate() + d.getHours()) % 6;
    const mvIdx = mv === 0 ? 5 : mv - 1; // 餘 0 為上爻
const names = ["坤", "乾", "兌", "離", "震", "巽", "坎", "艮"]; // 餘數對應
const upN = names[up], loN = names[lo];
yaos = yaosFromTri(upN, loN, mvIdx);
castAnim = {type:"time", main:`${d.getMonth()+1}月${d.getDate()}日`, sub:`${d.getHours()}時`, chips:[`上卦餘 ${up} → <b>${upN} ${TRI_SYM[upN]}</b>`,`下卦餘 ${lo} → <b>${loN} ${TRI_SYM[loN]}</b>`,`動爻 → <b>第 ${mvIdx+1} 爻</b>`]};
castFormula = `時間起卦（本站簡化法，以西曆年月日與時數計）：上卦 (${d.getFullYear()}+${d.getMonth() + 1}+${d.getDate()})÷8 餘 ${up}→${upN}；下卦再加 ${d.getHours()} 時 ÷8 餘 ${lo}→${loN}；動爻 ÷6 餘 ${mv}→第 ${mvIdx + 1} 爻。`;
} else if (mode === "number") {
const a = parseInt(($("numA").value || "").replace(/\D/g, ""), 10);
const b = parseInt(($("numB").value || "").replace(/\D/g, ""), 10);
if (!a || !b) { toast("請報兩個數（正整數）"); return; }
const upN = DC_XIAN[a % 8 || 8], loN = DC_XIAN[b % 8 || 8];
const mv = (a + b) % 6 || 6;
yaos = yaosFromTri(upN, loN, mv - 1);
castAnim = {type:"number", a, b, chips:[`${a}÷8 餘 ${a%8||8} → 上卦 <b>${upN} ${TRI_SYM[upN]}</b>`,`${b}÷8 餘 ${b%8||8} → 下卦 <b>${loN} ${TRI_SYM[loN]}</b>`,`(${a}+${b})÷6 餘 ${mv} → <b>第 ${mv} 爻</b>`]};
castFormula = `數字起卦（梅花易數）：上卦 ${a}÷8 餘 ${a % 8 || 8}→${upN}；下卦 ${b}÷8 餘 ${b % 8 || 8}→${loN}；動爻 (${a}+${b})÷6 餘 ${mv}→第 ${mv} 爻。先天數：乾1 兌2 離3 震4 巽5 坎6 艮7 坤8。`;
} else if (mode === "cezi") {
const chars = [...($("ceziChar").value || "").trim()].filter(c => c.trim());
if (!chars.length) { toast("請寫下心中浮現的一個字"); return; }
const st = await loadStrokes();
const missing = chars.filter(c => !st[c]);
if (missing.length) { toast(`查不到「${missing[0]}」的筆畫資料（Unihan），請換個字，或改用數字起卦。`); return; }
let upN, loN, mv, fdesc;
if (chars.length >= 2) {
const s1 = st[chars[0]], s2 = st[chars[1]];
upN = DC_XIAN[s1 % 8 || 8]; loN = DC_XIAN[s2 % 8 || 8]; mv = (s1 + s2) % 6 || 6;
fdesc = `前字「${chars[0]}」${s1} 畫÷8 餘 ${s1 % 8 || 8}→上卦${upN}；後字「${chars[1]}」${s2} 畫÷8 餘 ${s2 % 8 || 8}→下卦${loN}；動爻 (${s1}+${s2})÷6 餘 ${mv}`;
} else {
const s = st[chars[0]];
upN = DC_XIAN[Math.ceil(s / 2) % 8 || 8]; loN = DC_XIAN[Math.floor(s / 2) % 8 || 8]; mv = s % 6 || 6;
fdesc = `「${chars[0]}」${s} 畫：上卦 ${Math.ceil(s / 2)}÷8 餘 ${Math.ceil(s / 2) % 8 || 8}→${upN}；下卦 ${Math.floor(s / 2)}÷8 餘 ${Math.floor(s / 2) % 8 || 8}→${loN}；動爻 ${s}÷6 餘 ${mv}`;
}
yaos = yaosFromTri(upN, loN, mv - 1);
castAnim = {type:"cezi", chars, strokes:chars.map(c=>st[c]), upN, loN, mv, chips:[`上卦 <b>${upN} ${TRI_SYM[upN]}</b>`,`下卦 <b>${loN} ${TRI_SYM[loN]}</b>`,`動爻 → <b>第 ${mv} 爻</b>`]};
castFormula = `測字起卦（梅花易數，筆畫依 Unicode Unihan 資料庫 kTotalStrokes）：${fdesc}→第 ${mv} 爻。先天數：乾1 兌2 離3 震4 巽5 坎6 艮7 坤8。`;
} else if (mode === "wuxiang") {
if (!wxPick || !wxDir) { toast("請先選物象與方位"); return; }
const hour = new Date().getHours();
const dz = Math.floor(((hour + 1) % 24) / 2) + 1; // 地支序：子1…亥12
const DZ = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const mv = dz % 6 || 6;
yaos = yaosFromTri(wxPick.tri, wxDir.tri, mv - 1);
castAnim = {type:"wuxiang", item:wxPick.label, dir:wxDir.label, chips:[`物象 → 上卦 <b>${wxPick.tri} ${TRI_SYM[wxPick.tri]}</b>`,`方位 → 下卦 <b>${wxDir.tri} ${TRI_SYM[wxDir.tri]}</b>`,`${DZ[dz-1]}時 → <b>第 ${mv} 爻</b>`]};
castFormula = `物象起卦（本站融合算法）：物象「${wxPick.label}」依《說卦傳》屬${wxPick.tri}→上卦；方位「${wxDir.label}」依後天八卦方位屬${wxDir.tri}→下卦；動爻以${DZ[dz - 1]}時（地支序 ${dz}）÷6 餘 ${mv}→第 ${mv} 爻。`;
} else {
const g = pickedGua();
if (!g) { toast("請先選上卦、下卦"); return; }
const name = g.name;
const triBits = { 乾: [1,1,1], 兌: [1,1,0], 離: [1,0,1], 震: [1,0,0], 巽: [0,1,1], 坎: [0,1,0], 艮: [0,0,1], 坤: [0,0,0]};
const bits = [...triBits[g.lower_trigram],...triBits[g.upper_trigram]];
yaos = bits.map((b, i) => ({ yang:!!b, moving: false, label: labelOf(!!b, i)}));
}
const ben = findGua(yaos);
const zhiYaos = yaos.map(y => y.moving? {...y, yang:!y.yang, moving: false}: y);
const zhi = findGua(zhiYaos);
cur = { ben, zhi, yaos, zhiYaos, question: q, method: mode, at: Date.now(), formula: castFormula };
gaEvent("divine_complete", { method: mode }); /* 只送測法名，不送問題內容 */
  try { const ax = $("arcanaXlink"); if (ax && q) ax.href = "https://arcana.yiwen64.com/?utm_source=yiwen&utm_medium=sister&utm_campaign=result_card&q=" + encodeURIComponent(q.slice(0,200)); } catch(e){}
const btn = $("goDivine"); const btnTxt = btn.textContent;
btn.disabled = true; btn.textContent = "觀變中…";
showEl($("guaCard")); showEl($("aiCard"));
$("aiOut").innerHTML = `<div class="ai-guide">卦象已定，靜心觀卦。<br>想聽白話解讀，請按「白話解卦」。</div>`;
$("shareBtn").disabled = true;
$("askAgain").style.display = "none";
renderGuaHead();
$("yaoLines").innerHTML = "";
for (let gi = 0; gi < 6; gi++) {
$("yaoLines").insertAdjacentHTML("beforeend", `<div class="yao ghost"><div class="yao-top"><span class="lbl">　</span><div class="bar"><i></i></div></div></div>`);
}
saveHist();
$("guaCard").scrollIntoView({ behavior: "smooth"});
let _i = 0;
const tick = () => {
if (_i < 6) {
const gh = $("yaoLines").querySelector(".yao.ghost");
if (gh) gh.remove();
$("yaoLines").insertAdjacentHTML("beforeend", yaoHTML(cur.yaos[_i], _i));
_i++; setTimeout(tick, 450);
} else {
renderGuaRest();
btn.disabled = false; btn.textContent = btnTxt;
}
};

/* 各測法起卦動畫：報數滾動定格／測字逐畫描繪拆解／時間浮現／物象羅盤 */
function castStageAnim(anim){
  const st=$("castStage"); if(!st||!anim) return Promise.resolve();
  const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
  st.style.display="";
  const chipsHTML=`<div class="cast-chips">${anim.chips.map(c=>`<span class="cast-chip">${c}</span>`).join("")}</div>`;
  const showChips=(gap)=>{ const cs=[...st.querySelectorAll(".cast-chip")];
    cs.forEach((c,i)=>setTimeout(()=>{ c.classList.add("in"); if(window.ywSound&&i===cs.length-1)ywSound.wood(); }, i*gap)); };
  if (RM){ st.innerHTML=`<div class="cast-chips">${anim.chips.map(c=>`<span class="cast-chip in">${c}</span>`).join("")}</div>`;
    return new Promise(r=>setTimeout(()=>{st.style.display="none";st.innerHTML="";r();},700)); }
  return new Promise(done=>{
    const finish=(ms)=>setTimeout(()=>{ st.style.display="none"; st.innerHTML=""; done(); },ms);
    if (anim.type==="number"){
      st.innerHTML=`<div class="cast-main"><div class="cast-num" id="cnA">·<small>第一數・上卦</small></div><div class="cast-plus">＋</div><div class="cast-num" id="cnB">·<small>第二數・下卦</small></div></div>${chipsHTML}`;
      const roll=(el,target,dur)=>new Promise(res=>{ const T0=performance.now();
        const step=now=>{ const k=Math.min(1,(now-T0)/dur);
          if(k<1){ el.firstChild.textContent=Math.floor(Math.random()*90)+1;
            setTimeout(()=>requestAnimationFrame(step), 34+k*k*130); }
          else { el.firstChild.textContent=target; el.classList.add("settled"); qianClink(60); res(); } };
        requestAnimationFrame(step); });
      roll($("cnA"),anim.a,780).then(()=>roll($("cnB"),anim.b,780))
        .then(()=>{ showChips(340); finish(1500); });
    } else if (anim.type==="cezi"){
      const two=anim.chars.length>=2;
      st.innerHTML=`<div class="cast-main">${anim.chars.slice(0,2).map((c,i)=>
        `<div><div class="cast-char"><span class="ghost">${c}</span><span class="ink" id="ci${i}">${c}</span></div>
         <div class="cast-count" id="cc${i}">筆畫 0</div></div>`).join("")}</div>
        <div class="cast-split" id="castSplit"></div>${chipsHTML}`;
      const draw=(i)=>new Promise(res=>{ const n=anim.strokes[i], ink=$("ci"+i), cnt=$("cc"+i);
        let k=0; const iv=setInterval(()=>{ k++;
          ink.style.clipPath=`inset(0 0 ${Math.max(0,100-k/n*100)}% 0)`;
          cnt.textContent=`筆畫 ${k} / ${n}`; if(k%3===0)qianClink(34);
          if(k>=n){ clearInterval(iv); res(); } }, Math.max(46,Math.min(120,1050/n))); });
      (async()=>{ await draw(0); if(two)await draw(1);
        const sp=$("castSplit");
        if(two){ sp.innerHTML=`<div class="cast-half pop"><b>${anim.strokes[0]}</b><small>前字・上卦</small></div><div class="cast-half pop"><b>${anim.strokes[1]}</b><small>後字・下卦</small></div>`; }
        else { const n=anim.strokes[0];
          sp.innerHTML=`<div class="cast-half pop"><b>${Math.ceil(n/2)}</b><small>上半・上卦</small></div><div class="cast-half pop"><b>${Math.floor(n/2)}</b><small>下半・下卦</small></div>`; }
        if(window.ywSound)ywSound.wood();
        setTimeout(()=>{ showChips(340); finish(1600); },520);
      })();
    } else if (anim.type==="wuxiang"){
      const deg={"北":180,"東北":225,"東":270,"東南":315,"南":0,"西南":45,"西":90,"西北":135}[anim.dir]||0;
      st.innerHTML=`<div class="cast-main"><div class="cast-num" style="font-size:40px">${anim.item}<small>物象</small></div>
        <div class="cast-compass"><span style="left:50%;top:5px;transform:translateX(-50%)">北</span><span style="left:50%;bottom:5px;transform:translateX(-50%)">南</span><span style="left:7px;top:50%;transform:translateY(-50%)">西</span><span style="right:7px;top:50%;transform:translateY(-50%)">東</span><i id="castNeedle"></i></div>
        <div class="cast-num" style="font-size:40px">${anim.dir}<small>方位</small></div></div>${chipsHTML}`;
      requestAnimationFrame(()=>{ const nd=$("castNeedle");
        nd.style.transform=`rotate(${deg+360}deg)`; });
      setTimeout(()=>qianClink(70),1050);
      setTimeout(()=>{ showChips(340); finish(1600); },1150);
    } else { /* time */
      st.innerHTML=`<div class="cast-main"><div class="cast-num" style="font-size:46px">${anim.main}<small>${anim.sub}・以時起卦</small></div></div>${chipsHTML}`;
      st.querySelector(".cast-num").classList.add("settled"); qianClink(55);
      setTimeout(()=>{ showChips(380); finish(1700); },650);
    }
  });
}

/* 擲錢幣儀式：每爻三枚銅錢物理拋落（拋物線＋自旋衰減＋落定彈跳＋影子），逐爻成卦 */
const NUM = ["一", "二", "三", "四", "五", "六"];
function coinLandClink(v){ /* 落地聲：力道隨撞擊速度 */
  if (window.__ywMuted) return;
  try{ _AC=_AC||new (window.AudioContext||window.webkitAudioContext)();
    if(_AC.state==="suspended")_AC.resume();
    const t=_AC.currentTime, o=_AC.createOscillator(), g=_AC.createGain();
    o.type="triangle"; o.frequency.value=2400+Math.random()*1100;
    const vol=Math.min(.30,.06+v*.00045);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.01);
    g.gain.exponentialRampToValueAtTime(.0001,t+.24);
    o.connect(g); g.connect(_AC.destination); o.start(t); o.stop(t+.27);
  }catch(e){}
}
function coinPhysics(st, faces){
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wraps=[...st.querySelectorAll(".coin-wrap")];
  const C=wraps.map((w,i)=>{ const f=faces[i];
    const turns=3+Math.floor(Math.random()*2);           /* 3-4 圈 */
    return { el:w.querySelector(".coin"), sh:w.querySelector(".coin-shadow"),
      delay:i*95, h:0, vy:0, landed:0, final:(f===3?0:180)+turns*360,
      x:(Math.random()*10-5), rz:(Math.random()*14-7), rzv:0, spin0:0 }; });
  if (RM){ C.forEach(c=>{ c.el.style.transform=`rotateY(${c.final}deg)`; });
    return new Promise(r=>setTimeout(r,380)); }
  return new Promise(done=>{
    const T0=performance.now(); let last=T0;
    const G=2600; /* px/s^2 重力 */
    function frame(now){
      const t=now-T0; let dt=Math.min(.033,(now-last)/1000); last=now;
      let allDone=true;
      C.forEach(c=>{
        const lt=(t-c.delay)/1000;
        if (lt<0){ allDone=false; return; }
        if (!c.launched){ c.launched=true; c.vy=-(740+Math.random()*110); c.h=0; }
        if (c.landed<3){
          c.vy+=G*dt; c.h-=c.vy*dt;
          if (c.h<=0 && c.vy>0){ /* 落地：彈跳衰減＋聲同步 */
            c.h=0; coinLandClink(c.vy);
            c.vy=-c.vy*(c.landed===0?.34:.22); c.landed++;
            c.rzv+=(Math.random()*160-80);
            if (Math.abs(c.vy)<130){ c.vy=0; c.landed=3; }
          }
          allDone=false;
        }
        /* 自旋：起飛快、落地前衰減到正好停在結果面 */
        const airT=Math.min(1,Math.max(0,lt/0.86));
        const ease=1-Math.pow(1-airT,2.2);
        const rot=c.final*ease + (c.landed>=3?0:Math.sin(lt*22)*3*(1-airT));
        /* 落定搖擺彈簧 */
        c.rzv+=((0-c.rz)*120-c.rzv*11)*dt; c.rz+=c.rzv*dt;
        const drift=c.x*Math.min(1,lt*1.6);
        c.el.style.transform=`translate(${drift.toFixed(1)}px,${(-c.h).toFixed(1)}px) rotateY(${rot.toFixed(1)}deg) rotateZ(${(c.rz*(c.landed?1:.3)).toFixed(2)}deg)`;
        const shK=Math.max(.35,1-c.h/340);
        c.sh.style.transform=`scaleX(${shK.toFixed(3)})`;
        c.sh.style.opacity=(0.35+0.65*shK).toFixed(2);
        if (c.landed<3 || Math.abs(c.rz)>0.6) allDone=false;
      });
      if (!allDone && t<1550) requestAnimationFrame(frame); else done();
    }
    requestAnimationFrame(frame);
  });
}
function ritualTick(i) {
if (i >= 6) { renderGuaRest(); btn.disabled = false; btn.textContent = btnTxt; return; }
const y = cur.yaos[i];
const st = $("coinStage");
st.style.display = "";
st.innerHTML = `<div class="round-lbl">${LANG === "en" ? `Line ${i + 1} · cast with a quiet mind` : `第${NUM[i]}爻・靜心擲`}</div><div class="coins">` +
y.faces.map(f => `<div class="coin-wrap"><div class="coin-shadow"></div><div class="coin"><div class="face front">字</div><div class="face back">花</div></div></div>`).join("") + `</div>`;
coinPhysics(st, y.faces).then(() => {
const gh = $("yaoLines").querySelector(".yao.ghost");
if (gh) gh.remove();
$("yaoLines").insertAdjacentHTML("beforeend", yaoHTML(y, i));
st.style.display = "none"; st.innerHTML = "";
setTimeout(() => ritualTick(i + 1), 220);
});
}
if (mode === "coin") { $("coinStage").style.display = ""; ritualTick(0); }
else if (castAnim) { $("coinStage").style.display = "none"; castStageAnim(castAnim).then(()=>tick()); }
else { $("coinStage").style.display = "none"; tick(); }
}

function showEl(el) {
el.style.display = "";
el.classList.remove("reveal"); void el.offsetWidth; el.classList.add("reveal");
}

/* 卦名揭曉（Encrypted Text 原生重做，只套問事結果）：卦爻符號逐字定格，0.9 秒內完成 */
let _guaRevealToken = 0;
function revealGuaName(el, prefix, name) {
const token = ++_guaRevealToken;
el.setAttribute("aria-label", prefix + name);
el.innerHTML = "";
const pre = document.createElement("span"); pre.setAttribute("aria-hidden", "true"); pre.textContent = prefix; el.appendChild(pre);
const chars = [...name].map(c => { const sp = document.createElement("span"); sp.className = "ch"; sp.setAttribute("aria-hidden", "true"); sp.textContent = c; el.appendChild(sp); return sp; });
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { window.__guaRevealDone = Promise.resolve(); return; }
const POOL = "☰☱☲☳☴☵☶☷⚊⚋"; /* 只用卦爻符號，不拼成真字 */
window.__guaRevealDone = new Promise(resolve => {
const DURATION = 900, start = performance.now();
const frame = now => {
if (token !== _guaRevealToken) { resolve(); return; }
const t = Math.min(1, (now - start) / DURATION);
chars.forEach((sp, i) => {
const settleAt = 0.25 + (i / chars.length) * 0.65;
if (t >= settleAt) { if (!sp.classList.contains("settled")) { sp.textContent = name[i]; sp.classList.remove("scrambling"); sp.classList.add("settled"); } }
else { sp.textContent = POOL[Math.floor(Math.random() * POOL.length)]; sp.classList.add("scrambling"); }
});
if (t < 1) requestAnimationFrame(frame); else resolve();
};
requestAnimationFrame(frame);
});
}
function renderGuaHead() {
const { ben, yaos } = cur;
$("gSym").innerHTML = guaLinesHTML(ben.name, yaos.map((y, i) => y.moving ? i : -1).filter(i => i >= 0));
revealGuaName($("gName"), "第" + ben.n + "卦・", ben.name);
const gImg = $("gImg");
if (gImg) { gImg.src = "img/gua/" + String(ben.n).padStart(2, "0") + ".webp"; gImg.alt = ben.name + "卦意象圖"; gImg.style.display = "block"; }
$("gTri").textContent = ben.lower_trigram + "下" + ben.upper_trigram + "上";
$("gGuaci").textContent = "";
$("gBaihua").textContent = "";
$("movingWrap").innerHTML = "";
$("zhiWrap").innerHTML = "";
}
function yaoHTML(y, i) {
const yy = cur.ben.yao[i];
return `<div class="yao in${y.yang? " yang": " yin"}${y.moving? " moving": ""}">
<div class="yao-top"><span class="lbl">${y.label}</span><span class="mvbadge">變</span>
<div class="bar">${y.yang? "<i></i>": '<i class="left"></i><i class="right"></i>'}</div></div>
<p class="yao-text">${yy? yy.text: ""}</p></div>`;
}
function renderGuaRest() {
const { ben, zhi, yaos } = cur;
if (window.GuaYin) GuaYin.mount($("guayinResult"), { bits: yaos.map(y => y.yang ? 1 : 0),
  moving: yaos.map(y => !!y.moving), name: ben.name, n: ben.n, variant: "result" });
$("gGuaci").textContent = "" + ben.guaci;
$("gBaihua").textContent = "" + (bhOf(ben.name) || qsOf(ben.name) || "（白話解讀整理中）");
const mv = yaos.map((y, i) => y.moving? i: -1).filter(i => i >= 0);
if (mv.length) {
$("movingWrap").innerHTML = `<h3 class="mh-title">變爻（${mv.length}）</h3><div class="moving-list">` +
mv.map(i => `<div class="mi"><b>${yaos[i].label}</b>：${ben.yao[i].text}<div class="zhi-link"><span class="zw">變為</span>　之卦「${zhi.name}」${zhi.yao[i].label}：${zhi.yao[i].text}</div></div>`).join("") + `</div>`;
showEl($("movingWrap"));
requestAnimationFrame(() => {
document.querySelectorAll("#yaoLines .yao.moving").forEach(e => e.classList.add("fresh"));
setTimeout(() => document.querySelectorAll("#yaoLines .yao.fresh").forEach(e => e.classList.remove("fresh")), 1400);
});
$("zhiWrap").innerHTML = `<div class="mh-title">之卦</div><div class="guaci zhi" style="margin-top:8px;"><b>${zhi.name}</b>（${zhi.lower_trigram}下${zhi.upper_trigram}上）<br>${zhi.guaci}<div class="baihua">${bhOf(zhi.name) || ""}</div></div>`;
showEl($("zhiWrap"));
} else {
$("movingWrap").innerHTML = `<div class="hint">無變爻。此卦氣專一，取卦辭斷之。</div>`;
$("zhiWrap").innerHTML = "";
}
renderFormulaTiyong();
}

/* 起卦算式攤開＋體用雙層（Wave 5）：第一層梅花體用，第二層命卦五行對照（本站融合算法） */
const TY_DUAN = {
"用生體": "《梅花易數》體用總訣：「用生體，有進益之喜」——外在條件在幫你，適合順勢推進、接受助力。",
"體克用": "《梅花易數》體用總訣：「體克用，諸事吉」——你握有主動權，事情在你的掌控範圍內，適合主動出手。",
"體用比和": "《梅花易數》體用總訣：「體用比和，百事順遂」——內外同氣，節奏合拍，適合照原計劃穩步進行。",
"體生用": "《梅花易數》體用總訣：「體生用，有耗失之患」——你在向外付出、耗損自己，注意留力、設停損。",
"用克體": "《梅花易數》體用總訣：「用克體，諸事兇」——外在壓力壓著你，適合先守、先避鋒芒，等壓力過去再動。",
};
function mingGuaOf(birthStr) {
const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthStr || "");
if (!m || !GUA.length) return null;
const seed = (+m[1]) * 10000 + (+m[2]) * 100 + (+m[3]);
return GUA[Math.floor(mulberry32(seed)() * 64)];
}
function wxRelation(meW, otherW) {
if (meW === otherW) return { k: "bihe", label: "比和" };
if (DC_SHENG[otherW] === meW) return { k: "shengwo", label: "生我" };
if (DC_KE[meW] === otherW) return { k: "woke", label: "我克" };
if (DC_SHENG[meW] === otherW) return { k: "wosheng", label: "我生" };
return { k: "kewo", label: "克我" };
}
function renderFormulaTiyong() {
const fw = $("formulaWrap"), tw = $("tiyongWrap");
if (!fw || !tw || !cur) return;
fw.innerHTML = cur.formula ? `<div class="formula-box"><b>起卦算式</b><br>${esc(cur.formula)}</div>` : "";
const { ben, yaos } = cur;
const mv = yaos.map((y, i) => y.moving ? i : -1).filter(i => i >= 0);
const ty = dcTiyong(ben, mv);
/* 白話版（2026-12-20）：結論先行一句，術語第一次給白話，古書與算法折疊 */
const TY_PLAIN = {
"用生體": "外在條件在幫你，順勢推進、接受助力就好。",
"體克用": "主動權在你手上，事情在你掌控範圍內，可以主動出手。",
"體用比和": "內外同氣、節奏合拍，照原計畫穩步走就好。",
"體生用": "你會一直向外付出、耗損自己，先算好成本、留點力。",
"用克體": "外在壓力壓著你，先守、先避開鋒芒，等壓力過去再動。",
};
const TY_DIR = { "用生體": 1, "體克用": 1, "體用比和": 1, "體生用": -1, "用克體": -1 };
const TY_VERDICT = {
"用生體": "合拍，而且這件事在幫你——順勢推進就好。",
"體克用": "合拍，主動權在你——由你來帶節奏。",
"體用比和": "合拍，節奏對得上——照原計畫穩步走。",
"體生用": "不太合拍，這件事會耗你——先算成本，留點力。",
"用克體": "不太合拍，阻力壓著你——先守，別硬碰。",
};
const birth = (() => { try { return localStorage.getItem("yiwen_birth") || ""; } catch (e) { return ""; } })();
const ming = mingGuaOf(birth);
let mingPlain = "", mingDetail = "", verdict = TY_VERDICT[ty.rel] || "";
if (ming) {
const meW = DC_WUXING[ming.lower_trigram], askW = DC_WUXING[ben.lower_trigram];
const rel = wxRelation(meW, askW);
const relTxt = {
shengwo: `這件事有助力、有貴人或時機相助，值得投入。`,
woke: `你克得住這件事，主動權在你手上，適合由你主導節奏。`,
bihe: `這件事跟你同氣，節奏合拍，不必勉強，順著做即可。`,
wosheng: `這件事會耗你，要付出時間心力才有進展，先算好成本與停損。`,
kewo: `這件事對你阻力偏大，適合先守、先做準備，不宜硬碰。`,
}[rel.k];
mingPlain = `再對照你的命卦（用生日算出的本命卦）：${relTxt}`;
mingDetail = `<p><b>第二層・命卦對照（本站融合算法）</b>：你的命卦「${ming.name}」五行屬${meW}（取下卦${ming.lower_trigram}），本卦「${ben.name}」屬${askW}（取下卦${ben.lower_trigram}），兩者${rel.label}。${relTxt}</p>`;
const mingDir = (rel.k === "wosheng" || rel.k === "kewo") ? -1 : 1;
if (TY_DIR[ty.rel] > 0 && mingDir > 0) verdict = "合拍。這件事的節奏跟你對得上，順著做，不必硬撐。";
else if (TY_DIR[ty.rel] < 0 && mingDir < 0) verdict = "不太合拍。這件事現在壓著你，先守、先準備，別硬碰。";
else if (TY_DIR[ty.rel] > 0 && mingDir < 0) verdict = "一半合拍、一半費力。事情本身推得動，但會耗到你，先留力再進。";
else verdict = "一半合拍、一半費力。你這邊有底氣，但外在阻力不小，慢一點推。";
} else {
mingPlain = "填了生日之後，還能再對照你的命卦（用生日算出的本命卦），看這件事跟你本人合不合。";
mingDetail = `<p><b>第二層・命卦對照</b>：填了生日（下方「人生命運山水」或卦歷卡）之後，這裡會多一層：你的命卦五行與本卦的生剋對照。</p>`;
}
let h = `<div class="tiyong-box"><div class="ty-title">你和這件事，合不合拍？</div>
<p class="ty-verdict">${esc(verdict)}</p>
<p class="ty-plain">白話講：「體卦」代表你，「用卦」代表這件事。看兩邊五行（金、木、水、火、土）誰幫誰、誰壓誰，就知道節奏合不合。</p>
<p><b>這件事本身</b>：${esc(TY_PLAIN[ty.rel] || "")}</p>
<p><b>你這個人</b>：${esc(mingPlain)}</p>
<details class="ty-more"><summary>看古書怎麼說、怎麼算<span class="yw-fold-hint"></span></summary>
<p><b>第一層・梅花體用</b>：${esc(ty.txt)}。</p>
<p>${esc(TY_DUAN[ty.rel] || "")}</p>
${mingDetail}
<p class="ty-note">體用總訣是古書講法，本站只當節奏參考。體用定法歷來有分歧：有以動爻所在之卦為用卦、另一卦為體卦（梅花易數通行定法，本站第一層採此；多動爻時以最下動爻定用卦）；亦有論者主張「體卦為主、用卦為事」與體用生剋是兩回事。第二層命卦五行對照為本站融合算法，非古法原文，卦五行取下卦（內卦）五行。兩層都只是節奏參考，不是吉凶斷言。</p>
</details></div>`;
tw.innerHTML = h;
showEl(tw);
}

/* ---------- 卦歷每日指數（Wave 5）：流日×命卦×問事 三層主軸＋流月微調 ---------- */
function glGuaForDate(d) {
const _t = twParts(d);
const seed = _t.y * 10000 + _t.m * 100 + _t.d;
const r = mulberry32(seed * 7919);
const g = GUA[Math.floor(r() * 64)];
const mv = Math.floor(r() * 6);
return { g, mv, seed };
}
/* 圓盤中央：今日一卦大六爻（2026-12-23 選 B，取代三枚錢幣），接流日算法每天自動換 */
function renderDiscCenter() {
const el = $("discCenter"); if (!el || !GUA.length) return;
const { g } = glGuaForDate(new Date());
const bits = yaoBitsOf(g.name);
let h = "";
for (let p = 0; p < 6; p++) {
const bi = 5 - p, y = -68 + p * 23;
h += bits[bi]
? `<rect class="disc-yao" x="-52" y="${y}" width="104" height="11" rx="3"/>`
: `<rect class="disc-yao" x="-52" y="${y}" width="44" height="11" rx="3"/><rect class="disc-yao" x="8" y="${y}" width="44" height="11" rx="3"/>`;
}
const lbl = isEN() ? `Today · Hexagram ${g.n}` : `今日・${g.name}卦`;
h += `<text class="disc-today" y="80" text-anchor="middle" font-size="${isEN() ? 13 : 15}">${lbl}</text>`;
el.innerHTML = h;
const svg = el.closest("svg"); if (svg) svg.setAttribute("aria-label", isEN() ? `Hexagram disc, today: ${guaLabel(g.n, g.name)}` : `卦象圓盤，今日${g.name}卦`);
}
function glMonthGua(birthSeed, d) {
const _t = twParts(d); return GUA[Math.floor(mulberry32(birthSeed * 1009 + _t.y * 12 + _t.m)() * 64)];
}
function glIndexFor(d, birthStr, hist) {
const { g } = glGuaForDate(d);
const yang = dcBitsOf(g).reduce((s, b) => s + b, 0);
let score = 50 + (yang - 3) * 5;
const dayW = DC_WUXING[g.lower_trigram];
const layers = [isEN() ? { name: "Today", txt: `Today is ${guaLabel(g.n, g.name)}, ${yang}/6 yang lines (more yang, more movement; fewer, more stillness)` }
: { name: "今天", txt: `今天是${g.name}卦，陽爻 ${yang}/6（陽爻多節奏偏動，少偏靜）` }];
const glPlain = isEN() ? { shengwo: "helps you — the rhythm runs smooth", woke: "is within your grip — you set the pace", bihe: "is in tune with you", wosheng: "drains you — keep some strength in reserve", kewo: "presses on you — hold your ground for now" }
: { shengwo: "幫你，節奏順", woke: "你壓得住，節奏由你帶", bihe: "跟你合拍", wosheng: "耗你，記得留力", kewo: "壓著你，先守一守" };
let relKey = "";
const ming = mingGuaOf(birthStr);
if (ming) {
const meW = DC_WUXING[ming.lower_trigram];
const rel = wxRelation(meW, dayW);
relKey = rel.k;
score += { shengwo: 18, woke: 12, bihe: 8, wosheng: -10, kewo: -18 }[rel.k];
layers.push(isEN() ? { name: "Birth hexagram", txt: `Your birth hexagram is ${guaLabel(ming.n, ming.name)}; today ${glPlain[rel.k]}` } : { name: "命卦", txt: `你的命卦是${ming.name}，今天${glPlain[rel.k]}` });
const mg = glMonthGua((+birthStr.slice(0, 4)) * 10000 + (+birthStr.slice(5, 7)) * 100 + (+birthStr.slice(8, 10)), d);
const mrel = wxRelation(meW, DC_WUXING[mg.lower_trigram]);
score += mrel.k === "shengwo" ? 5 : mrel.k === "kewo" ? -5 : 0;
layers.push(isEN() ? { name: "This month", txt: `This month is ${guaLabel(mg.n, mg.name)}; it ${glPlain[mrel.k]}` } : { name: "這個月", txt: `這個月是${mg.name}卦，${glPlain[mrel.k]}` });
}
const last = (hist || []).find(x => x.ben && byName(x.ben));
if (last) {
const askW = DC_WUXING[byName(last.ben).lower_trigram];
let adj = 0, t = isEN() ? "neither especially in tune nor out of tune with today" : "跟今天沒有特別搭或不搭";
if (DC_SHENG[dayW] === askW) { adj = 8; t = isEN() ? "today fits the matter you asked about — things have a rhythm that pushes them along" : "今天跟你問的事搭得上，事情有被推動的節奏"; }
else if (DC_KE[dayW] === askW) { adj = -8; t = isEN() ? "today does not fit the matter you asked about — things may stick; hold for now" : "今天跟你問的事不太搭，事情容易卡，先守一守"; }
score += adj;
layers.push(isEN() ? { name: "Your last question", txt: `Your last casting was ${guaLabel(last.benN || (byName(last.ben) || {}).n, last.ben)}; ${t}` } : { name: "最近問的事", txt: `最近問事得${last.ben}卦，${t}` });
}
score = Math.max(5, Math.min(95, Math.round(score)));
return { score, g, layers, relKey };
}
function glBand(score) {
if (isEN()) {
if (score >= 70) return { yi: "Good day to push forward", txt: "The rhythm runs smooth — good for advancing what matters, speaking up, and acting." };
if (score >= 50) return { yi: "Good day for steady steps", txt: "A steady rhythm. Stick to the plan; no need to rush." };
if (score >= 35) return { yi: "Good day to hold and finish", txt: "A slower rhythm — good for wrapping up, tidying and preparing, not for starting something new." };
return { yi: "Good day to rest", txt: "A headwind day — rest, avoid conflict, and put important decisions off by a day." };
}
if (score >= 70) return { yi: "宜進取", txt: "節奏順，適合推進重要的事、開口談、出手做。" };
if (score >= 50) return { yi: "宜穩步", txt: "節奏平穩，照計劃做事，不必躁進。" };
if (score >= 35) return { yi: "宜守成", txt: "節奏偏慢，適合收尾、整理、做準備，不宜開新局。" };
return { yi: "宜靜養", txt: "節奏逆風，適合休息、避開衝突，重要決定延後一天。" };
}
function renderGuali() {
const box = $("gualiBox");
if (!box || !GUA.length) return;
const birth = (() => { try { return localStorage.getItem("yiwen_birth") || ""; } catch (e) { return ""; } })();
const hist = getHist();
const _tw = twParts(new Date());
const today = new Date(Date.UTC(_tw.y, _tw.m - 1, _tw.d));
const days = [];
for (let i = -3; i <= 3; i++) { const d = new Date(today.getTime() + i * 86400000); days.push({ d, ...glIndexFor(d, birth, hist) }); }
const curD = days[3], prev = days[2];
const turning = Math.abs(curD.score - prev.score) >= 20 || (prev.relKey && curD.relKey && ((prev.relKey === "kewo") !== (curD.relKey === "kewo") || (prev.relKey === "shengwo") !== (curD.relKey === "shengwo")));
const band = glBand(curD.score);
const W = 320, H = 84, min = 0, max = 100;
const pts = days.map((x, i) => `${(i * (W / 6)).toFixed(1)},${(H - (x.score - min) / (max - min) * H).toFixed(1)}`).join(" ");
const dots = days.map((x, i) => `<circle cx="${(i * (W / 6)).toFixed(1)}" cy="${(H - (x.score - min) / (max - min) * H).toFixed(1)}" r="${i === 3 ? 4.5 : 2.5}" fill="${i === 3 ? "#e05344" : "#d9c9a3"}"/>`).join("");
const labels = days.map((x, i) => { const p = twParts(x.d); return `<span>${i === 3 ? (isEN() ? "Today" : "今日") : p.m + "/" + p.d}</span>`; }).join("");
const diff = curD.score - prev.score;
const diffTxt = isEN() ? (diff === 0 ? "the same as yesterday" : `${Math.abs(diff)} ${diff > 0 ? "higher" : "lower"} than yesterday`)
: (diff === 0 ? "跟昨天一樣" : `比昨天${diff > 0 ? "高" : "低"} ${Math.abs(diff)} 分`);
let h = isEN() ? `<div class="gl-head"><div class="gl-score">${curD.score}</div><div class="hint">Calendar index (out of 100, this site's own method): ${birth ? "today's hexagram checked against your birth hexagram and your last question" : "today's hexagram only for now (your birth hexagram is not added yet)"} — a rough read on how today's rhythm runs</div>
<div class="gl-meta">Today: ${guaLabel(curD.g.n, curD.g.name)}<br>Score ${curD.score} today, ${diffTxt}. ${band.yi} — ${band.txt}</div>
${turning ? `<span class="gl-turn">Turning day</span>` : ""}</div>`
: `<div class="gl-head"><div class="gl-score">${curD.score}</div><div class="hint">卦歷指數（滿分 100，本站算法）：${birth ? "用今天的流日卦對照你的命卦與最近問的事" : "先只看今天的流日卦（還沒加入你的命卦）"}，粗看今天節奏順不順</div>
<div class="gl-meta">流日${guaLabel(curD.g.n, curD.g.name)}（${curD.g.lower_trigram}下${curD.g.upper_trigram}上）<br>今天 ${curD.score} 分，${diffTxt}。${band.yi}——${band.txt}</div>
${turning ? `<span class="gl-turn">轉折日</span>` : ""}</div>`;
h += `<img class="gl-img" src="img/gua/${String(curD.g.n).padStart(2, "0")}.webp" alt="${esc(curD.g.name)}卦意象圖" loading="lazy">
<p style="font-size:.92rem;line-height:1.9;margin:8px 0 0;">${esc(curD.g.guaci)}<br><span style="color:var(--ink2);">${esc(isEN() ? (plainEnOf(curD.g) || "") : (qsOf(curD.g.name) || bhOf(curD.g.name) || ""))}</span></p>
<div class="gl-curve"><svg viewBox="0 0 ${W} ${H}" width="100%" height="84" preserveAspectRatio="none" aria-label="${isEN() ? "Seven-day index curve" : "七日指數曲線"}"><polyline points="${pts}" fill="none" stroke="#d9c9a3" stroke-width="2"/>${dots}</svg><div class="gl-days">${labels}</div></div>
<div class="gl-layers">${curD.layers.map(l => `<div><b>${l.name}</b>：${esc(l.txt)}</div>`).join("")}</div>
<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
<button class="btn" id="gualiShareBtn" style="margin-top:0;">${isEN() ? "Share today hexagram" : "分享今日卦象"}</button>
<button class="btn ghost" id="gualiCopyBtn" style="margin-top:0;">${isEN() ? "Copy today link" : "複製今日卦象連結"}</button>
</div>`;
if (!birth) {
h += `<div class="gl-birth"><input type="date" id="glBirth"><button id="glBirthBtn">加入我的命卦層</button></div>
<div class="hint" style="margin-top:6px;">填生日後，指數會加入你的命卦與流月層，並可在轉折日收到推播提醒（需先開啟每日推播）。生日只存在你的裝置與推播訂閱裡，用來算你的卦歷。</div>`;
} else {
h += `<div class="hint" style="margin-top:8px;">指數怎麼算：先看今天的卦，再對照你的命卦合不合，最後看跟你最近問的那件事搭不搭。轉折日（分數一天變 20 以上，或合拍變不合拍）才會推播提醒，不天天吵你。</div>`;
}
box.innerHTML = h;
const gs = $("gualiShareBtn");
if (gs) gs.onclick = () => { gaEvent("share_card_click", { source: "guali" }); gualiShareCard(); };
const gc = $("gualiCopyBtn");
if (gc) gc.onclick = () => { gaEvent("copy_link_click"); copyGualiLink(); };
const bb = $("glBirthBtn");
if (bb) bb.onclick = () => {
const v = $("glBirth").value;
if (!v) { toast("請選生日"); return; }
try { localStorage.setItem("yiwen_birth", v); } catch (e) {}
const bd = $("birthDate"); if (bd) bd.value = v;
bindPushClient();
renderGuali();
toast("已加入命卦層");
};
}


/* ---------- 衝9分第一波 C（2026-12-15 AGT規格）：深青綠夜色圖卡共用 ---------- */
const CARD_SERIF = '"Noto Serif TC", "Songti TC", serif';
async function cardFont() { try { await document.fonts.load('700 68px "Noto Serif TC"'); await document.fonts.load('400 42px "Noto Serif TC"'); } catch (e) {} }
async function cardImg(src) { try { const img = new Image(); img.src = src; await img.decode(); return img; } catch (e) { return null; } }
async function cardBase(x, W, H, imgSrc, heroH) {
  x.fillStyle = "#0b1a13"; x.fillRect(0, 0, W, H);
  const img = imgSrc ? await cardImg(imgSrc) : null;
  if (img) {
    const sc = Math.max(W / img.width, heroH / img.height);
    const sw = W / sc, sh = heroH / sc;
    x.save();
    x.filter = "saturate(.9) brightness(.68)";
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, W, heroH);
    x.restore();
    x.fillStyle = "rgba(11,26,19,.34)"; x.fillRect(0, 0, W, heroH);
    const fade = x.createLinearGradient(0, heroH * 0.45, 0, heroH);
    fade.addColorStop(0, "rgba(11,26,19,0)"); fade.addColorStop(1, "#0b1a13");
    x.fillStyle = fade; x.fillRect(0, 0, W, heroH);
    const top = x.createLinearGradient(0, 0, 0, 220);
    top.addColorStop(0, "rgba(11,26,19,.55)"); top.addColorStop(1, "rgba(11,26,19,0)");
    x.fillStyle = top; x.fillRect(0, 0, W, 220);
  }
  const glow = x.createRadialGradient(W / 2, heroH + 130, 0, W / 2, heroH + 130, 460);
  glow.addColorStop(0, "rgba(255,196,96,.20)"); glow.addColorStop(1, "rgba(255,196,96,0)");
  x.fillStyle = glow; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(217,201,163,.4)"; x.lineWidth = 2; x.strokeRect(36, 36, W - 72, H - 72);
}
function cardYao(x, cx, topY, bits, moving) {
  const lw = 240, lh = 9, gap = 22;
  bits.forEach((b, i) => {
    const y = topY + (5 - i) * (lh + gap);
    const grad = x.createLinearGradient(0, y, 0, y + lh);
    if (moving && moving[i]) { grad.addColorStop(0, "#f2a08e"); grad.addColorStop(.45, "#de6652"); grad.addColorStop(1, "#8e2d24"); }
    else { grad.addColorStop(0, "#f0dfae"); grad.addColorStop(.45, "#d9c9a3"); grad.addColorStop(1, "#8f7a48"); }
    x.fillStyle = grad;
    x.save(); x.shadowColor = moving && moving[i] ? "rgba(222,102,82,.7)" : "rgba(223,192,130,.45)"; x.shadowBlur = 12;
    const seg = (x0, x1) => { const t = 14; x.beginPath(); x.moveTo(x0, y + lh / 2); x.lineTo(x0 + t, y); x.lineTo(x1 - t, y); x.lineTo(x1, y + lh / 2); x.lineTo(x1 - t, y + lh); x.lineTo(x0 + t, y + lh); x.closePath(); x.fill(); };
    if (b) seg(cx - lw / 2, cx + lw / 2);
    else { seg(cx - lw / 2, cx - 14); seg(cx + 14, cx + lw / 2); }
    x.restore();
    x.fillStyle = "rgba(217,201,163,.55)"; x.font = `22px ${CARD_SERIF}`; x.textAlign = "left";
    x.fillText(["初", "二", "三", "四", "五", "上"][i], cx + lw / 2 + 22, y + lh);
  });
  x.textAlign = "center";
  return topY + 6 * lh + 5 * gap;
}
function cardName(x, W, text, y) {
  let size = 68;
  try { x.letterSpacing = "4px"; } catch (e) {}
  x.font = `700 ${size}px ${CARD_SERIF}`;
  while (x.measureText(text).width > W - 150 && size > 34) { size -= 4; x.font = `700 ${size}px ${CARD_SERIF}`; }
  x.fillStyle = "#f3ecdc"; x.textAlign = "center";
  x.fillText(text, W / 2, y);
  try { x.letterSpacing = "0px"; } catch (e) {}
}
async function cardSeal(x, W, H) {
  const ss = 104, sx = W - 84 - ss, sy = H - 84 - ss;
  const img = await cardImg("img/seal.webp");
  x.save();
  x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 18; x.shadowOffsetY = 6;
  if (img) {
    if (x.roundRect) { x.beginPath(); x.roundRect(sx, sy, ss, ss, 14); x.clip(); }
    x.drawImage(img, sx, sy, ss, ss);
  } else {
    x.fillStyle = "#b03a2e"; x.fillRect(sx, sy, ss, ss);
    x.shadowBlur = 0; x.fillStyle = "#fff"; x.font = `44px ${CARD_SERIF}`; x.textAlign = "center";
    x.fillText("易", sx + ss / 2, sy + 46); x.fillText("問", sx + ss / 2, sy + 92);
  }
  x.restore(); x.textAlign = "center";
}
function cardFooter(x, W, H) {
  x.fillStyle = "#8a9a8c"; x.font = `26px ${CARD_SERIF}`; x.textAlign = "center";
  try { x.letterSpacing = "2px"; } catch (e) {}
  const rc = (typeof refMyCode === "function" && refMyCode()) ? `/?ref=${refMyCode()}` : "";
  x.fillText(`易問 YIWEN64 ・ yiwen64.com${rc}`, W / 2, H - 58);
  try { x.letterSpacing = "0px"; } catch (e) {}
}

/* ---------- A3：每日卦象分享圖卡（9:16，1080×1920） ---------- */
async function gualiShareCard() {
  const today = new Date();
  const { g } = glGuaForDate(today);
  const birth = (() => { try { return localStorage.getItem("yiwen_birth") || ""; } catch (e) { return ""; } })();
  const band = glBand(glIndexFor(today, birth, getHist()).score);
  const c = $("gualiCanvas"), x = c.getContext("2d");
  const W = 1080, H = 1920;
  const ls = v => { try { x.letterSpacing = v; } catch (e) {} };
  await cardFont();
  await cardBase(x, W, H, `img/gua/${String(g.n).padStart(2, "0")}.webp`, 780);
  x.textAlign = "center";
  ls("10px"); x.fillStyle = "#f3ecdc"; x.font = `34px ${CARD_SERIF}`;
  x.fillText("今日卦象", W / 2, 130);
  ls("4px"); x.fillStyle = "rgba(243,236,220,.85)"; x.font = `28px ${CARD_SERIF}`;
  x.fillText(fmtDate(today, true), W / 2, 184);
  const yEnd = cardYao(x, W / 2, 850, dcBitsOf(g), null);
  cardName(x, W, `${guaLabel(g.n, g.name)}`, yEnd + 104);
  ls("2px"); x.fillStyle = "#d9c9a3"; x.font = `42px ${CARD_SERIF}`;
  let yy = yEnd + 190;
  wrapLinesC(x, g.guaci, 860, 2).forEach(ln => { x.fillText(ln, W / 2, yy); yy += 62; });
  const bh = qsOf(g.name) || bhOf(g.name) || "";
  x.fillStyle = "#b9bfae"; x.font = `30px ${CARD_SERIF}`;
  wrapLinesC(x, bh, 860, 3).forEach(ln => { x.fillText(ln, W / 2, yy + 16); yy += 46; });
  ls("2px"); x.fillStyle = "#f3ecdc"; x.font = `32px ${CARD_SERIF}`;
  let byy = 1580;
  wrapLinesC(x, `${band.yi}——${band.txt}`, 820, 2).forEach(ln => { x.fillText(ln, W / 2, byy); byy += 50; });
  ls("0px");
  await cardSeal(x, W, H);
  cardFooter(x, W, H);
  showCardPreview(c.toDataURL("image/png"), `易問_今日卦象_${today.getMonth() + 1}${today.getDate()}.png`, `我今天在易問抽到第${g.n}卦・${g.name}卦，分享給你看看。今天的你，也來抽一卦吧：https://yiwen64.com/?gua=${g.n}&utm_source=share&utm_medium=card&utm_campaign=guali${refMyCode() ? "&ref=" + refMyCode() : ""}`, "guali");
  refClaimShareBonus("guali_card");
}
function copyGualiLink() {
  const { g } = glGuaForDate(new Date());
  const rc = refMyCode();
  const url = `https://yiwen64.com/?gua=${g.n}${rc ? "&ref=" + rc : ""}`;
  const done = () => { toast("已複製今日卦象連結"); refClaimShareBonus("guali_link"); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => copyFallback(url, done));
  } else copyFallback(url, done);
}
function copyFallback(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); done(); } catch (e) { toast("複製失敗，請手動複製連結"); }
  document.body.removeChild(ta);
}

/* ---------- AI 解卦 ---------- */
function quotaKey() { const d = new Date(); return `yiwen_quota_${d.getFullYear()}_${d.getMonth() + 1}`;}
function quotaLeft() {
let q; try { q = JSON.parse(localStorage.getItem(quotaKey()) || '{"n":0}');} catch { q = { n: 0};}
return Math.max(0, 3 - q.n);
}
function useQuota() {
let q; try { q = JSON.parse(localStorage.getItem(quotaKey()) || '{"n":0}');} catch { q = { n: 0};}
q.n++; localStorage.setItem(quotaKey(), JSON.stringify(q)); renderQuota();
}
/* ---------- 贈友一卦・引薦增長飛輪（3次/日基本版、分享+1、1/3/5人升階） ---------- */
let REF_STATE = null;
function refMyCode() {
  if (REF_STATE && REF_STATE.ref_code) return REF_STATE.ref_code;
  try { return localStorage.getItem("yiwen_ref_code") || ""; } catch (e) { return ""; }
}
function refFromCode() {
  try { return localStorage.getItem("yiwen_ref_from") || ""; } catch (e) { return ""; }
}
function refInviteUrl() {
  const c = refMyCode();
  return c ? `https://yiwen64.com/?ref=${c}` : "https://yiwen64.com/";
}
function refEn() { return typeof LANG !== "undefined" && LANG === "en"; }
function refLineShareUrl() {
  const txt = refEn()
    ? `I just cast a hexagram on YIWEN64 — here's one for you. Finish your first reading and we both unlock 7 days of Pro plus the full 2027 Year Ahead Reading, free: ${refInviteUrl()}`
    : `我剛在易問算了一卦，送你一卦，一起看。點這裡完成首次解卦，你我都可免費解鎖 7 天進階版＋2027 完整流年命書：${refInviteUrl()}`;
  return "https://line.me/R/msg/text/?" + encodeURIComponent(txt);
}
function refCopyInvite(el) {
  const url = refInviteUrl();
  const done = () => {
    gaEvent("ref_copy_link", { code: refMyCode() });
    if (el) { const old = el.textContent; el.textContent = refEn() ? "Invite link copied" : "已複製贈友連結"; setTimeout(() => { el.textContent = old; }, 2200); }
    toast(refEn() ? "Invite link copied — send it to a friend and you both get Pro" : "已複製贈友連結，貼給好友即可同享進階版");
    refClaimShareBonus("ref_copy");
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => copyFallback(url, done));
  } else copyFallback(url, done);
}
function refCaptureParam() {
  try {
    const q = new URLSearchParams(location.search);
    const raw = (q.get("ref") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (raw.length === 6 && raw !== refMyCode()) {
      // 先向後端驗證邀請碼有效才存歸因，假碼/打錯的碼不占 first-touch，之後點真連結還能歸因
      fetchTimeout(API_BASE + "/api/ref/visit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref_code: raw, client_id: clientId() })
      }).then(r => r.json()).then(d => {
        if (d && d.ok && !localStorage.getItem("yiwen_ref_from")) {
          localStorage.setItem("yiwen_ref_from", raw);
        }
      }).catch(() => {});
      q.delete("ref");
      const qs = q.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
  } catch (e) {}
}
async function refInit() {
  try {
    const r = await fetchTimeout(API_BASE + "/api/ref/init", {
      method: "POST", headers: authHeaders(),
      body: JSON.stringify({ client_id: clientId() })
    });
    const d = await r.json();
    const s = d && (d.status || d);
    if (d && d.ok && s && s.ref_code) {
      REF_STATE = s;
      try { localStorage.setItem("yiwen_ref_code", s.ref_code); } catch (e) {}
      renderQuota();
      renderGearRef();
      renderFollowHint();
    }
  } catch (e) {}
}
async function refClaimShareBonus(source) {
  if (REF_STATE && (REF_STATE.is_pro || REF_STATE.share_bonus_claimed)) return;
  try {
    const r = await fetchTimeout(API_BASE + "/api/ref/share-bonus", {
      method: "POST", headers: authHeaders(),
      body: JSON.stringify({ client_id: clientId() })
    });
    const d = await r.json();
    const s = d && (d.status || d);
    if (d && d.ok && s) {
      REF_STATE = s;
      renderQuota();
      renderGearRef();
      if (d.granted) {
        gaEvent("ref_share_bonus", { source: source || "card" });
        toast(refEn() ? "Shared! +1 reading added for today" : "分享成功！今日解卦額度立刻 +1 次");
      }
    }
  } catch (e) {}
}
function refTriggerQuickShare() {
  if (cur) { shareCard(); return; }
  if (DAILY) { dailyCard(); return; }
  gualiShareCard();
}
function refUnlockCardHTML(reason, serverMsg) {
  // 後端 402 契約：daily_quota_exhausted / quota_exhausted / need_pro_follow /
  // need_pro_decision / follow_limit / need_liunian_cred；標題優先用後端 message（英文模式不用，避免中文殘留）
  if (reason === "quota_exhausted") reason = "daily_quota_exhausted";
  if (reason === "follow_limit") reason = "need_pro_follow";
  if (!["daily_quota_exhausted","need_pro_follow","need_pro_decision","need_liunian_cred"].includes(reason) && serverMsg) {
    if (/進階|pro/i.test(serverMsg) && !/今日|額度|用完|上限/.test(serverMsg)) reason = "need_pro";
    else if (/今日|額度|用完|上限|明天/.test(serverMsg)) reason = "daily_quota_exhausted";
  }
  const en = refEn();
  const s = REF_STATE || { valid_count: 0, share_bonus_claimed: false, daily_limit: 3, is_pro: false };
  const canSharePlus1 = !s.is_pro && !s.share_bonus_claimed && reason === "daily_quota_exhausted";
  let eyebrow = en ? "Gift a reading · Unlock Pro (8 readings a day)" : "贈友一卦・解鎖觀變進階版（每天 8 次的進階額度）";
  let title, desc;
  if (reason === "need_pro") {
    title = en ? "This feature needs Pro — invite 1 friend to unlock it free" : "這項功能需要進階版・贈友 1 位即免費開通";
    desc = en
      ? "Invite a friend to finish their first reading, and you both get 7 days of Pro (8 readings a day, unlimited follow-ups, AI decision comparison)."
      : "邀朋友完成首次解卦，雙方各得 7 天進階版（每天 8 次、無限追問、決策卦陣 AI 對照）。";
  } else if (reason === "need_pro_follow") {
    title = en ? "Deeper follow-ups need Pro — invite 1 friend to unlock free" : "進階深度追問・贈友 1 位即免費開通";
    desc = en
      ? "The free plan includes 1 follow-up per reading. Share your link with 1 friend who finishes a first reading, and you both unlock 7 days of Pro (unlimited follow-ups, 8 readings a day, plus 1 full 2027 Year Ahead Reading)."
      : "免費版每卦含 1 輪追問。將專屬連結分享給 1 位朋友完成首卦，雙方立刻解鎖 7 天觀變進階版（無限追問＋每日 8 次＋2027 完整命書 1 份）。";
  } else if (reason === "need_liunian_cred") {
    title = en ? "Your Year Ahead Reading isn't unlocked yet" : "命書尚未開通";
    desc = en
      ? "During the trial you can generate it free. After launch it is NT$399 — or invite a friend to finish a first reading and unlock 1 copy free."
      : "試用期間可直接免費生成；正式開賣後定價 NT$399，或邀朋友完成首次解卦免費解鎖 1 份。";
  } else if (reason === "need_pro_decision") {
    title = en ? "Both options' hexagrams are free — unlock the AI comparison" : "兩個選項的卦已免費排出・解鎖 AI 深度對照";
    desc = en
      ? "Both options' hexagrams and fit scores are free to see. Invite 1 friend to finish a first reading and you both unlock 7 days of Pro, including the AI side-by-side comparison and risk analysis."
      : "兩個選項的卦和合拍分數都免費看。贈友 1 位完成首卦，雙方立刻解鎖 7 天觀變進階版，開啟 AI 雙選項深度對照與風險分析。";
  } else if (canSharePlus1) {
    // 基本版 3 次用完、今日分享加碼還沒領：分享圖卡立刻 +1
    title = en ? `You've used today's ${s.daily_limit} free readings` : `今日 ${s.daily_limit} 次免費解卦已用完`;
    desc = en
      ? "Share a reading card to get +1 reading right away. Or gift a reading to a friend: when they finish their first reading, you both unlock 7 days of Pro (8 readings a day, unlimited follow-ups, AI decision comparison) plus 1 full 2027 Year Ahead Reading, free."
      : "分享一張卦卡立刻 +1 次今日額度；或贈友一卦，朋友完成首次解卦後，你與朋友雙雙立即開通 7 天進階版（每日 8 次、無限追問、決策卦陣對照）＋免費 2027 完整流年命書 1 份。";
  } else if (s.is_pro) {
    // 進階版今日額度（8 次）用完：不再講分享 +1，也不再叫他解鎖已有的進階版
    title = en ? `You've used today's ${s.daily_limit} Pro readings` : `今日 ${s.daily_limit} 次進階解卦已用完`;
    desc = en
      ? "Your Pro allowance resets tomorrow. You can keep inviting friends in the meantime: 3 friends extend Pro to 30 days, and 5 earn a founding seat."
      : "進階版額度明天重置。等待期間可以繼續贈友一卦：邀滿 3 位進階版延長 30 天，邀滿 5 位成為創始觀變會員。";
  } else {
    // 基本版含分享加碼（4 次）已用完：分享 +1 今日已領，不再重複承諾
    title = en ? "You've used all of today's readings, including the share bonus" : "今日額度已用完（含分享加碼）";
    desc = en
      ? "Today's share bonus is already claimed, and your allowance resets tomorrow. Or gift a reading to a friend: when they finish their first reading, you both unlock 7 days of Pro (8 readings a day, unlimited follow-ups) plus 1 full 2027 Year Ahead Reading, free."
      : "今日分享加碼已領，額度明天重置；或贈友一卦，朋友完成首次解卦後，你與朋友雙雙立即開通 7 天進階版（每日 8 次、無限追問）＋免費 2027 完整流年命書 1 份。";
  }
  if (serverMsg && !en) title = String(serverMsg).slice(0, 60);
  const shareBtn = canSharePlus1
    ? `<button type="button" class="ref-btn-gold" onclick="refTriggerQuickShare()">${en ? "Share a card · +1 reading now" : "分享卦卡・今日立刻 +1 次"}</button>`
    : `<button type="button" class="ref-btn-gold" onclick="refCopyInvite(this)">${en ? `Copy invite link (invited ${Math.min(s.valid_count,5)}/5)` : `複製贈友連結（已邀 ${Math.min(s.valid_count,5)}/5）`}</button>`;
  const secondBtn = canSharePlus1
    ? `<button type="button" class="ref-btn-ghost" onclick="refCopyInvite(this)">${en ? "Copy invite link (1 friend = 7 days Pro)" : "複製贈友連結（邀 1 人解鎖 7 天）"}</button>`
    : `<a class="ref-btn-ghost" href="${refLineShareUrl()}" target="_blank" rel="noopener">${en ? "Gift a reading via LINE" : "用 LINE 贈友一卦"}</a>`;
  return `<div class="ref-card">
    <div class="ref-card-eyebrow">${eyebrow}</div>
    <h3 class="ref-card-title">${esc(title)}</h3>
    <p class="ref-card-desc">${desc}</p>
    <div class="ref-card-actions">${shareBtn}${secondBtn}</div>
    <div class="ref-card-foot">
      <span>${en ? "Your invite code: " : "你的邀請碼："}<b class="ref-card-code">${esc(refMyCode() || (en ? "loading" : "載入中"))}</b>${en ? " (1 friend = 7 days · 3 = 30 days · 5 = founding seat, Pro kept when paid plans launch)" : "（1人7天・3人30天・5人創始席（未來收費時保留進階資格））"}</span>
      <span><a class="ref-card-foot-link" href="/account#refSec">${en ? "See progress &amp; redemption codes →" : "查看進度與兌換碼 →"}</a></span>
    </div>
  </div>`;
}
function renderGearRef() {
  const box = $("gearRefBox");
  if (!box) return;
  const devRow = $("devModeRow");
  if (devRow) devRow.style.display = isDevMode() ? "" : "none";
  const devOff = $("devModeOff");
  if (devOff && !devOff._bound) { devOff._bound = true; devOff.onclick = () => { try { localStorage.removeItem("yw-dev-key"); } catch (e) {} location.reload(); }; }
  if (isDevMode()) {
    box.innerHTML = `<div class="gp-ref-head"><span class="gp-ref-title">${refEn() ? "Developer mode" : "開發者模式"}</span></div>
    <div class="gp-ref-meta">${refEn() ? "Unlimited readings on this device." : "這台裝置次數不限。"}</div>`;
    return;
  }
  const s = REF_STATE;
  if (!s) { box.innerHTML = ""; return; }
  const en = refEn();
  const pct = Math.min(100, Math.round((s.valid_count / 5) * 100));
  const proDays = Math.max(1, Math.ceil((s.pro_until - Date.now() / 1000) / 86400));
  const tierLabel = s.permanent
    ? (en ? `Founding member · Seat #${String(s.founder_seat || 1).padStart(4, "0")}` : `創始觀變會員・第 #${String(s.founder_seat || 1).padStart(4, "0")} 席`)
    : (s.is_pro
      ? (en ? `Pro (${proDays} day${proDays > 1 ? "s" : ""} left)` : `觀變進階版（剩 ${proDays} 天）`)
      : (en ? `Free plan (${s.daily_left}/${s.daily_limit} readings left today)` : `基本版（今日剩 ${s.daily_left}/${s.daily_limit} 次）`));
  const meta = en
    ? `${tierLabel} · Invited <b>${Math.min(s.valid_count,5)}</b> / 5 friends${s.ln_left > 0 ? ` · Year Ahead credits: ${s.ln_left}` : ""}`
    : `${tierLabel}・已邀請 <b>${Math.min(s.valid_count,5)}</b> / 5 位${s.ln_left > 0 ? `・命書額度 ${s.ln_left} 份` : ""}`;
  box.innerHTML = `<div class="gp-ref-head"><span class="gp-ref-title">${en ? "Gift a reading" : "贈友一卦"}</span><span class="gp-ref-code">${esc(s.ref_code)}</span></div>
    <div class="gp-ref-meta">${meta}</div>
    <div class="gp-ref-bar"><i style="width:${pct}%"></i></div>
    <button type="button" class="gp-ref-btn" onclick="refCopyInvite(this)">${en ? "Copy invite link" : "複製贈友連結"}</button>
    <a class="gp-ref-link" href="/account#refSec">${en ? "See full progress &amp; unlock your free Year Ahead Reading →" : "查看完整進度與免費解鎖命書 →"}</a>`;
}
function renderQuota() {
  const box = $("quotaBox");
  if (!box) return;
  if (isDevMode()) {
    box.innerHTML = `<div class="ref-bar"><span>${refEn() ? "Developer mode · <b>unlimited</b> readings" : "開發者模式・次數<b>不限</b>"}</span></div>`;
    return;
  }
  if (!REF_STATE) { box.innerHTML = ""; return; }
  const en = refEn();
  const s = REF_STATE;
  if (s.permanent) {
    box.innerHTML = en
      ? `<div class="ref-bar"><span>Founding member <b>Seat #${String(s.founder_seat || 1).padStart(4, "0")}</b> · <b>${s.daily_left}</b>/${s.daily_limit} readings left today</span><a class="ref-bar-btn" href="/account#refSec">Membership</a></div>`
      : `<div class="ref-bar"><span>創始觀變會員 <b>第 #${String(s.founder_seat || 1).padStart(4, "0")} 席</b>・今日剩 <b>${s.daily_left}</b>/${s.daily_limit} 次</span><a class="ref-bar-btn" href="/account#refSec">會員進度</a></div>`;
    return;
  }
  if (s.is_pro) {
    const days = Math.max(1, Math.ceil((s.pro_until - Date.now() / 1000) / 86400));
    box.innerHTML = en
      ? `<div class="ref-bar"><span>Pro (${days} day${days > 1 ? "s" : ""} left) · <b>${s.daily_left}</b>/${s.daily_limit} readings left today · Invited <b>${Math.min(s.valid_count,5)}/5</b></span><button type="button" class="ref-bar-btn" onclick="refCopyInvite(this)">Gift a reading</button></div>`
      : `<div class="ref-bar"><span>觀變進階版（剩 ${days} 天）・今日剩 <b>${s.daily_left}</b>/${s.daily_limit} 次・已邀請 <b>${Math.min(s.valid_count,5)}/5</b></span><button type="button" class="ref-bar-btn" onclick="refCopyInvite(this)">贈友一卦</button></div>`;
    return;
  }
  const bonusHint = en
    ? (s.share_bonus_claimed ? "today's share bonus claimed" : "share a card for +1 today")
    : (s.share_bonus_claimed ? "今日分享加碼已領" : "分享圖卡立刻 +1 次");
  box.innerHTML = en
    ? `<div class="ref-bar"><span>Free readings left today: <b>${s.daily_left}</b>/${s.daily_limit} · ${bonusHint}</span><button type="button" class="ref-bar-btn" onclick="refCopyInvite(this)">Invite 1 friend: 7 days Pro + Year Ahead Reading</button></div>`
    : `<div class="ref-bar"><span>今日免費解卦剩 <b>${s.daily_left}</b>/${s.daily_limit} 次・${bonusHint}</span><button type="button" class="ref-bar-btn" onclick="refCopyInvite(this)">贈友 1 位解鎖 7 天＋命書</button></div>`;
}
function renderQuotaMember() {
  // 2026-10-11：登入制已退役，僅 grandfather 舊會話；新用戶走兌換碼
  const box = $("quotaBox");
  const en = refEn();
  if (ME.plan === "monthly") {
    box.innerHTML = en
      ? `Monthly member · unlimited readings <span style="color:var(--ink2);font-size:.85rem;">valid until ${new Date(ME.expiresAt * 1000).toLocaleDateString("en-US")}</span>`
      : `月訂會員・無限解卦 <span style="color:var(--ink2);font-size:.85rem;">有效期至 ${new Date(ME.expiresAt * 1000).toLocaleDateString("zh-TW")}</span>`;
    return;
  }
  const parts = [];
  if (ME.freeLeft > 0) parts.push(en ? `Free this month: <b style="font-size:1.5rem;">${ME.freeLeft}</b>` : `本月免費 <b style="font-size:1.5rem;">${ME.freeLeft}</b> 次`);
  if (ME.credits > 0) parts.push(en ? `Single-reading credits left: <b style="font-size:1.5rem;color:var(--cinnabar);">${ME.credits}</b>` : `單次包剩餘 <b style="font-size:1.5rem;color:var(--cinnabar);">${ME.credits}</b> 次`);
  if (!parts.length) {
    box.innerHTML = refUnlockCardHTML("daily_quota_exhausted");
    return;
  }
  box.innerHTML = parts.join(en ? " · " : "・");
}

async function goAI() {
const btn = $("goAI"); const btnTxt = btn.textContent;
btn.disabled = true; btn.textContent = "解卦中…";
/* 先請 AI 判斷是否需要釐清 */
$("aiOut").innerHTML = `<div class="loading"><div class="hexload"><i></i><i></i><i></i><i></i><i></i><i></i></div><div>解卦師正在看你的問題…</div></div>`;
try {
  const { ben, zhi, question } = cur;
  const cr = await fetchTimeout(API_BASE + "/divine/clarify", {
    method: "POST", headers: authHeaders(),
    body: JSON.stringify({ lang: LANG, question, topic: curTopic, benGua: { name: ben.name, n: ben.n }, zhiGua: { name: zhi.name, n: zhi.n } })
  }, 15000);
  const cj = await cr.json().catch(() => ({}));
  if (cr.status === 429 || cj.error === "clarify_unavailable") { /* 釐清被擋：直接解卦 */ }
  else {
    const qs = (cj.questions || []).filter(q => q && q.trim());
    if (qs.length) { showClarify(qs, btn, btnTxt); return; }
  }
} catch (e) { /* 釐清失敗就直接解 */ }
runDivine([], btn, btnTxt);
}
function showClarify(qs, btn, btnTxt) {
  $("aiOut").innerHTML = `<div class="clarify-box"><div class="cq-title">解卦前，師父想先問${qs.length === 1 ? "一句" : "兩句"}</div>` +
    qs.map((q, i) => `<div class="cq-item"><div class="cq-q">${esc(q)}</div><input class="cq-a" data-i="${i}" placeholder="簡單回一句，或直接跳過"></div>`).join("") +
    `<div class="cq-btns"><button id="cqSkip" class="btn ghost" style="margin:0;">直接解卦</button><button id="cqGo" class="btn cinnabar" style="margin:0;">這樣解</button></div></div>`;
  const collect = () => qs.map((q, i) => {
    const inp = document.querySelector(`.cq-a[data-i="${i}"]`);
    return { q, a: inp ? inp.value.trim() : "" };
  });
  $("cqSkip").onclick = () => runDivine([], btn, btnTxt);
  $("cqGo").onclick = () => runDivine(collect(), btn, btnTxt);
}
async function runDivine(clarify, btn, btnTxt) {
const AI_STAGES = ["正在觀本卦…", "卦象已成，正在看變爻…", "不急，好答案值得等一下…", "正在把經文翻成白話…", "快好了，正在整理建議…"];
let aiStageI = 0;
$("aiOut").innerHTML = `<div class="loading"><div style="font-size:.8rem;letter-spacing:.3em;color:var(--ink2);margin-bottom:12px;">觀卦中</div><div class="hexload"><i></i><i></i><i></i><i></i><i></i><i></i></div><div id="aiStageTxt">正在觀本卦…</div></div>`;
const aiTimer = setInterval(() => { aiStageI = (aiStageI + 1) % AI_STAGES.length; const el = $("aiStageTxt"); if (el) el.textContent = AI_STAGES[aiStageI]; }, 3000);
try {
const { ben, zhi, yaos, question} = cur;
const moving = yaos.map((y, i) => y.moving? { label: y.label, ben: ben.yao[i].text, zhi: zhi.yao[i].text, zhiLabel: zhi.yao[i].label}: null).filter(Boolean);
const radar = radarPick(ben.name, curTopic);
const r = await fetchTimeout(API_BASE + "/divine", {
method: "POST", headers: authHeaders(),
body: JSON.stringify({
lang: LANG, question, topic: curTopic, clarify,
client_id: clientId(), ref_code: refFromCode() || undefined,
benGua: { name: ben.name, n: ben.n, guaci: ben.guaci, baihua: bhOf(ben.name)},
moving, zhiGua: { name: zhi.name, n: zhi.n, guaci: zhi.guaci, baihua: bhOf(zhi.name)},
histSummary: radar || undefined
})
}, 30000);
if (r.status === 402) {
  clearInterval(aiTimer);
  let errCode = "daily_quota_exhausted", errMsg = "";
  try { const ej = await r.json(); if (ej && ej.error) errCode = ej.error; if (ej && ej.message) errMsg = ej.message; } catch (e) {}
  $("aiOut").innerHTML = refUnlockCardHTML(errCode, errMsg);
  refInit();
  btn.disabled = false; btn.textContent = btnTxt; return;
}
if (r.status === 429) {
  clearInterval(aiTimer);
  let _bm = ""; try { const _bj = await r.json(); _bm = _bj.message || ""; } catch (e) {}
  $("aiOut").innerHTML = `<div class="loading">${esc(_bm || "現在人多，稍等一下再解卦。")}<div style="margin-top:12px;"><button class="btn" id="aiRetry" style="width:auto;padding:10px 26px;letter-spacing:.15em;">再觀一次</button></div></div>`;
  $("aiRetry").onclick = () => runDivine(clarify, btn, btnTxt);
  btn.disabled = false; btn.textContent = btnTxt; return;
}
if (!r.ok) throw new Error("服務暫時忙線中，請稍後再試");
const d = await r.json();
if (!d.xiankuang) throw new Error("解卦內容空白，請再試一次");
if (ME && ME.loggedIn) { loadMe(); }
if (d._ref_reward && d._ref_reward.ok) {
  try { localStorage.removeItem("yiwen_ref_from"); } catch (e) {}
  gaEvent("ref_reward_unlocked", { tier: d._ref_reward.inviter_tier || 1 });
  toast("贈友一卦生效！你與邀請人雙雙解鎖 7 天進階版＋2027 完整命書");
}
refInit();
resetFollow();
const blocks = [["現況", d.xiankuang, "xiankuang"], ["變數", d.bianhua, "bianhua"], ["建議", d.jianyi, "jianyi"], ["提醒", d.tixing, "tixing"]];
function sanzhiHTML(sz) {
  if (!sz || typeof sz !== "object") return "";
  const rows = [];
  if (sz.ju) rows.push(`<div class="sz-row"><span class="sz-tag">觀局</span><p>${esc(sz.ju)}</p></div>`);
  if (sz.shi) rows.push(`<div class="sz-row"><span class="sz-tag bing">取勢</span><p>${esc(sz.shi)}</p></div>`);
  if (sz.xin) rows.push(`<div class="sz-row"><span class="sz-tag xin">懂心</span><p>${esc(sz.xin)}</p></div>`);
  if (!rows.length) return "";
  return `<div class="sz-box"><b>三維指引</b>${rows.join("")}</div>`;
}
const zyHTML = d.sanzhi ? sanzhiHTML(d.sanzhi) : (d.zhiyin ? `<div class="zhiyin-box"><b>問事指引</b><p>${esc(d.zhiyin)}</p></div>` : "");
$("aiOut").innerHTML = `<div class="ai-sec">` + blocks.map((b, i) =>
`<div class="ai-block k-${b[2]}" style="animation-delay:${(i * 0.12).toFixed(2)}s"><h3>${b[0]}</h3><p>${esc(b[1])}</p>${b[2] === "jianyi" ? zyHTML : ""}</div>`).join("") + `<div class="closing">卦已觀畢，心中有數<br><span>決定，永遠在你手上。</span></div></div>`;
if (window.ywTypeBlocks) ywTypeBlocks($("aiOut")); if (window.ywSound) ywSound.bowl();
cur.ai = d; saveHist();
if (radar) {
  $("aiOut").insertAdjacentHTML("beforeend",
    `<div class="rv-radar"><b>卦象複現</b>　${radar.daysAgo} 天前你問「${esc(radar.q.slice(0, 40))}」${radar.ben === ben.name ? "也" : ""}得${esc(radar.ben)}卦${radar.outcome ? `，後來你回報：${esc(radar.outcome)}${radar.note ? `（「${esc(radar.note)}」）` : ""}` : ""}。這次的解卦已把那次的經驗放進來對照。</div>`);
}
showAggLine(ben.name, curTopic);
/* 雙向導流：解卦結果一律附 TaiCalc 試算連結（關鍵字命中給對應工具，否則給通用入口） */
try {
  const tcHit = (typeof DC_TAICALC !== "undefined") ? DC_TAICALC.find(t => t.kw.some(k => (cur.question || "").includes(k))) : null;
  const tcHref = tcHit ? tcHit.url : "https://taicalc.com";
  const tcName = tcHit ? `TaiCalc ${tcHit.name}` : "TaiCalc 試算";
  $("aiOut").insertAdjacentHTML("beforeend",
    `<a class="xlink" href="${tcHref}" target="_blank" rel="noopener">卦看時機，數字看 TaiCalc：${tcName} →</a>` +
    `<a class="xlink" href="/liunian" style="border-color:rgba(217,201,163,.65);color:#e8d5a8;">想看 2027 哪個月最適合出手？免費看你的流年節奏預覽 →</a>`);
} catch {}
clearInterval(aiTimer);
$("shareBtn").disabled = false;
$("askAgain").style.display = "";
} catch (e) {
clearInterval(aiTimer);
$("aiOut").innerHTML = `<div class="loading">解卦失敗，請稍後再試。<div style="margin-top:12px;"><button class="btn" id="aiRetry" style="width:auto;padding:10px 26px;letter-spacing:.15em;">再觀一次</button></div></div>`;
$("aiRetry").onclick = () => runDivine(clarify, btn, btnTxt);
}
btn.disabled = false; btn.textContent = btnTxt;
}
const esc = s => String(s == null? "": s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

/* ---------- 歷史 ---------- */
function saveHist() {
let h = []; try { h = JSON.parse(localStorage.getItem("yiwen_hist") || "[]");} catch {}
if (!cur.histId) cur.histId = (crypto.randomUUID ? crypto.randomUUID() : "h" + Date.now() + Math.random().toString(36).slice(2, 8));
const entry = { id: cur.histId, q: cur.question, topic: curTopic || "", ben: cur.ben.name, benN: cur.ben.n, zhi: cur.zhi.name, zhiN: cur.zhi.n, at: cur.at, ai: cur.ai || null};
const _ex = h.findIndex(x => x.id === entry.id);
if (_ex >= 0) h[_ex] = { ...h[_ex], ...entry }; else h.unshift(entry);
setHist(h);
renderHist();
renderGuali();
if (!cur._rvRegistered) { cur._rvRegistered = true; registerReview(entry); }
if (ME && ME.loggedIn) {
fetchTimeout(API_BASE + "/api/history/add", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ item: entry }) }).catch(() => {});
}
}
/* 登入後把本地歷史同步上雲（每頁載入一次） */
let _synced = false;
async function syncHistory() {
if (_synced || !(ME && ME.loggedIn)) return;
_synced = true;
try {
const h = getHist();
if (!h.length) return;
await fetchTimeout(API_BASE + "/api/history/sync", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: h }) });
} catch (e) {}
}
/* ---------- 回頭看這一卦 ---------- */
const RV_DUE = 30 * 86400 * 1000;
const RV_LABEL = { hit: "應驗了", part: "部分應驗", miss: "沒發生", pending: "還在發展中" };
function getHist() { try { return JSON.parse(localStorage.getItem("yiwen_hist") || "[]");} catch { return []; } }
function setHist(h) { localStorage.setItem("yiwen_hist", JSON.stringify(h.slice(0, 30))); }
/* ---------- 驗卦回訪（Wave 3）：7/30 天回訪＋複現雷達＋匿名聚合 ---------- */
function clientId() {
  let id = null; try { id = localStorage.getItem("yiwen_client_id"); } catch (e) {}
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : "c" + Date.now() + Math.random().toString(36).slice(2, 10)); try { localStorage.setItem("yiwen_client_id", id); } catch (e) {} }
  return id;
}
const RV3_LABEL = { smooth: "順利", stuck: "卡住", pending: "還沒結果" };
const RV3_LEGACY = { hit: "順利", part: "部分順利", miss: "卡住", pending: "還沒結果" };
function rvStageOf(x, now) {
  if (x.rv) return 0; // 舊版回顧已完成
  const age = now - (x.at || 0);
  if (age >= 30 * 86400000 && !x.rv30 && !(x.rv7 && x.rv7.closed)) return 30;
  if (age >= 7 * 86400000 && !x.rv7 && !x.rv30) return 7;
  return 0;
}
function rvOutcomeOf(x) {
  if (x.rv30) return { label: RV3_LABEL[x.rv30.r] || "", note: x.rv30.note || "" };
  if (x.rv7) return { label: RV3_LABEL[x.rv7.r] || "", note: x.rv7.note || "" };
  if (x.rv) return { label: RV3_LEGACY[x.rv.r] || "", note: x.rv.note || "" };
  return null;
}
async function registerReview(entry) {
  try {
    await fetchTimeout(API_BASE + "/api/review/register", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId(), hist_id: entry.id, q: entry.q, topic: entry.topic || "", ben: entry.ben, zhi: entry.zhi, at: Math.floor(entry.at / 1000), action: entry.action || null }) });
    bindPushClient();
  } catch (e) {}
}
async function bindPushClient() {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    const reg = await navigator.serviceWorker.getRegistration("/sw.js") || await navigator.serviceWorker.register("/sw.js");
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    const j = sub.toJSON();
    let birth = ""; try { birth = localStorage.getItem("yiwen_birth") || ""; } catch (e) {}
    await fetchTimeout(API_BASE + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, client_id: clientId(), birth }) });
  } catch (e) {}
}
function radarPick(benName, topic) {
  const now = Date.now();
  const cands = getHist().filter(x => x.at && now - x.at <= 365 * 86400000 && x.at < now - 3600000);
  if (!cands.length) return null;
  let best = null, bestScore = 0;
  for (const x of cands) {
    let s = 0;
    if (x.ben === benName) s += 3;
    if (topic && x.topic === topic) s += 2;
    if (rvOutcomeOf(x)) s += 1;
    if (s > bestScore) { bestScore = s; best = x; }
  }
  if (!best || bestScore < 2) return null;
  const oc = rvOutcomeOf(best);
  return { ben: best.ben, benN: best.benN || "", zhi: best.zhi, topic: best.topic || "", q: best.q || "",
    daysAgo: Math.floor((now - best.at) / 86400000), outcome: oc ? oc.label : "", note: oc ? oc.note : "" };
}
let _rvCardIdx = -1, _rvCardStage = 0;
function renderReviewCard(focusId) {
  const card = $("reviewCard"), box = $("reviewBox");
  if (!card || !box) return;
  const now = Date.now();
  const h = getHist();
  const pending = h.map((x, i) => ({ x, i, stage: rvStageOf(x, now) })).filter(p => p.stage);
  if (!pending.length) { card.dataset.shown = "0"; card.style.display = "none"; return; }
  card.dataset.shown = "1";
  let pick = pending[0];
  if (focusId) { const f = pending.find(p => p.x.id === focusId); if (f) pick = f; }
  _rvCardIdx = pick.i; _rvCardStage = pick.stage;
  const x = pick.x;
  const days = Math.floor((now - x.at) / 86400000);
  const stageQ = pick.stage === 7 ? "事情動起來了嗎？" : "結果和當初的判斷差多少？";
  const actionRow = x.action ? `<label class="rv-check"><input type="checkbox" id="rvActionDone" ${x.actionDone ? "checked" : ""}><span class="rv-check-text">微行動「${esc(x.action)}」我做了</span></label>` : "";
  card.style.display = (typeof curTab === "undefined" || curTab === "daily" || curTab === "hist") ? "" : "none";
  box.innerHTML = `
    <div class="rv-card-q">「${esc((x.q || "").slice(0, 60))}」</div>
    <div class="rv-card-meta">${days} 天前・第${x.benN || ""}卦 ${esc(x.ben)}${x.zhi && x.zhi !== x.ben ? " → " + esc(x.zhi) : ""}${x.topic ? "・" + esc(x.topic) : ""}</div>
    <div class="rv-stage-q">${stageQ}</div>
    <div class="rv-opts3" id="rvOpts3">
      <button data-r="smooth">順利</button><button data-r="stuck">卡住</button><button data-r="pending">還沒結果</button>
    </div>
    ${actionRow}
    <input class="rv-note" id="rvNote3" placeholder="一句話心得（可不填）" maxlength="100">
    <label class="rv-check"><input type="checkbox" id="rvOptin"><span class="rv-check-text">同意匿名統計（只計卦象×領域×結果，不含問題文字）</span></label>
    <button class="btn rv-submit" id="rvSubmit3">送出回訪</button>
    ${pending.length > 1 ? `<div class="rv-more">還有 ${pending.length - 1} 筆待回訪，送出後自動顯示下一筆。</div>` : ""}
    <div class="hint" style="margin-top:8px;">回訪只綁這台裝置的匿名編號，占問記錄只有你看得到。${pick.stage === 7 ? "選「順利」代表這件事告一段落，30 天後就不再打擾你。" : ""}</div>`;
  box.querySelector("#rvOpts3").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    box.querySelectorAll("#rvOpts3 button").forEach(x2 => x2.classList.toggle("on", x2 === b));
  });
  box.querySelector("#rvSubmit3").onclick = submitReviewCard;
}
async function submitReviewCard() {
  const box = $("reviewBox");
  const sel = box.querySelector("#rvOpts3 button.on");
  if (!sel) { toast("先選一個結果"); return; }
  const h = getHist();
  const x = h[_rvCardIdx];
  if (!x) return;
  const r = sel.dataset.r;
  const note = box.querySelector("#rvNote3").value.trim().slice(0, 100);
  const adEl = box.querySelector("#rvActionDone");
  const actionDone = adEl ? (adEl.checked ? 1 : 0) : null;
  const rec = { r, note, at: Date.now() };
  if (_rvCardStage === 7) { rec.closed = r === "smooth"; x.rv7 = rec; } else x.rv30 = rec;
  if (actionDone !== null) x.actionDone = !!actionDone;
  setHist(h);
  try {
    await fetchTimeout(API_BASE + "/api/review/answer", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId(), hist_id: x.id, stage: _rvCardStage, result: r, note, action_done: actionDone, optin: box.querySelector("#rvOptin").checked }) });
  } catch (e) {}
  toast("回訪完成，謝謝你跟卦對答案");
  renderHist();
  renderReviewCard();
}
async function showAggLine(benName, topic) {
  try {
    const r = await fetchTimeout(API_BASE + `/api/review/agg?ben=${encodeURIComponent(benName)}&topic=${encodeURIComponent(topic || "")}`);
    const d = await r.json();
    if (d && d.n >= 30) {
      $("aiOut").insertAdjacentHTML("beforeend",
        `<div class="rv-agg">本站匿名統計：問${topic ? esc(topic) : "事"}得${esc(benName)}卦的 ${d.n} 位使用者中，${d.smooth} 位後來回報順利、${d.stuck} 位卡住（僅供參考，不是機率保證）。</div>`);
    }
  } catch (e) {}
}
let _statsCache = null;
async function renderStats() {
const el = $("cloudStat");
if (!el || !(ME && ME.loggedIn)) { if (el) el.innerHTML = ""; return; }
try {
if (!_statsCache) {
const r = await fetchTimeout(API_BASE + "/api/stats", { credentials: "include" });
_statsCache = await r.json();
}
const s = _statsCache;
if (!s || !s.total) { el.innerHTML = ""; return; }
const gua = (s.topGua || []).map(g => `${g.name}×${g.c}`).join("、");
const tp = (s.topics || []).map(g => `${g.name}×${g.c}`).join("、");
el.innerHTML = `<div class="rv-stat">☁️ 雲端同步中・累計占卦 ${s.total} 次` +
(gua ? `<br>最常得：${gua}` : "") + (tp ? `<br>常問主題：${tp}` : "") + `</div>`;
} catch (e) {}
}
let histExpanded = false;
function renderHist() {
const h = getHist();
if (!h.length) { $("histList").innerHTML = '<div class="hint">還沒有占問記錄。示範：問「該不該接新專案」起一卦，這裡就會留下卦象與解讀，7 天後還能回來驗卦。</div><button class="btn" type="button" onclick="switchTab(\'ask\')" style="max-width:480px;">去問事起第一卦</button>'; $("histCard").dataset.shown = "1"; if (typeof curTab === "undefined" || curTab === "hist") $("histCard").style.display = ""; return; }
$("histCard").dataset.shown = "1";
if (typeof curTab === "undefined" || curTab === "hist") $("histCard").style.display = "";
const now = Date.now();
const reviewed = h.filter(x => x.rv || x.rv7 || x.rv30);
const hit = h.filter(x => (x.rv && x.rv.r === "hit") || (x.rv30 && x.rv30.r === "smooth") || (x.rv7 && x.rv7.closed)).length;
const stat = reviewed.length ? `<div class="rv-stat">已驗卦 ${reviewed.length} 筆・${hit} 筆順利</div>` : "";
const showAll = histExpanded || h.length <= 5;
const items = showAll ? h : h.slice(0, 5);
const toggleBtn = h.length > 5 ? `<button class="hist-toggle" id="histToggle">${showAll ? "收合" : "展開全部 " + h.length + " 筆"}</button>` : "";
$("histList").innerHTML = `<div id="cloudStat"></div>` + stat + items.map((x, i) => {
let act;
const stg = rvStageOf(x, now);
if (x.rv30) act = `<span class="rv-badge ${x.rv30.r === "smooth" ? "hit" : x.rv30.r === "stuck" ? "miss" : "pending"}">驗卦：${RV3_LABEL[x.rv30.r]}</span>`;
else if (x.rv7 && x.rv7.closed) act = `<span class="rv-badge hit">驗卦：順利結案</span>`;
else if (stg) act = `<button class="rv-btn" onclick="gotoReviewCard()">驗卦回訪</button>`;
else if (x.rv) act = `<span class="rv-badge ${x.rv.r}">${RV_LABEL[x.rv.r]}</span>`;
else if (x.rv7) act = `<span class="rv-badge pending">7 天回訪：${RV3_LABEL[x.rv7.r]}・30 天再看</span>`;
else act = `<span class="rv-wait">${Math.max(1, Math.ceil((7 * 86400000 - (now - x.at)) / 86400000))}天後驗卦回訪</span>`;
return `<div class="hist-item${x.ai ? " solved" : ""}"><span class="t">${new Date(x.at).toLocaleString("zh-TW")}</span><b>${guaLinesHTML(x.ben, null, true)} ${x.ben}</b> → ${x.zhi}<br><span style="color:var(--ink2);font-size:.88rem;">${esc(x.q.slice(0, 40))}</span><div style="margin-top:6px;">${act}</div></div>`;
}).join("") + toggleBtn;
const tg = $("histToggle");
if (tg) tg.onclick = () => { histExpanded = !histExpanded; renderHist(); };
renderStats();
}
$("histClear").onclick = () => {
  if (!confirm("確定清除全部占問記錄？此動作無法復原。")) return;
  localStorage.removeItem("yiwen_hist");
  histExpanded = false;
  renderHist();
  toast("占問記錄已清除");
};
let _rvIdx = null;
function openReview(i) {
_rvIdx = i;
let m = $("rvModal");
if (!m) {
m = document.createElement("div");
m.id = "rvModal";
m.innerHTML = `<div class="cardmodal-bg"></div><div class="cardmodal-box" style="text-align:left;">
<div style="font-size:1.05rem;letter-spacing:.12em;margin-bottom:4px;">回頭看這一卦</div>
<div class="hint">後來事情怎麼發展？誠實面對，卦才會越看越準。</div>
<div class="rv-opts">${Object.keys(RV_LABEL).map(k => `<button data-r="${k}">${RV_LABEL[k]}</button>`).join("")}</div>
<input id="rvNote" placeholder="一句話心得（可不填）" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line);border-radius:8px;font-size:.95rem;font-family:inherit;margin-top:10px;background:#fffdf8;">
<div class="cardmodal-actions"><button id="rvSubmit" class="btn">送出回顧</button><button id="rvClose" class="btn ghost">取消</button></div>
</div>`;
document.body.appendChild(m);
m.querySelector(".cardmodal-bg").onclick = closeReview;
m.querySelector("#rvClose").onclick = closeReview;
m.querySelector("#rvOpts") || m.querySelector(".rv-opts").addEventListener("click", e => {
const b = e.target.closest("button"); if (!b) return;
m.querySelectorAll(".rv-opts button").forEach(x => x.classList.toggle("on", x === b));
});
m.querySelector("#rvSubmit").onclick = submitReview;
}
m.querySelectorAll(".rv-opts button").forEach(x => x.classList.remove("on"));
m.querySelector("#rvNote").value = "";
m.classList.add("open");
}
function closeReview() { const m = $("rvModal"); if (m) m.classList.remove("open"); }
function submitReview() {
const m = $("rvModal");
const sel = m.querySelector(".rv-opts button.on");
if (!sel) { toast("先選一個結果"); return; }
const h = getHist();
if (!h[_rvIdx]) return;
h[_rvIdx].rv = { at: Date.now(), r: sel.dataset.r, note: m.querySelector("#rvNote").value.trim().slice(0, 100) };
setHist(h); closeReview(); renderHist();
toast("回顧完成");
}

/* ---------- 追問 ---------- */
let followHist = [];
function resetFollow() {
followHist = [];
$("followList").innerHTML = ""; $("followQ").value = "";
$("followWrap").style.display = "";
renderFollowHint();
}
function renderFollowHint() {
const el = $("followHint");
if (!el) return;
if (REF_STATE && !REF_STATE.is_pro) {
  el.textContent = followHist.length >= 2
    ? "基本版每卦含 1 輪追問（計入今日額度）；贈友 1 位完成首卦即解鎖 7 天進階追問"
    : "想到什麼就繼續問（基本版每卦含 1 輪追問，計入今日額度）";
  return;
}
el.textContent = "想到什麼就繼續問（追問計入今日額度）";
}
async function sendFollow() {
const q = $("followQ").value.trim();
if (!q) { toast("先寫下你想追問的事（追問計入今日額度）"); $("followQ").focus(); return; }
if (!cur || !cur.ai) return;
const logged = ME && ME.loggedIn;

const btn = $("followBtn");
btn.disabled = true;
$("followList").insertAdjacentHTML("beforeend", `<div class="f-q">追問：${esc(q)}</div><div class="f-a">正在看…</div>`);
const _fqEl = $("followList").lastElementChild.previousElementSibling, _faEl = $("followList").lastElementChild;
try {
const r = await fetchTimeout(API_BASE + "/divine/follow", {
method: "POST", headers: authHeaders(),
body: JSON.stringify({
lang: LANG, question: cur.question, topic: curTopic,
client_id: clientId(), hist_id: cur.histId || (cur.histId = (crypto.randomUUID ? crypto.randomUUID() : "h" + Date.now())),
benGua: { name: cur.ben.name, n: cur.ben.n, guaci: cur.ben.guaci, baihua: bhOf(cur.ben.name) },
zhiGua: { name: cur.zhi.name, n: cur.zhi.n, guaci: cur.zhi.guaci, baihua: bhOf(cur.zhi.name) },
moving: cur.yaos.map((y, i) => y.moving ? { label: y.label, ben: cur.ben.yao[i].text, zhi: cur.zhi.yao[i].text, zhiLabel: cur.zhi.yao[i].label } : null).filter(Boolean),
prev: cur.ai.jianyi || "", history: followHist, follow: q
})
}, 30000);
if (r.status === 402 || r.status === 429) {
let _em = "", _code = ""; try { const _ej = await r.json(); _em = _ej.message || ""; _code = _ej.error || ""; } catch (e) {}
if (r.status === 429) { if (_fqEl) _fqEl.remove(); if (_faEl && _faEl.isConnected) _faEl.remove(); toast(_em || "現在人多，追問稍後再送（輸入還留著）"); btn.disabled = false; return; }
_faEl.outerHTML = refUnlockCardHTML(_code || "need_pro_follow", _em);
btn.disabled = false; return;
}
if (!r.ok) throw new Error("busy");
const d = await r.json();
$("followQ").value = "";
followHist.push({ role: "user", text: q }, { role: "ai", text: d.answer });
if (logged) loadMe();
renderFollow();
const _fa=$("followList").lastElementChild; if(_fa&&window.ywType) ywType(_fa,d.answer); if(window.ywSound) ywSound.chime();
} catch (e) {
if (_fqEl) _fqEl.remove(); if (_faEl && _faEl.isConnected) _faEl.remove();
toast("追問沒送出去，輸入還留著，稍後再按一次");
}
btn.disabled = false;
}
function renderFollow() {
let h = "";
for (let i = 0; i < followHist.length; i += 2)
h += `<div class="f-q">追問：${esc(followHist[i].text)}</div><div class="f-a">${esc(followHist[i + 1].text)}</div>`;
$("followList").innerHTML = h;
renderFollowHint();
}
$("followBtn").addEventListener("click", sendFollow);
$("followQ").addEventListener("keydown", e => { if (e.key === "Enter") sendFollow(); });

/* ---------- 分享圖卡 ---------- */
async function shareCard() {
if (!cur) return;
if (window.__guaRevealDone) await window.__guaRevealDone; /* 圖卡等卦名定格後才擷取 */
const c = $("shareCanvas"), x = c.getContext("2d");
const W = 1080, H = 1350;
const ls = v => { try { x.letterSpacing = v; } catch (e) {} };
await cardFont();
await cardBase(x, W, H, `img/gua/${String(cur.ben.n).padStart(2, "0")}.webp`, 520);
x.textAlign = "center";
ls("8px"); x.fillStyle = "#f3ecdc"; x.font = `34px ${CARD_SERIF}`;
x.fillText("易 問 ・ 問事起卦", W / 2, 120);
const bits = cur.yaos.map(y => y.yang ? 1 : 0);
const moving = cur.yaos.map(y => !!y.moving);
const yEnd = cardYao(x, W / 2, 520, bits, moving);
cardName(x, W, `${guaLabel(cur.ben.n, cur.ben.name)}`, yEnd + 88);
ls("4px"); x.fillStyle = "#b9bfae"; x.font = `30px ${CARD_SERIF}`;
x.fillText(`${cur.ben.lower_trigram}下${cur.ben.upper_trigram}上`, W / 2, yEnd + 134);
ls("3px"); x.fillStyle = "#d9c9a3"; x.font = `28px ${CARD_SERIF}`;
x.fillText("卦音・我今天的卦是這樣唱的", W / 2, yEnd + 180);
const waveEnd = window.GuaYin ? GuaYin.drawWave(x, W / 2, yEnd + 192, 730, 92, bits, moving) : yEnd + 310;
ls("0px"); x.fillStyle = "#f3ecdc"; x.font = `32px ${CARD_SERIF}`;
let yy = waveEnd + 56;
wrapLinesC(x, "問：" + cur.question, 840, 2).forEach(ln => { x.fillText(ln, W / 2, yy); yy += 48; });
if (cur.ai && cur.ai.jianyi) {
  x.fillStyle = "#d9c9a3"; x.font = `34px ${CARD_SERIF}`;
  wrapLinesC(x, cur.ai.jianyi, 840, 2).forEach(ln => { x.fillText(ln, W / 2, yy + 14); yy += 52; });
}
await cardSeal(x, W, H);
cardFooter(x, W, H);
showCardPreview(c.toDataURL("image/png"), `易問_${cur.ben.name}.png`, `我今天的卦是這樣唱的——第${cur.ben.n}卦・${cur.ben.name}卦。點開就能聽這一卦的聲音，心裡有事也可以自己問一卦：https://yiwen64.com/?gua=${cur.ben.n}&utm_source=share&utm_medium=card&utm_campaign=ask${refMyCode() ? "&ref=" + refMyCode() : ""}`, "ask", { bits, moving, name: cur.ben.name });
refClaimShareBonus("divine_card");
}

/* ---------- v3：每日一卦 ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const REFLECT_Q = {"乾":"今天我主動創造了什麼價值？","坤":"我是否包容接納了不同的聲音？","屯":"面對混亂，我先整理了哪一項？","蒙":"今天我主動請教過什麼問題？","需":"我是否在等待中做好準備工作？","訟":"爭執時我有沒有先冷靜思考？","師":"帶領團隊時我是否以身作則？","比":"我有主動關心身邊夥伴嗎？","小畜":"小進展我有沒有記錄下來？","履":"行動前我是否評估過風險？","泰":"順遂時我有保持謙遜嗎？","否":"困境中我是否守住底線？","同人":"今天我與誰建立了真誠連結？","大有":"資源豐富時我有分享給他人嗎？","謙":"成果出來時我有保持謙遜、不居功嗎？","豫":"快樂氛圍中我有把握分寸嗎？","隨":"跟隨趨勢時我守住初心了嗎？","蠱":"發現問題我是否從自身改起？","臨":"臨近目標我有檢視細節嗎？","觀":"今天我透過觀察學到了什麼？","噬嗑":"處理糾結我是否果斷切入？","賁":"修飾外表時我保留真實嗎？","剝":"局勢走低我怎麼保護核心？","復":"偏離軌道後我多久回頭？","无妄":"今天我做了多少不計較的事？","大畜":"積累能量時我有規劃方向嗎？","頤":"我今天養護了身心靈哪一項？","大過":"壓力過大時我有尋求支撐嗎？","坎":"陷入重複困境我嘗試新法了嗎？","離":"專注當下我是否依附正確事物？","咸":"互動中我有真誠感應對方嗎？","恒":"今天我堅持完成了什麼小事？","遯":"該退場時我有體面離開嗎？","大壯":"力量強盛時我有克制衝動嗎？","晉":"進步明顯時我有回饋支持者嗎？","明夷":"處於低調期我如何保存火種？","家人":"今天家裡溝通有溫度嗎？","睽":"意見不合時我找到共同點嗎？","蹇":"遇阻礙我是否尋求長輩建議？","解":"鬆綁後我有立即整理善後嗎？","損":"主動犧牲小利換來大安穩嗎？","益":"今天我給誰帶來實質幫助？","夬":"果斷決定後我有溝通說明嗎？","姤":"意外相遇我是否把握邊界？","萃":"群體聚會我有貢獻凝聚力嗎？","升":"循序漸進中我穩住每一步嗎？","困":"受困境中我守住誠信沒抱怨嗎？","井":"資源共享時我有維護公共設施嗎？","革":"變革時機成熟我果斷行動了嗎？","鼎":"新架構建立我有重新定位嗎？","震":"突發狀況我保持鎮定應對了嗎？","艮":"該停下時我有適時止步嗎？","漸":"長期目標今天前進一小步嗎？","歸妹":"合作關係我是否平等尊重？","豐":"成果豐碩時我有防微杜漸嗎？","旅":"在外漂泊我有安頓好自己嗎？","巽":"柔和滲透中我有堅持方向嗎？","兌":"今天我帶給誰愉悅心情？","渙":"僵局化解我是否主動破冰？","節":"制定規範我有留彈性空間嗎？","中孚":"言行一致讓誰感受到可信？","小過":"小事超前部署我有避免大錯嗎？","既濟":"大功告成我有防備尾聲亂象嗎？","未濟":"接近成功我是否更謹慎收尾？"};
/* 今日觀變・四維度（時機／警醒／定位／節奏，按日期輪轉） */
const GUANBIAN_DIM = [
  { tag: "時機", text: "潛龍勿用——不是每一天都要衝。先看清時機站在哪一邊，該蓄力時蓄力，出手才有分量。" },
  { tag: "警醒", text: "亢龍有悔——順的時候最容易看不見坑。登高記得看腳下，滿的時候留三分。" },
  { tag: "定位", text: "各安其位——很多煩惱來自站錯位置。先問自己該站在哪裡，再問往哪裡走。" },
  { tag: "節奏", text: "時行時止——快不一定贏，慢不一定輸。節奏對了，力氣才花在刀口上。" },
];
const GUANBIAN_DIM_EN = [
  { tag: "Timing", text: "The hidden dragon does not act — not every day is for charging. See which side timing stands on; store strength when it is time to store, and your move will carry weight." },
  { tag: "Caution", text: "The soaring dragon has regrets — smooth days hide the pits best. When you climb high, watch your feet; when things are full, leave room." },
  { tag: "Position", text: "Each in its place — much worry comes from standing in the wrong spot. Ask where you should stand before asking where to go." },
  { tag: "Rhythm", text: "Move in season, stop in season — fast does not always win, slow does not always lose. With the right rhythm, strength lands where it counts." },
];
let DAILY = null;
function renderDaily() {
  const now = new Date();
  const _tw = twParts(now);
  const seed = _tw.y * 10000 + _tw.m * 100 + _tw.d;
  const { g, mv: yi } = glGuaForDate(now); /* 與圓盤/卦歷/專頁同一卦（2026-12-25 對齊） */
  DAILY = { g, yi, date: now };
  const wd = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];
  $("dailyDate").textContent = fmtDate(now, true);
  $("dailyHex").innerHTML = guaLinesHTML(g.name);
  $("dailyName").textContent = `${guaLabel(g.n, g.name)}`;
  if (window.GuaYin) GuaYin.mount($("guayinDaily"), { bits: yaoBitsOf(g.name),
    moving: [0,1,2,3,4,5].map(i => i === yi), name: g.name, n: g.n, variant: "daily" });
  $("dailyGuaci").textContent = g.guaci;
  const dim = GUANBIAN_DIM[seed % 4];
  const yao = g.yao[yi];
  if (isEN()) {
    $("dailyBaihua").textContent = plainEnOf(g);
    $("dailyQs").innerHTML = `<b>Today's note</b><br>${esc((GUA_EN[g.n] || {}).keyword ? "Keywords: " + GUA_EN[g.n].keyword + "." : "")}`;
    const dimEn = GUANBIAN_DIM_EN[seed % 4];
    $("dailyDim").innerHTML = `<b>Watching change today · ${dimEn.tag}</b><br>${esc(dimEn.text)}`;
    $("dailyReflect").innerHTML = `<span class="rq-tag">One question</span>What is this hexagram asking you to notice today?`;
    $("dailyYao").innerHTML = `Line of the day · <b>Line ${yi + 1}</b> 「${esc(yao.text)}」`;
  } else {
    $("dailyBaihua").textContent = bhOf(g.name);
    $("dailyQs").innerHTML = `<b>今日啟示</b><br>${esc(qsOf(g.name))}`;
    $("dailyDim").innerHTML = `<b>今日觀變・${dim.tag}</b><br>${esc(dim.text)}`;
    $("dailyReflect").innerHTML = `<span class="rq-tag">一問</span>${esc(REFLECT_Q[g.name] || "")}`;
    $("dailyYao").innerHTML = `今日之爻・<b>${yao.label}</b>「${esc(yao.text)}」`;
  }
  const RHYTHM = [["元・開始","事情在起頭，今天適合播種、起步，不求立刻有結果"],["元・開始","剛站穩一點，今天適合把起步的事做扎實"],["亨・貫通","走到中段，今天適合把卡住的地方打通、跟人把話說開"],["亨・貫通","跨進新局面，今天適合推進，但留一步看反應"],["利・收穫","位置正好，今天適合收成、把成果落袋為安"],["貞・守成","走到尾聲，今天適合收尾守成，為下一輪留力氣"]];
  const RHYTHM_EN = [["Yuan · Beginning","Things are at the start today — sow and set out, without demanding results at once"],["Yuan · Beginning","Just finding your footing today — make the first steps solid"],["Heng · Opening through","Midway today — unblock what is stuck and say what needs saying"],["Heng · Opening through","Entering new ground today — push forward, but leave a step to watch the response"],["Li · Harvest","Well placed today — gather the results and put them safely away"],["Zhen · Holding","Near the end today — wrap up and hold, saving strength for the next round"]];
  const rh = (isEN() ? RHYTHM_EN : RHYTHM)[yi];
  const dr = $("dailyRhythm");
  if (dr) dr.innerHTML = isEN() ? `Today's rhythm · <b>${rh[0]}</b>: ${rh[1]}. (Four stages: beginning → opening through → harvest → holding)`
    : `今日節奏・<b>${rh[0]}</b>：${rh[1]}。（元亨利貞四階段：開始→貫通→收穫→守成）`;
}
function wrapLinesC(x, text, maxW, maxLines) {
  const lines = []; let line = "";
  for (const ch of text) {
    if (x.measureText(line + ch).width > maxW) { lines.push(line); line = ch; }
    else line += ch;
    if (lines.length === maxLines) { line = ""; break; }
  }
  if (line) lines.push(line);
  const consumed = lines.join("").length;
  if (consumed < text.length && lines.length) lines[lines.length - 1] += "…";
  return lines.slice(0, maxLines);
}
async function dailyCard() {
  if (!DAILY) return;
  const { g, yi, date } = DAILY;
  const c = $("shareCanvas"), x = c.getContext("2d");
  const W = 1080, H = 1350;
  const ls = v => { try { x.letterSpacing = v; } catch (e) {} };
  await cardFont();
  await cardBase(x, W, H, `img/gua/${String(g.n).padStart(2, "0")}.webp`, 520);
  x.textAlign = "center";
  ls("10px"); x.fillStyle = "#f3ecdc"; x.font = `34px ${CARD_SERIF}`;
  x.fillText("每日一卦", W / 2, 120);
  ls("4px"); x.fillStyle = "rgba(243,236,220,.85)"; x.font = `28px ${CARD_SERIF}`;
  x.fillText(fmtDate(date, true), W / 2, 172);
  const yEnd = cardYao(x, W / 2, 520, yaoBitsOf(g.name), null);
  cardName(x, W, `${guaLabel(g.n, g.name)}`, yEnd + 88);
  ls("3px"); x.fillStyle = "#d9c9a3"; x.font = `28px ${CARD_SERIF}`;
  x.fillText("卦音・我今天的卦是這樣唱的", W / 2, yEnd + 132);
  const waveEnd = window.GuaYin ? GuaYin.drawWave(x, W / 2, yEnd + 146, 730, 92,
    yaoBitsOf(g.name), [0,1,2,3,4,5].map(i => i === yi)) : yEnd + 216;
  ls("2px"); x.fillStyle = "#d9c9a3"; x.font = `42px ${CARD_SERIF}`;
  let yy = waveEnd + 66;
  wrapLinesC(x, qsOf(g.name), 860, 2).forEach(ln => { x.fillText(ln, W / 2, yy); yy += 62; });
  const rq = (typeof REFLECT_Q !== "undefined" && REFLECT_Q[g.name]) || "";
  if (rq) {
    ls("2px"); x.fillStyle = "#b9bfae"; x.font = `30px ${CARD_SERIF}`;
    wrapLinesC(x, "一問：" + rq, 820, 2).forEach(ln => { x.fillText(ln, W / 2, yy + 18); yy += 48; });
  }
  ls("0px");
  await cardSeal(x, W, H);
  cardFooter(x, W, H);
  showCardPreview(c.toDataURL("image/png"), `易問_每日一卦_${date.getMonth() + 1}${date.getDate()}.png`, `我今天的卦是這樣唱的——每日一卦第${g.n}卦・${g.name}卦。點開聽聽今天這一卦的聲音：https://yiwen64.com/?gua=${g.n}&utm_source=share&utm_medium=card&utm_campaign=daily${refMyCode() ? "&ref=" + refMyCode() : ""}`, "daily", { bits: yaoBitsOf(g.name), moving: [0,1,2,3,4,5].map(i => i === yi), name: g.name });
  refClaimShareBonus("daily_card");
}
$("dailyShare").addEventListener("click", () => { gaEvent("share_card_click", { source: "daily" }); dailyCard(); });

/* ---------- 每日推播 ---------- */
const VAPID_PUB = "BBAhtLkok76TNAkf4jHKlC3oGjwqRneEIc4iybyMWfJdIf34Mlckhi3E6AdWlm6AeFUvq4Z7OHdtOQFTliX3MIQ";
function b64ToU8(s) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
function renderPushBtn(on) {
  const b = $("pushToggle"); if (b) b.classList.toggle("on", !!on);
  document.querySelectorAll("[data-push-invite]").forEach(el => { if (on) el.style.display = "none"; });
}
async function subscribePush(reg) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") { toast("需要允許通知才能推播喔"); return false; }
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUB) });
  const j = sub.toJSON();
  const r = await fetchTimeout(API_BASE + "/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }) });
  if (!r.ok) throw new Error("srv");
  renderPushBtn(true); toast("已開啟！每天早上 7 點推播今日一卦");
  if (window.gaEvent) gaEvent("push_subscribe", { source: "invite" });
  return true;
}
function initPushInvites(reg, subscribed) {
  if (subscribed || Notification.permission === "denied") return;
  let dismissed = 0;
  try { dismissed = +localStorage.getItem("yw-push-dismiss") || 0; } catch(e){}
  if (Date.now() - dismissed < 14 * 86400000) return;
  document.querySelectorAll("[data-push-invite]").forEach(el => { el.style.display = "flex"; });
  document.querySelectorAll("[data-push-on]").forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { await subscribePush(reg); } catch(e) { toast("推播設定失敗，請再試一次"); }
    b.disabled = false;
  });
  document.querySelectorAll("[data-push-dismiss]").forEach(b => b.onclick = () => {
    try { localStorage.setItem("yw-push-dismiss", String(Date.now())); } catch(e){}
    document.querySelectorAll("[data-push-invite]").forEach(el => el.style.display = "none");
  });
}
async function initPush() {
  const gear = $("gearBtn"), panel = $("gearPanel");
  gear.onclick = (e) => {
    e.stopPropagation();
    panel.style.display = panel.style.display === "none" ? "" : "none";
  };
  document.addEventListener("click", (e) => {
    if (panel.style.display !== "none" && !panel.contains(e.target)) panel.style.display = "none";
  });
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) { const pr = $("pushRow"); if (pr) pr.style.display = "none"; return; }
  const btn = $("pushToggle");
  let reg;
  try { reg = await navigator.serviceWorker.register("/sw.js"); }
  catch (e) { const pr = $("pushRow"); if (pr) pr.style.display = "none"; return; }
  let sub = null;
  try { sub = await reg.pushManager.getSubscription(); } catch (e) {}
  renderPushBtn(!!sub);
  initPushInvites(reg, !!sub);
  btn.onclick = async () => {
    try {
      const cur = await reg.pushManager.getSubscription();
      if (cur) {
        await fetchTimeout(API_BASE + "/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: cur.endpoint }) });
        await cur.unsubscribe();
        renderPushBtn(false); toast("已關閉每日推播"); return;
      }
      await subscribePush(reg);
    } catch (e) { toast("推播設定失敗，請再試一次"); }
  };
}
initPush();

/* 鍵盤彈出時收起導航，避免浮在鍵盤上方（只認輸入框 focus，不認視窗 resize，避免 iOS 捲動時工具列伸縮造成浮動） */
(function () {
  const nav = document.getElementById("tabbar");
  if (!nav) return;
  document.addEventListener("focusin", (e) => {
    if (e.target.matches("input, textarea, select")) nav.style.display = "none";
  });
  document.addEventListener("focusout", () => { nav.style.display = ""; });
})();
/* ---------- 底部分類導航 ---------- */
const TABMAP = {
  ask: ["askCard", "geminiHome", "decisionCard", "guaCard", "aiCard", "brand64Card", "guayinVideoCard", "theoryCard", "lifeTeaser", "faqCard"],
  qian: ["qianCard", "faqCard"],
  daily: ["dailyCardSec", "gualiCard", "reviewCard", "qijuCard", "faqCard"],
  fate: ["lifeCard", "liunianCard", "faqCard"],
  hist: ["histCard", "reviewCard", "faqCard"],
};
let curTab = "ask";
function switchTab(name) {
  curTab = name;
  const allIds = [...new Set(Object.values(TABMAP).flat())];
  allIds.forEach(id => { const el = document.getElementById(id); if (el) el.style.display = "none"; });
  let stagger = 0;
  (TABMAP[name] || []).forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    // 卦卡/AI卡/回訪卡：只在曾經顯示過時才顯示（記錄卡永遠顯示，空狀態由 renderHist 處理）
    if ((id === "guaCard" || id === "aiCard" || id === "reviewCard") && el.dataset.shown !== "1") return;
    el.style.display = "";
    el.classList.add("in");
    el.classList.remove("tab-in"); void el.offsetWidth;
    el.style.animationDelay = (stagger++ * 70) + "ms";
    el.classList.add("tab-in");
  });
  document.querySelectorAll("#tabbar button[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("#tabbar button[data-tab]").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
document.querySelectorAll("[data-goto]").forEach(b => b.onclick = () => switchTab(b.dataset.goto));
/* 動效層：捲動浮現（JS 加 class，無 JS 時內容照常顯示） */
(function initReveal() {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" });
  document.querySelectorAll(".card").forEach(el => { el.classList.add("rv"); io.observe(el); });
})();
/* 手機鐵律第1條：問事分頁 sticky 分段導覽（只在問事分頁顯示） */
const _switchTabOrig = switchTab;
switchTab = function (name) {
  _switchTabOrig(name);
  const nav = document.getElementById("askNav");
  if (nav) nav.style.display = name === "ask" ? "" : "none";
};
(function initAskNav() {
  const nav = document.getElementById("askNav");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a")];
  const targetOf = (sec) => {
    if (sec === "guaCard") {
      const g = document.getElementById("guaCard"), a = document.getElementById("aiCard");
      if (g && g.style.display !== "none") return g;
      if (a && a.style.display !== "none") return a;
      return document.getElementById("askCard");
    }
    return document.getElementById(sec);
  };
  links.forEach(a => a.addEventListener("click", (e) => {
    e.preventDefault();
    const t = targetOf(a.dataset.sec);
    if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  const secs = ["askCard", "decisionCard", "guaCard", "brand64Card", "theoryCard", "lifeTeaser"]
    .map(id => document.getElementById(id)).filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id === "aiCard" ? "guaCard" : en.target.id;
      links.forEach(a => a.classList.toggle("on", a.dataset.sec === id));
    });
  }, { rootMargin: "-70px 0px -60% 0px" });
  secs.forEach(s => io.observe(s));
  const ai = document.getElementById("aiCard"); if (ai) io.observe(ai);
})();
// showEl 記住顯示狀態，供分頁判斷
const _showEl = showEl;
showEl = function (el) { el.dataset.shown = "1"; _showEl(el); };
switchTab("ask");
$("lifeTeaser").style.display = "";
$("lifeTeaser").onclick = () => { switchTab("fate"); setTimeout(() => document.getElementById("lifeCard").scrollIntoView({ behavior: "smooth" }), 80); };


/* 鳥卦：水墨靈鳥銜籤（取代籤筒）2026-12-19
   待機棲枝呼吸擺尾眨眼 → 蓄勢 → 起飛盤旋 → 俯衝啄籤 → 銜籤升空放落 → 籤牌落定 → 回枝 */
let qianDrawing=false;
function qianClink(v){ /* 啄籤/竹籤碰撞聲 */
  if (window.__ywMuted) return;
  try{ _AC=_AC||new (window.AudioContext||window.webkitAudioContext)();
    if(_AC.state==="suspended")_AC.resume();
    const t=_AC.currentTime, o=_AC.createOscillator(), g=_AC.createGain(), f=_AC.createBiquadFilter();
    o.type="triangle"; o.frequency.value=1750+Math.min(1600,(v||40)*9)+Math.random()*420;
    f.type="bandpass"; f.frequency.value=2600; f.Q.value=2.2;
    const vol=Math.min(.20,.025+(v||40)*.0016);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+.13);
    o.connect(f); f.connect(g); g.connect(_AC.destination); o.start(t); o.stop(t+.16);
  }catch(e){}
}
function birdChirp(n){ /* 鳥鳴：正弦滑音兩三聲 */
  if (window.__ywMuted) return;
  try{ _AC=_AC||new (window.AudioContext||window.webkitAudioContext)();
    if(_AC.state==="suspended")_AC.resume();
    for(let i=0;i<(n||2);i++){ const t=_AC.currentTime+i*.17;
      const o=_AC.createOscillator(), g=_AC.createGain();
      o.type="sine"; o.frequency.setValueAtTime(2900+Math.random()*500,t);
      o.frequency.exponentialRampToValueAtTime(3900,t+.06);
      o.frequency.exponentialRampToValueAtTime(2600,t+.13);
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.055,t+.02);
      g.gain.exponentialRampToValueAtTime(.0001,t+.15);
      o.connect(g); g.connect(_AC.destination); o.start(t); o.stop(t+.17); }
  }catch(e){}
}
function birdFlutter(){ /* 振翅：濾波噪聲脈衝 */
  if (window.__ywMuted) return;
  try{ _AC=_AC||new (window.AudioContext||window.webkitAudioContext)();
    if(_AC.state==="suspended")_AC.resume();
    const t=_AC.currentTime, len=_AC.sampleRate*.5, buf=_AC.createBuffer(1,len,_AC.sampleRate),
      d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
    const s=_AC.createBufferSource(); s.buffer=buf;
    const f=_AC.createBiquadFilter(); f.type="bandpass"; f.frequency.value=620; f.Q.value=.8;
    const g=_AC.createGain(); g.gain.setValueAtTime(.0001,t);
    for(let i=0;i<5;i++){ g.gain.exponentialRampToValueAtTime(.09,t+i*.09+.02);
      g.gain.exponentialRampToValueAtTime(.012,t+i*.09+.08); }
    s.connect(f); f.connect(g); g.connect(_AC.destination); s.start(t);
  }catch(e){}
}
/* 鳥種：抽到揭曉用 */
const BIRD_SPECIES=[
 {id:"sparrow",name:"麻雀",tier:"常見",rate:45,scale:.92,body:["#a97c50","#7d5836","#4e351d"],belly:["#f0e2cc","#d8bf98"],wing:["#8a653e","#5f4226","#3a2812"],tail:["#6e4f2e","#3a2812"],cheek:"#e8dcc2",crest:"#5f4226"},
 {id:"magpie",name:"喜鵲",tier:"常見",rate:35,scale:1,body:["#2e4a52","#16282e","#081418"],belly:["#ffffff","#e4e0d2"],wing:["#1e5a66","#123a44","#081e26"],tail:["#1e6b74","#0a2e36"],cheek:"#ffffff",crest:"#16282e"},
 {id:"egret",name:"白鷺",tier:"稀有",rate:10,scale:1.04,body:["#ffffff","#eef0ea","#cfd6cc"],belly:["#ffffff","#e8eae2"],wing:["#f4f6f0","#dde2d8","#b9c2b4"],tail:["#eef0ea","#c2cabd"],cheek:"#f2d492",crest:"#e8eae2"},
 {id:"kingfisher",name:"翠鳥",tier:"稀有",rate:7,scale:.94,body:["#22b8cf","#0e7d99","#074a63"],belly:["#f59a3c","#d96f1e"],wing:["#2fd4e8","#1299b5","#075a73"],tail:["#1299b5","#064a63"],cheek:"#f59a3c",crest:"#0e7d99"},
 {id:"qingniao",name:"青鳥",tier:"傳說",rate:2,scale:1.08,body:["#5ec8e8","#2a86c4","#144a7d"],belly:["#fdf3d8","#f0d492"],wing:["#8fdcf2","#3a9ad4","#1a5a94"],tail:["#3a9ad4","#144a7d"],cheek:"#f0d492",crest:"#2a86c4"},
 {id:"phoenix",name:"鳳凰",tier:"傳說",rate:1,scale:1.16,body:["#e86a3c","#c03a24","#7d1e12"],belly:["#fbe3ae","#f0b95e"],wing:["#f59a3c","#d95f1e","#94300f"],tail:["#d95f1e","#7d1e12"],cheek:"#f0b95e",crest:"#c03a24"}
];
/* 每種鳥型態不同：尾羽/冠羽/喙/頸/腿/頭大小，非只換色 */
function birdMorph(s){
 const T="url(#bTailGrad)",W="url(#bWing)",A=s.cheek,C=s.crest;
 const legs=(y)=>`<path d="M-4 38 L-6 ${y} M-6 ${y} l-8 4 M-6 ${y} l2 6 M-6 ${y} l9 3" fill="none"/><path d="M14 38 L16 ${y} M16 ${y} l-8 4 M16 ${y} l2 6 M16 ${y} l9 3" fill="none"/>`;
 const M={
 sparrow:{neck:[0,2],head:1.02,beak:"M59 -43 L74 -36 L59 -29 C62 -34 62 -39 59 -43 Z",beakLine:"M59 -36 L74 -36",
  crest:["M36 -54 C32 -62 24 -66 16 -66 C24 -60 30 -54 33 -46 Z","M42 -56 C40 -64 34 -70 26 -72 C32 -65 37 -58 38 -50 Z"],
  tail:`<path d="M-26 18 C-46 26 -60 42 -66 62 C-52 44 -38 34 -24 30 Z" fill="${T}"/><path d="M-20 28 C-36 40 -46 56 -48 74 C-38 56 -28 44 -16 38 Z" fill="${T}" opacity=".85"/>`,
  extra:"",headExtra:"",front:`<path d="M-30 6 C-18 -2 -4 -4 8 -1" fill="none" stroke="${A}" stroke-width="3" opacity=".5" stroke-linecap="round"/>`,legs:legs(56)},
 magpie:{neck:[2,0],head:.98,beak:"M59 -43 L80 -36 L59 -29 C62 -34 62 -39 59 -43 Z",beakLine:"M59 -36 L80 -36",
  crest:["M34 -54 C28 -60 20 -62 13 -60 C21 -56 28 -50 31 -44 Z","M40 -56 C36 -63 29 -67 21 -67 C28 -61 34 -55 36 -48 Z"],
  tail:`<path d="M-24 16 C-52 34 -78 66 -92 108 C-72 72 -46 42 -20 28 Z" fill="${T}"/><path d="M-16 28 C-38 52 -54 84 -60 118 C-46 84 -30 56 -10 40 Z" fill="${T}" opacity=".9"/><path d="M-30 8 C-60 18 -90 40 -108 70 C-84 44 -56 28 -28 22 Z" fill="${T}" opacity=".7"/>`,
  extra:"",headExtra:"",front:`<ellipse cx="2" cy="-14" rx="20" ry="10" fill="#ffffff" opacity=".92" transform="rotate(-18 2 -14)"/>`,legs:legs(58)},
 egret:{neck:[14,-20],head:.9,beak:"M58 -41 L96 -34 L58 -30 C61 -34 61 -38 58 -41 Z",beakLine:"M58 -35 L96 -34",
  crest:["M36 -52 C22 -62 4 -64 -12 -58 C4 -54 20 -47 30 -40 Z","M40 -55 C30 -68 14 -74 -2 -72 C12 -64 26 -55 33 -45 Z"],
  tail:`<path d="M-26 16 C-50 20 -72 34 -86 54 C-64 40 -42 32 -24 30 Z" fill="${T}"/><path d="M-20 28 C-42 38 -58 54 -66 74 C-50 54 -34 43 -16 39 Z" fill="${T}" opacity=".85"/>`,
  extra:`<path d="M28 -18 C34 -34 42 -46 52 -54 L62 -46 C52 -36 46 -24 44 -10 Z" fill="url(#bBody)"/>`,headExtra:"",front:"",legs:legs(74)},
 kingfisher:{neck:[0,0],head:1.22,beak:"M58 -42 L98 -33 L58 -27 C62 -32 62 -37 58 -42 Z",beakLine:"M58 -34 L98 -33",
  crest:["M30 -54 L18 -72 L34 -62 L28 -80 L42 -64 L44 -82 L50 -62 C44 -54 36 -50 30 -54 Z","M38 -56 L34 -74 L46 -62 L48 -78 L54 -58 C49 -52 42 -51 38 -56 Z"],
  tail:`<path d="M-26 18 C-42 28 -52 44 -56 62 C-44 44 -32 34 -22 30 Z" fill="${T}"/>`,
  extra:"",headExtra:`<circle cx="34" cy="-26" r="6" fill="${A}"/>`,front:`<path d="M-24 14 C-10 4 8 2 22 8" fill="none" stroke="#ffffff" stroke-width="3.4" opacity=".55" stroke-linecap="round"/>`,legs:legs(54)},
 qingniao:{neck:[4,-4],head:.96,beak:"M59 -42 L82 -35 L59 -29 C62 -33 62 -38 59 -42 Z",beakLine:"M59 -35 L82 -35",
  crest:["M38 -54 C30 -76 12 -90 -10 -94 C8 -82 24 -66 31 -46 Z","M44 -56 C40 -80 28 -98 8 -108 C24 -92 34 -74 37 -50 Z"],
  tail:`<path d="M-24 14 C-58 6 -92 14 -118 40 C-90 26 -56 24 -26 28 Z" fill="${T}" opacity=".8"/>
        <path d="M-26 24 C-64 30 -96 52 -112 86 C-88 58 -56 42 -24 36 Z" fill="${T}"/>
        <path d="M-18 34 C-48 52 -68 80 -74 112 C-58 82 -38 60 -12 46 Z" fill="${W}" opacity=".92"/>
        <path d="M-30 8 C-62 -6 -94 -4 -116 12 C-90 6 -58 10 -30 20 Z" fill="${W}" opacity=".65"/>
        <circle cx="-116" cy="41" r="4.6" fill="${A}"/><circle cx="-111" cy="87" r="4.2" fill="${A}"/><circle cx="-73" cy="113" r="3.8" fill="${A}"/>`,
  extra:`<ellipse cx="-6" cy="-2" rx="86" ry="66" fill="url(#bGlow)" opacity=".55"/>`,
  headExtra:`<path d="M34 -56 C24 -72 8 -80 -8 -80" fill="none" stroke="${A}" stroke-width="2.6" stroke-linecap="round"/><circle cx="-9" cy="-80" r="3.4" fill="${A}"/>`,
  front:`<path d="M-28 2 C-12 -8 10 -10 26 -3" fill="none" stroke="${A}" stroke-width="2.6" opacity=".8" stroke-linecap="round"/>`,legs:legs(58)},
 phoenix:{neck:[2,-4],head:1,beak:"M59 -43 L84 -35 L59 -28 C63 -33 63 -38 59 -43 Z",beakLine:"M59 -35 L84 -35",
  crest:["M34 -54 C24 -72 8 -82 -8 -82 C8 -72 22 -60 29 -44 Z","M42 -56 C38 -76 26 -90 10 -96 C24 -82 33 -66 36 -48 Z"],
  tail:`<path d="M-24 10 C-62 -8 -96 -6 -118 16 C-90 8 -56 12 -26 24 Z" fill="${T}" opacity=".75"/>
        <path d="M-26 20 C-66 16 -100 32 -116 60 C-88 42 -54 34 -24 34 Z" fill="${T}"/>
        <path d="M-22 32 C-56 40 -84 64 -94 96 C-72 68 -44 52 -16 44 Z" fill="${W}"/>
        <path d="M-12 40 C-36 60 -48 86 -48 112 C-36 84 -20 62 -2 50 Z" fill="${T}" opacity=".92"/>
        <g><ellipse cx="-112" cy="58" rx="9" ry="13" fill="#f0b95e" transform="rotate(38 -112 58)"/><ellipse cx="-112" cy="58" rx="5" ry="8" fill="#1e7d74" transform="rotate(38 -112 58)"/><circle cx="-112" cy="58" r="2.6" fill="#7d1e12"/></g>
        <g><ellipse cx="-90" cy="94" rx="8.4" ry="12" fill="#f0b95e" transform="rotate(24 -90 94)"/><ellipse cx="-90" cy="94" rx="4.6" ry="7.4" fill="#1e7d74" transform="rotate(24 -90 94)"/><circle cx="-90" cy="94" r="2.4" fill="#7d1e12"/></g>
        <g><ellipse cx="-47" cy="110" rx="7.6" ry="11" fill="#f0b95e" transform="rotate(8 -47 110)"/><ellipse cx="-47" cy="110" rx="4.2" ry="6.8" fill="#1e7d74" transform="rotate(8 -47 110)"/><circle cx="-47" cy="110" r="2.2" fill="#7d1e12"/></g>`,
  extra:`<ellipse cx="-8" cy="0" rx="98" ry="78" fill="url(#bGlow)"/>`,
  headExtra:`<g stroke="#f0b95e" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M36 -56 C30 -72 18 -82 4 -86"/><path d="M44 -58 C42 -76 34 -90 22 -98"/><path d="M52 -56 C54 -72 50 -86 42 -96"/></g><circle cx="3" cy="-87" r="4.6" fill="#f0b95e"/><circle cx="21" cy="-99" r="5" fill="#e86a3c"/><circle cx="41" cy="-97" r="4.4" fill="#f0b95e"/>`,
  front:`<g fill="none" stroke="#f0b95e" stroke-width="2.4" opacity=".9"><path d="M-18 18 q9 9 18 0 q9 9 18 0"/><path d="M-12 30 q9 9 18 0 q9 9 18 0"/></g>`,legs:legs(58)}
 };
 return M[s.id]||M.magpie;
}
let birdSpecies=BIRD_SPECIES[1];
function birdRoll(){ let r=Math.random()*100;
  for(const s of BIRD_SPECIES){ if(r<s.rate) return s; r-=s.rate; }
  return BIRD_SPECIES[0]; }
function birdApplySpecies(s,quiet){
  birdSpecies=s;
  const setStops=(id,cols)=>{ const g=document.getElementById(id);
    if(g)[...g.querySelectorAll("stop")].forEach((st,i)=>st.setAttribute("stop-color",cols[Math.min(i,cols.length-1)])); };
  setStops("bBody",s.body); setStops("bBelly",s.belly);
  setStops("bWing",s.wing); setStops("bTailGrad",s.tail);
  const head=$("bHead"), mo=birdMorph(s); birdSpecies._mo=mo;
  const tailG=$("bTail"); if(tailG)tailG.innerHTML=mo.tail;
  const ex=$("bExtra"); if(ex)ex.innerHTML=mo.extra;
  const fe=$("bFrontExtra"); if(fe)fe.innerHTML=mo.front;
  const he=$("bHeadExtra"); if(he)he.innerHTML=mo.headExtra;
  const lg=$("bLegs"); if(lg)lg.innerHTML=mo.legs;
  const bk=$("bBeak"); if(bk)bk.setAttribute("d",mo.beak);
  const bl=$("bBeakLine"); if(bl)bl.setAttribute("d",mo.beakLine);
  if(head){ const paths=head.querySelectorAll(":scope > path");
    if(paths[0]){paths[0].setAttribute("fill",s.crest);paths[0].setAttribute("d",mo.crest[0]);}
    if(paths[1]){paths[1].setAttribute("fill",s.crest);paths[1].setAttribute("d",mo.crest[1]);}
    const cheek=head.querySelector("circle[r='5']");
    if(cheek)cheek.setAttribute("fill",s.cheek); }
  const scene=$("qianScene");
  scene.classList.toggle("bird-legend",s.tier==="傳說");
  scene.classList.toggle("bird-rare",s.tier==="稀有");
  const banner=$("birdBanner");
  if(banner){ banner.textContent=""; banner.className="bird-banner"; }
  if(!quiet&&s.tier==="傳說") birdLegendChime();
  else if(!quiet&&s.tier==="稀有") birdChirp(4);
}
function birdLegendChime(){
  if(window.__ywMuted) return;
  try{ _AC=_AC||new (window.AudioContext||window.webkitAudioContext)();
    if(_AC.state==="suspended")_AC.resume();
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>{ const t=_AC.currentTime+i*.14;
      const o=_AC.createOscillator(),g=_AC.createGain();
      o.type="sine"; o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.09,t+.03);
      g.gain.exponentialRampToValueAtTime(.0001,t+.9);
      o.connect(g); g.connect(_AC.destination); o.start(t); o.stop(t+1); });
  }catch(e){}
}
const BIRD_HOME={x:138,y:232};
function birdBuild(){
  const fan=$("bFan"); if(!fan||fan.dataset.done) return; fan.dataset.done="1";
  const NS="http://www.w3.org/2000/svg";
  for(let i=0;i<9;i++){ const a=-44+i*11, hero=i===4;
    const g=document.createElementNS(NS,"g");
    g.setAttribute("transform",`translate(246 300) rotate(${a})`);
    if(hero) g.id="bFanHero";
    const r=document.createElementNS(NS,"rect");
    r.setAttribute("x",-3.6); r.setAttribute("y",-78); r.setAttribute("width",7.2);
    r.setAttribute("height",78); r.setAttribute("rx",3.4); r.setAttribute("fill","url(#bBamboo)");
    const tip=document.createElementNS(NS,"rect");
    tip.setAttribute("x",-3.6); tip.setAttribute("y",-78); tip.setAttribute("width",7.2);
    tip.setAttribute("height",15); tip.setAttribute("rx",3.4);
    tip.setAttribute("fill",hero?"#b03a2a":"#8a5e2a"); tip.setAttribute("opacity",hero?"1":".55");
    g.appendChild(r); g.appendChild(tip); fan.appendChild(g); }
  const cup=document.createElementNS(NS,"path");
  cup.setAttribute("d","M222 296 L270 296 L262 320 L230 320 Z"); cup.setAttribute("fill","#17382c");
  cup.setAttribute("stroke","#c99a4a"); cup.setAttribute("stroke-width","1.6");
  fan.appendChild(cup);
  const seal=document.createElementNS(NS,"rect");
  seal.setAttribute("x",238); seal.setAttribute("y",302); seal.setAttribute("width",16);
  seal.setAttribute("height",16); seal.setAttribute("rx",3); seal.setAttribute("fill","#b03a2a");
  fan.appendChild(seal);
  const st=document.createElementNS(NS,"text");
  st.setAttribute("x",246); st.setAttribute("y",314.5); st.setAttribute("text-anchor","middle");
  st.setAttribute("font-size","11"); st.setAttribute("fill","#f7ead2"); st.textContent="易";
  fan.appendChild(st);
  const petals=$("bPetals");
  for(let i=0;i<7;i++){ const c=document.createElementNS(NS,"ellipse");
    c.setAttribute("class","b-petal"); c.setAttribute("rx",4.6); c.setAttribute("ry",2.6);
    c.setAttribute("fill","#c0452f"); c.setAttribute("opacity",".5");
    c.dataset.seed=(i*47+13); petals.appendChild(c); }
}
function birdSet(x,y,rot,flip,wing,head,tail,legs){
  const b=$("bird"); if(!b) return;
  const sc=birdSpecies?birdSpecies.scale:1;
  b.setAttribute("transform",`translate(${x} ${y}) rotate(${rot}) scale(${(flip||1)*sc} ${sc})`);
  const w=$("bWingG"); if(w) w.setAttribute("transform",`rotate(${wing||0} 4 -14)`);
  const h=$("bHead"); if(h){ const mo=birdSpecies&&birdSpecies._mo;
    const nk=mo?mo.neck:[0,0], hs=mo?mo.head:1;
    h.setAttribute("transform",`translate(${nk[0]} ${nk[1]}) rotate(${head||0} 42 -38) translate(42 -38) scale(${hs}) translate(-42 38)`); }
  const tl=$("bTail"); if(tl) tl.setAttribute("transform",`rotate(${tail||0} -24 24)`);
  const lg=$("bLegs"); if(lg) lg.setAttribute("opacity",legs==null?1:legs);
  const sh=$("bShadow"); if(sh){ const k=Math.max(.35,1-(300-y)/340);
    sh.setAttribute("cx",x); sh.setAttribute("rx",52*k); sh.setAttribute("opacity",(.36*k).toFixed(2)); }
}
/* 待機：呼吸、擺尾、眨眼、歪頭、花瓣飄 */
(function birdIdle(){
  const scene=$("qianScene"); if(!scene) return; birdBuild(); birdApplySpecies(birdSpecies,true);
  /* 寫實白鷺圖（base64 CSS）鳥卦露面才載，不拖首頁 */
  const loadBirdCss=()=>{ if(document.getElementById("birdEgretCss"))return;
    const l=document.createElement("link"); l.id="birdEgretCss"; l.rel="stylesheet"; l.href="bird-egret.css?v=20261229b"; document.head.appendChild(l); };
  if("IntersectionObserver" in window){ const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ loadBirdCss(); if(window.birdVideoPreload)birdVideoPreload(); io.disconnect(); } }); io.observe(scene); }
  else { loadBirdCss(); if(window.birdVideoPreload)birdVideoPreload(); }
  birdSet(BIRD_HOME.x,BIRD_HOME.y,0,1,0,0,0,1);
  scene.addEventListener("click",()=>{ if(!qianDrawing) drawQian(0); });
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const petals=[...document.querySelectorAll(".b-petal")];
  const loop=now=>{ if(!qianDrawing && scene.offsetParent!==null){
      const t=now/1000;
      const breathe=Math.sin(t*1.7)*1.6, tail=Math.sin(t*1.15)*4.5;
      const tilt=(Math.sin(t*.43)>.86)?Math.sin(t*9)*7:Math.sin(t*.8)*2.5;
      birdSet(BIRD_HOME.x,BIRD_HOME.y+breathe,Math.sin(t*.9)*1.1,1,Math.sin(t*1.7)*2.2,tilt,tail,1);
      const eye=$("bEye"); if(eye){ const blink=(t%3.7)>.12?1:.12;
        eye.setAttribute("transform",`translate(49 -42) scale(1 ${blink}) translate(-49 42)`); }
      petals.forEach((p,i)=>{ const s=+p.dataset.seed;
        const px=((s*7+t*(9+i*2))%340)-10, py=((s*3+t*(13+i*3))%330)+6;
        p.setAttribute("transform",`translate(${px} ${py}) rotate(${(t*40+s)%360})`); });
    } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
/* 飛行路徑關鍵幀：[ms,x,y,rot,flip] */
const BIRD_PATH=[
  [0,138,232,0,1],[420,138,240,4,1],            /* 蓄勢下蹲 */
  [760,196,168,-16,1],[1150,252,96,-8,1],       /* 起飛上衝 */
  [1500,196,58,10,-1],[1850,96,84,16,-1],       /* 盤旋迴轉 */
  [2200,168,150,24,1],[2520,206,196,30,1],      /* 俯衝向籤扇 */
  [2780,196,208,14,1],[3050,196,204,20,1],      /* 啄籤（頭部另動） */
  [3400,168,128,-12,1],[3750,160,92,-4,1],      /* 銜籤升空 */
  [4100,160,92,0,1],                              /* 放籤定格 */
  [4500,138,232,0,1]                              /* 回枝 */
];
function birdPos(ms){
  const P=BIRD_PATH;
  if(ms<=P[0][0]) return P[0].slice(1);
  for(let i=0;i<P.length-1;i++){ const a=P[i],b=P[i+1];
    if(ms<=b[0]){ let k=(ms-a[0])/(b[0]-a[0]); k=k*k*(3-2*k);
      return [a[1]+(b[1]-a[1])*k, a[2]+(b[2]-a[2])*k, a[3]+(b[3]-a[3])*k, k<.5?a[4]:b[4]]; } }
  return P[P.length-1].slice(1);
}
function qianPhysics(st){
  birdBuild();
  const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fall=$("qianRising"), beak=$("bBeakStick"), hero=$("bFanHero");
  fall.style.opacity="0";
  if(RM){ birdSet(BIRD_HOME.x,BIRD_HOME.y,0,1,0,0,0,1);
    st.classList.remove("shaking"); st.classList.add("rising");
    fall.style.transition="opacity .45s"; fall.style.opacity="1";
    fall.style.transform="translate(-50%,0) rotate(0deg)";
    return new Promise(r=>setTimeout(r,520)); }
  return new Promise(done=>{
    const T0=performance.now(); let chirped=false,flut1=false,peck1=false,peck2=false,
      grabbed=false,released=false,landed=false,flut2=false;
    const TOTAL=4600;
    function frame(now){
      const ms=now-T0, t=ms/1000;
      const [x,y,rot,flip]=birdPos(ms);
      /* 翅膀：飛行快扇、啄籤時收翅、放籤時展翅煞車 */
      let wing;
      if(ms<420) wing=Math.sin(t*3)*3;
      else if(ms<2520) wing=Math.sin(t*26)*38-8;
      else if(ms<3400) wing=-6+Math.sin(t*6)*4;
      else if(ms<4100) wing=Math.sin(t*20)*30-6;
      else wing=Math.sin(t*16)*24*(1-(ms-4100)/500);
      /* 頭：啄兩下 */
      let head=Math.sin(t*2.2)*3;
      if(ms>2520&&ms<3050){ const k=(ms-2520)/530;
        head=Math.abs(Math.sin(k*Math.PI*2))*26; }
      const tail=Math.sin(t*5.2)*6+(ms>420&&ms<4100?-8:0);
      const legs=(ms>500&&ms<4350)?0:1;
      birdSet(x,y,rot,flip,wing,head,tail,legs);
      if(ms>300&&!chirped){chirped=true;birdChirp(2);}
      if(ms>500&&!flut1){flut1=true;birdFlutter();}
      if(ms>2620&&!peck1){peck1=true;qianClink(46);}
      if(ms>2890&&!peck2){peck2=true;qianClink(58);}
      if(ms>3050&&!grabbed){grabbed=true;
        if(hero)hero.setAttribute("opacity","0");
        if(beak)beak.setAttribute("opacity","1"); birdChirp(1);}
      if(ms>3450&&!flut2){flut2=true;birdFlutter();}
      /* 放籤：籤牌自鳥喙弧線落到鳥右側空位，不擋鳥身，旋轉彈跳落定 */
      if(ms>=3950&&!released){released=true;
        if(beak)beak.setAttribute("opacity","0");
        st.classList.remove("shaking"); st.classList.add("rising");}
      if(released){ const k=Math.min(1,(ms-3950)/620);
        const drop=k*k, bounce=k>.82?Math.sin((k-.82)/.18*Math.PI)*-9*(1-k):0;
        const sceneW=fall.parentElement?fall.parentElement.clientWidth:340;
        const xOff=-(sceneW/2-30)*(1-(1-Math.pow(1-k,2)));
        fall.style.opacity=String(Math.min(1,k*3));
        fall.style.transform=`translate(calc(-50% + ${xOff.toFixed(1)}px),${(-88+drop*88+bounce).toFixed(1)}px) rotate(${(-16*(1-k)+Math.sin(k*9)*3*(1-k)).toFixed(1)}deg)`;
        if(k>=1&&!landed){landed=true; if(window.ywSound)ywSound.wood(); birdChirp(2);} }
      if(ms<TOTAL) requestAnimationFrame(frame);
      else { if(hero)hero.setAttribute("opacity","1");
        birdSet(BIRD_HOME.x,BIRD_HOME.y,0,1,0,0,0,1); done(); }
    }
    requestAnimationFrame(frame);
  });
}


function birdShareCard(num,g,yao,species){
  const c=document.createElement("canvas"); c.width=1080; c.height=1350;
  const x=c.getContext("2d");
  x.fillStyle="#0e241d"; x.fillRect(0,0,1080,1350);
  x.fillStyle="#e3c98d"; x.beginPath(); x.arc(850,220,110,0,7); x.fill();
  x.fillStyle="#f3ecdc"; x.textAlign="center";
  x.font="600 54px 'Noto Serif TC',serif"; x.fillText("易問・鳥卦",540,180);
  x.font="700 120px 'Noto Serif TC',serif"; x.fillText(`第${num}籤`,540,430);
  x.font="600 72px 'Noto Serif TC',serif"; x.fillStyle="#e8d5a8";
  x.fillText(`${g.name}卦・${yao.label}`,540,560);
  x.font="48px 'Noto Serif TC',serif"; x.fillStyle="#f3ecdc";
  const txt=yao.text; x.fillText(txt.length>16?txt.slice(0,16):txt,540,690);
  if(txt.length>16)x.fillText(txt.slice(16,32),540,765);
  x.fillStyle=species.tier==="傳說"?"#f0b95e":species.tier==="稀有"?"#8fdcf2":"#c0452f";
  x.font="700 58px 'Noto Serif TC',serif";
  x.fillText("靈鳥銜籤",540,950);
  x.fillStyle="#9db8a8"; x.font="40px 'Noto Serif TC',serif";
  x.fillText("yiwen64.com",540,1220);
  if(window.showCardPreview) showCardPreview(c.toDataURL("image/png"),`易問_鳥卦_第${num}籤.png`,
    `靈鳥給我第${num}籤・${g.name}卦。你也來請一隻：https://yiwen64.com/?utm_source=share&utm_medium=card&utm_campaign=bird${refMyCode() ? "&ref=" + refMyCode() : ""}`,"qian");
}
/* 寫實白鷺影片：展翅盤旋銜籤（base64 內嵌，鳥卦露面才載） */
let birdVidLoading=null;
function birdVideoTheme(){ return document.documentElement.dataset.theme==="light"?"light":"dark"; }
window.birdVideoPreload=function(){
  const v=$("birdVideo"); if(!v||v.dataset.ready||birdVidLoading) return birdVidLoading;
  const th=birdVideoTheme();
  birdVidLoading=new Promise(res=>{
    const sc=document.createElement("script");
    sc.src="bird-video-"+th+".js?v=20261229c";
    sc.onload=()=>{ const d=window["BIRD_VIDEO_"+th.toUpperCase()];
      if(d){ v.src=d; v.dataset.ready=th; v.load(); } res(!!d); };
    sc.onerror=()=>res(false);
    document.head.appendChild(sc);
  });
  return birdVidLoading;
};
async function birdVideoPlay(st){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const v=$("birdVideo"); if(!v) return false;
  if(v.dataset.ready!==birdVideoTheme()){ v.dataset.ready=""; birdVidLoading=null; await birdVideoPreload(); }
  if(!v.src) return false;
  const fall=$("qianRising"); fall.style.opacity="0";
  try{ v.currentTime=0; v.muted=false; await v.play(); }
  catch(e){ try{ v.muted=true; await v.play(); }catch(e2){ return false; } }
  v.classList.add("playing");
  await new Promise(res=>{
    let done=false; const fin=()=>{ if(!done){done=true;res();} };
    v.onended=fin; setTimeout(fin,7000);
    setTimeout(()=>{ st.classList.remove("shaking"); st.classList.add("rising");
      fall.style.transition="opacity .5s"; fall.style.opacity="1";
      fall.style.transform="translate(-50%,0) rotate(0deg)"; if(window.ywSound)ywSound.wood(); },5200);
  });
  v.classList.remove("playing"); v.pause();
  return true;
}
/* ---------- 鳥卦（單爻占筮） ---------- */
async function drawQian(boost){
  if(qianDrawing) return; qianDrawing=true;
  const btn=$("qianBtn"); btn.disabled=true;
  $("qianResult").style.display="none";
  const demo=$("qianEmptyDemo"); if(demo)demo.style.display="none";
  const st=$("qianStage"); st.style.display="";
  st.scrollIntoView({behavior:"smooth",block:"center"});
  st.classList.remove("rising"); st.classList.add("shaking","phys");
  const g=GUA[Math.floor(Math.random()*64)];
  const yi=Math.floor(Math.random()*6);
  const yao=g.yao[yi];
  const num=(g.n-1)*6+yi+1;
  const species=birdRoll(); birdApplySpecies(species);
  $("qianRising").textContent=LANG==="en"?`Stick ${num}`:`第${num}籤・${g.name}`;
  const _vidOk=await birdVideoPlay(st).catch(()=>false); if(!_vidOk) await qianPhysics(st, boost||0);
  st.classList.remove("rising","phys","shaking");
  qianDrawing=false;
  const rs = $("qianResult"); rs.style.display = ""; showEl(rs);
  gaEvent("divine_complete", { method: "bird" }); /* 鳥卦，只送測法名 */
  $("qianSeal").textContent = LANG === "en" ? `Stick ${num}` : `第${num}籤`;
  const _sb=$("qianShareBtn"); if(_sb){ _sb.style.display=""; _sb.onclick=()=>birdShareCard(num,g,yao,species); }
  $("qianMeta").textContent = `${guaLabel(g.n, g.name)}・${yao.label}`;
  $("qianYao").textContent = yao.text;
  $("qianAi").innerHTML = `<div class="loading">靈鳥傳話中…</div>`;
  rs.scrollIntoView({ behavior: "smooth", block: "nearest" });
  try {
    const r = await fetchTimeout(API_BASE + "/divine/yao", { method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ lang: LANG, client_id: clientId(), guaN: g.n, guaName: g.name, yaoLabel: yao.label, yaoText: yao.text }) }, 15000);
    if (r.status === 429) throw new Error("busy"); /* 忙線靜默 fallback，不寫給客人看 */
    if (r.status === 402) { let _m="",_c=""; try{const _j=await r.json();_m=_j.message||"";_c=_j.error||"";}catch(e){} $("qianAi").innerHTML = refUnlockCardHTML(_c || "daily_quota_exhausted", _m); refInit(); btn.disabled = false; btn.textContent = "再請一籤"; return; }
    if (!r.ok) throw new Error("busy");
    const d = await r.json();
    if (!d.answer) throw new Error("empty");
    refInit();
    if (window.ywType) ywType($("qianAi"), d.answer); else $("qianAi").textContent = d.answer; if (window.ywSound) ywSound.chime();
    if (d.action) {
      $("qianAi").insertAdjacentHTML("afterend",
        `<div class="qian-action" id="qianActionBox"><label class="rv-check"><input type="checkbox" id="qianActionChk"><span class="rv-check-text">這週做這件：${esc(d.action)}<span class="hint">勾選，7 天後回訪。</span></span></label></div>`);
      $("qianActionChk").addEventListener("change", e => {
        if (!e.target.checked) return;
        const entry = { id: (crypto.randomUUID ? crypto.randomUUID() : "h" + Date.now()), type: "qian", q: `求籤・第${num}籤`, topic: "", ben: g.name, benN: g.n, zhi: g.name, zhiN: g.n, at: Date.now(), ai: null, action: d.action, actionDone: false };
        const h = getHist(); h.unshift(entry); setHist(h); renderHist(); registerReview(entry);
        toast("已記下，7 天後回訪");
        e.target.disabled = true;
      });
    }
  } catch (e) {
    /* AI 逾時/失敗 fallback：內建該爻白話先給客人看，不卡死 */
    let bh = "";
    try { const yb = await (await fetchTimeout("data/yao_baihua.json")).json(); bh = (yb[g.name] || {})[yao.label] || ""; } catch (e2) {}
    $("qianAi").textContent = bh || "先照爻辭這句做。";
  } finally { btn.disabled = false; btn.textContent = "再請一籤"; }
}
$("qianBtn").addEventListener("click", () => drawQian(0));



/* ---------- 命卦人物小傳 ---------- */
const MING_TXT = {
"乾": "天行健，你是停不下來的開創者，注定走在前面。",
"坤": "厚德載物，你是眾人最安心的後盾，柔順中有大力量。",
"屯": "萬事起頭難，你的人生是開荒者的劇本，越難越見本事。",
"蒙": "永遠的好學生，你靠虛心求教，把未知走成地圖。",
"需": "等待的藝術家，時機未到不出手，一出手就到位。",
"訟": "條理分明，天生會爭對的事，但記得見好就收。",
"師": "天生的統帥，眾人願意跟你走，因為你扛得起責任。",
"比": "人和的磁場，你走到哪裡，哪裡就有人願意親近你。",
"小畜": "以小博大，擅長用有限資源，養出超出預期的成果。",
"履": "如履薄冰卻步步為營，謹慎是你最大的護身符。",
"泰": "通達順遂，人生基調是和諧，貴人總在需要時出現。",
"否": "先閉塞後通達，熬過的低谷都會變成後來的養分。",
"同人": "志同道合，一生貴在朋友，得眾人之力成大事。",
"大有": "豐盛之命，擁有得多也大方，福氣會流動回來。",
"謙": "滿招損、謙受益，你越低調，站得越高。",
"豫": "樂觀的行動派，你讓身邊的人都想跟著動起來。",
"隨": "隨緣而有主見，懂得順勢，是極好的合作者。",
"蠱": "撥亂反正的人，專治各種爛攤子，越整越有味。",
"臨": "親臨現場的領導者，你的出現本身就能安定人心。",
"觀": "洞察人心的觀察者，看懂局，才出手。",
"噬嗑": "快刀斬亂麻，遇到卡住的事，找你就對了。",
"賁": "美學家，把日子過成作品，細節裡見品味。",
"剝": "懂得斷捨離，剝去多餘，反而留下最精華的。",
"復": "跌倒再起的體質，低谷永遠是下一波高峰的前奏。",
"无妄": "真誠無偽，不耍心機，這份乾淨就是你的運氣。",
"大畜": "厚積薄發，存的不只是實力，還有時機。",
"頤": "懂得養生養心，照顧好自己，也照顧好身邊的人。",
"大過": "非常之人行非常之事，扛得起超乎常人的擔子。",
"坎": "越險越勇，逆境裡反而最清醒，天生的危機處理者。",
"離": "自帶光芒，熱情會感染人，但記得別燒光自己。",
"咸": "心有靈犀，靠感覺走路，感應往往比分析更準。",
"恒": "細水長流，堅持比爆發力更可怕，時間是你的朋友。",
"遯": "懂得急流勇退，退一步，是為了走更遠的路。",
"大壯": "氣勢如虹，適合大場面，越大越見格局。",
"晉": "旭日東升，路是往上走的，貴人運特別強。",
"明夷": "在黑暗中守光的人，受過的委屈都煉成了智慧。",
"家人": "以家為重，經營的不只是事業，更是一個安穩的窩。",
"睽": "特立獨行，跟別人不一樣，而這正是你的價值。",
"蹇": "知難而進，路越難走得越穩，終會柳暗花明。",
"解": "化解高手，再糾結的結，到你手上都能解開。",
"損": "懂得捨才有得，減去慾望，留下真正重要的。",
"益": "利人利己，越幫人，自己得到的越多。",
"夬": "果決明快，該斷就斷，決斷力是稀有資產。",
"姤": "機緣特別多，總在對的時間遇到對的人，記得把握。",
"萃": "聚沙成塔，把人聚起來、把資源聚起來，成大事。",
"升": "步步高升，人生曲線是緩坡向上，穩紮穩打。",
"困": "越困越強，在谷底練出的本事，是別人學不來的。",
"井": "甘泉之命，默默滋養身邊的人，是大家的活水源頭。",
"革": "變革者，不怕推翻重來，總能開出新局。",
"鼎": "鼎新持重，扛得起大任，是能定鼎江山的人。",
"震": "一鳴驚人，爆發力強，適合關鍵時刻挺身而出。",
"艮": "如山之穩，不動如山，是眾人眼中的定海神針。",
"漸": "循序漸進，不求快，但每一步都算數，終至高處。",
"歸妹": "重情重義，為在乎的人付出很多，記得留點給自己。",
"豐": "豐盛飽滿，人生多采多姿，適合熱鬧的大舞台。",
"旅": "行者之命，在路上找到自己，漂泊中自有安定。",
"巽": "如風入境，柔軟而無孔不入，影響力在無形中擴散。",
"兌": "開心果，讓人如沐春風，人緣是最大的資產。",
"渙": "化解渙散，能把一盤散沙重新聚攏，化危機為轉機。",
"節": "有節有度，懂得節制，人生走得長遠而優雅。",
"中孚": "誠信立身，信用就是名片，眾人願託付於你。",
"小過": "細節控，在小事上用心，大事自然水到渠成。",
"既濟": "功成之象，擅長把事情做到位，記得居安思危。",
"未濟": "永遠在路上，精彩在後頭，好戲還沒上場。"
};

/* ---------- v4：人生運勢圖（曲線主視覺＋K線鑽取） ---------- */
let LIFE = null;
function buildLife(y, m, d) {
  const seed = y * 10000 + m * 100 + d;
  const ming = GUA[Math.floor(mulberry32(seed)() * 64)];
  const years = [];
  let prevC = null;
  for (let ag = 0; ag <= 90; ag++) {
    const r = mulberry32(seed * 131 + ag);
    const g = GUA[Math.floor(r() * 64)];
    const moving = Math.floor(r() * 4);
    const yang = yaoBitsOf(g.name).reduce((s, b) => s + b, 0);
    const c = Math.round(yang / 6 * 100);
    const o = prevC === null ? c : prevC;
    const vol = moving * 5;
    years.push({ age: ag, year: y + ag, g, moving,
      o, c, h: Math.min(100, Math.max(o, c) + vol), l: Math.max(0, Math.min(o, c) - vol) });
    prevC = c;
  }
  years.forEach((yr, i) => {
    let s = 0, n = 0;
    for (let k = Math.max(0, i - 4); k <= i; k++) { s += years[k].c; n++; }
    yr.ma = Math.round(s / n);
  });
  const decades = [];
  for (let dd = 0; dd < 9; dd++) {
    const seg = years.slice(dd * 10, dd * 10 + 10);
    decades.push({ age0: dd * 10, label: `${dd * 10}–${dd * 10 + 9}歲`,
      o: seg[0].o, c: seg[9].c,
      h: Math.max(...seg.map(s => s.h)), l: Math.min(...seg.map(s => s.l)),
      g: seg[5].g, moving: Math.round(seg.reduce((s, x) => s + x.moving, 0) / 10) });
  }
  // 平滑運勢（三角核寬 9，畫曲線用；c 保留原始值供明細）
  const KW = [1, 2, 3, 4, 5, 4, 3, 2, 1], KS = 25;
  years.forEach((yr, i) => {
    let s = 0;
    for (let k = -4; k <= 4; k++) s += years[Math.max(0, Math.min(90, i + k))].c * KW[k + 4];
    yr.sc = Math.round(s / KS);
  });
  // 高峰（標在曲線上，用平滑值）
  const cands = [];
  for (let i = 4; i < 87; i++) {
    const c = years[i].sc;
    if (c >= 58 && c >= years[i-1].sc && c >= years[i+1].sc) cands.push(i);
  }
  cands.sort((a, b) => years[b].sc - years[a].sc);
  const peaks = [];
  for (const p of cands) { if (peaks.every(q => Math.abs(q - p) > 12)) peaks.push(p); if (peaks.length >= 3) break; }
  return { y, m, d, seed, ming, years, decades, peaks, view: "curve", decSel: null, sel: null };
}
function smoothLine(x, pts) {
  x.beginPath();
  x.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    x.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6,
      p2.x, p2.y);
  }
}
function animateLife() {
  const t0 = performance.now(), DUR = 2000;
  let chimed = false;
  function frame(now) {
    const p = Math.min(1, (now - t0) / DUR);
    LIFE.animP = p;
    drawLife();
    if (p >= 0.85 && !chimed) { chimed = true; lifeChime(); }
    if (p < 1) requestAnimationFrame(frame);
    else { LIFE.animP = 1; drawLife(); }
  }
  requestAnimationFrame(frame);
}
const easeOut = p => 1 - Math.pow(1 - p, 3);
function drawLife() {
  if (!LIFE) return;
  const cv = $("lifeCanvas");
  const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = 360;
  if (!W) return;
  cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (LIFE.view === "curve") drawCurve(x, W, H);
  else if (LIFE.view === "dec") drawDec(x, W, H);
  else drawYears(x, W, H);
  const lg = $("lifeLegend");
  if (lg) {
    const en = typeof LANG !== "undefined" && LANG === "en";
    lg.textContent = LIFE.view === "curve"
      ? (en ? "The gold line is your smoothed life rhythm; peaks mark strong years. The dashed line is this year." : "金線是平滑後的人生起伏，金點標的是高峰年齡與卦名，虛線是今年。")
      : LIFE.view === "dec"
      ? (en ? "Each bar is a decade — rust-red rises, pine-green falls; the number is the fortune score at decade's end. Taller small bars below mean more change that decade. Tap a bar for year by year." : "每根柱子是十年：赭紅往上、松綠往下，數字是十年末的運勢分數；下方小柱越高，那十年變動越大。點柱子看逐年。")
      : (en ? "Each bar is a year — rust-red rises, pine-green falls; the number is that year's fortune score. The gold line is the five-year average. Small bars below show changing lines: taller means more change." : "每根柱子是一年：赭紅往上、松綠往下，數字是當年運勢分數；金線是近五年平均，看大方向；下方小柱是當年動爻數，越高變動越大。");
  }
}
function drawCurve(x, W, H) {
  const padL = 12, padR = 12, padT = 34, padB = 36;
  const ap = (LIFE.animP == null) ? 1 : LIFE.animP;
  const e = easeOut(Math.min(1, ap));
  const py = v => padT + (100 - v) / 100 * (H - padT - padB);
  const px = i => padL + i / 90 * (W - padL - padR);
  const pts = LIFE.years.map((d, i) => ({ x: px(i), y: py(d.sc) }));
  // 遠山兩層（淡墨）
  x.save(); x.globalAlpha = Math.min(1, ap * 1.8);
  [[0.42, 20, "rgba(217,201,163,.06)"], [0.62, 10, "rgba(217,201,163,.09)"]].forEach(([k, off, col]) => {
    const rp = LIFE.years.map((d, i) => ({ x: px(i), y: py(d.sc * k + off) }));
    smoothLine(x, rp);
    x.lineTo(rp[90].x, H - padB); x.lineTo(rp[0].x, H - padB); x.closePath();
    x.fillStyle = col; x.fill();
  });
  x.restore();
  // 雲霧（後現）
  x.save(); x.globalAlpha = Math.max(0, Math.min(1, (ap - 0.45) * 2.2));
  [[0.22, 0.40, 0.30], [0.58, 0.28, 0.34], [0.82, 0.48, 0.26]].forEach(([fx, fy, fw]) => {
    const fg = x.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * fw / 2);
    fg.addColorStop(0, "rgba(243,236,220,.16)"); fg.addColorStop(1, "rgba(243,236,220,0)");
    x.fillStyle = fg; x.fillRect(0, 0, W, H);
  });
  x.restore();
  // 山水填色＋曲線（progressive 繪製）
  const nPts = Math.max(2, Math.ceil(pts.length * e));
  const sub = pts.slice(0, nPts);
  const gr = x.createLinearGradient(0, padT, 0, H - padB);
  gr.addColorStop(0, "rgba(217,184,119,.22)"); gr.addColorStop(1, "rgba(217,184,119,0)");
  smoothLine(x, sub);
  x.lineTo(sub[nPts - 1].x, H - padB); x.lineTo(sub[0].x, H - padB); x.closePath();
  x.fillStyle = gr; x.fill();
  // 淡金網格＋50 中軸
  x.save(); x.lineWidth = 1;
  [25, 75].forEach(v => { x.strokeStyle = "rgba(217,201,163,.08)"; x.beginPath(); x.moveTo(padL, py(v)); x.lineTo(W - padR, py(v)); x.stroke(); });
  x.strokeStyle = "rgba(217,201,163,.32)"; x.setLineDash([4, 5]);
  x.beginPath(); x.moveTo(padL, py(50)); x.lineTo(W - padR, py(50)); x.stroke(); x.setLineDash([]);
  x.fillStyle = "rgba(203,189,151,.75)"; x.font = "10px serif"; x.textAlign = "left";
  x.fillText("50", padL + 2, py(50) - 4); x.restore();
  smoothLine(x, sub);
  x.strokeStyle = "#d9b877"; x.lineWidth = 2.4; x.lineJoin = "round";
  x.shadowColor = "rgba(232,200,122,.45)"; x.shadowBlur = 6; x.stroke(); x.shadowBlur = 0;
  // 高峰標註（動畫走完才彈出）
  if (ap >= 0.98) {
  const pop = Math.min(1, (ap - 0.98) / 0.02);
  x.textAlign = "center"; x.font = "12px serif";
  LIFE.peaks.forEach(p => {
    const d = LIFE.years[p];
    x.fillStyle = "#e8c87a";
    x.beginPath(); x.arc(px(p), py(d.sc), 4.5 * (0.5 + 0.5 * pop), 0, 7); x.fill();
    x.strokeStyle = "rgba(232,200,122,.55)"; x.lineWidth = 1;
    x.beginPath(); x.arc(px(p), py(d.sc), 8 * (0.5 + 0.5 * pop), 0, 7); x.stroke();
    x.fillStyle = "#cbbd97";
    x.fillText(`${p}歲・${d.g.name}`, px(p), py(d.sc) - 12);
  });
  // 「今」標記
  const nowA = Math.max(0, Math.min(90, new Date().getFullYear() - LIFE.y));
  x.strokeStyle = "rgba(232,200,122,.8)"; x.setLineDash([5, 4]); x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(px(nowA), padT - 6); x.lineTo(px(nowA), H - padB); x.stroke(); x.setLineDash([]);
  x.fillStyle = "#12241b";
  const tw = 30;
  const bx = Math.min(Math.max(px(nowA) - tw / 2, padL), W - padR - tw);
  x.beginPath(); x.roundRect(bx, 2, tw, 22, 4); x.fill();
  x.strokeStyle = "#d9c9a3"; x.lineWidth = 1; x.stroke();
  x.fillStyle = "#e8d5a8"; x.font = "13px serif";
  x.fillText("今", bx + tw / 2, 18);
  }
  // 選中年
  if (LIFE.sel != null) {
    const d = LIFE.years[LIFE.sel];
    x.fillStyle = "#e8c87a";
    x.beginPath(); x.arc(px(LIFE.sel), py(d.sc), 5.5, 0, 7); x.fill();
    x.fillStyle = "#12241b";
    x.beginPath(); x.arc(px(LIFE.sel), py(d.sc), 2.2, 0, 7); x.fill();
  }
  // X 軸
  x.fillStyle = "#a9a58f"; x.font = "11px serif";
  for (let a = 0; a <= 90; a += 10) x.fillText(a + "歲", px(a), H - 12);
  LIFE._geom = { kind: "curve", padL, padR, W };
}
function drawKBase(x, W, H, data, labels, opts) {
  opts = opts || {};
  const padL = 8, padR = 8, padT = 30, padB = 34, volH = 42;
  const priceH = H - padT - padB - volH - 14;
  const py = v => padT + (100 - v) / 100 * priceH;
  const n = data.length, step = (W - padL - padR) / n, cw = Math.max(4, Math.min(26, step * 0.42));
  // 進場升起（reduced-motion 靜態）
  let p = 1;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && LIFE._kT0) {
    p = Math.min(1, (performance.now() - LIFE._kT0) / 750);
    if (p < 1 && !LIFE._kRaf) { LIFE._kRaf = true; requestAnimationFrame(() => { LIFE._kRaf = false; drawLife(); }); }
  }
  const e = easeOut(p), grow = v => 50 + (v - 50) * e;
  // 淡金網格＋50 中軸
  x.save(); x.lineWidth = 1;
  [0, 25, 75, 100].forEach(v => { x.strokeStyle = "rgba(217,201,163,.08)"; x.beginPath(); x.moveTo(padL, py(v)); x.lineTo(W - padR, py(v)); x.stroke(); });
  x.strokeStyle = "rgba(217,201,163,.34)"; x.setLineDash([4, 5]);
  x.beginPath(); x.moveTo(padL, py(50)); x.lineTo(W - padR, py(50)); x.stroke(); x.setLineDash([]);
  x.fillStyle = "rgba(203,189,151,.8)"; x.font = "10px serif"; x.textAlign = "left";
  x.fillText("50", padL + 2, py(50) - 4);
  // 量柱基線
  x.strokeStyle = "rgba(217,201,163,.14)";
  x.beginPath(); x.moveTo(padL, H - padB); x.lineTo(W - padR, H - padB); x.stroke();
  x.restore();
  const vmax = Math.max(...data.map(d => d.moving), 1);
  const cs = data.map(d => d.c), cMax = Math.max(...cs), cMin = Math.min(...cs);
  data.forEach((d, i) => {
    const cx = padL + step * (i + 0.5);
    const up = d.c >= d.o;
    const gBody = x.createLinearGradient(0, py(Math.max(d.o, d.c)), 0, py(Math.min(d.o, d.c)));
    if (up) { gBody.addColorStop(0, "#c46a52"); gBody.addColorStop(1, "#96422f"); }
    else { gBody.addColorStop(0, "#4a7d63"); gBody.addColorStop(1, "#2c5040"); }
    const edge = up ? "rgba(238,190,160,.6)" : "rgba(165,205,180,.55)";
    const wick = up ? "rgba(196,106,82,.9)" : "rgba(90,140,112,.9)";
    // 「今」柱金框
    if (opts.nowIdx === i) {
      x.save(); x.strokeStyle = "rgba(232,200,122,.85)"; x.lineWidth = 1.2;
      x.beginPath(); x.roundRect(cx - step / 2 + 3, padT - 24, step - 6, priceH + 30, 5); x.stroke();
      x.fillStyle = "#12241b"; x.beginPath(); x.roundRect(cx - 13, padT - 27, 26, 18, 4); x.fill();
      x.strokeStyle = "#d9c9a3"; x.stroke();
      x.fillStyle = "#e8d5a8"; x.font = "11px serif"; x.textAlign = "center";
      x.fillText(typeof LANG !== "undefined" && LANG === "en" ? "Now" : "今", cx, padT - 14);
      x.restore();
    }
    // 影線（細）
    x.strokeStyle = wick; x.lineWidth = 1.3;
    x.beginPath(); x.moveTo(cx, py(grow(d.h))); x.lineTo(cx, py(grow(d.l))); x.stroke();
    // 柱體（漸層＋細邊，選中金邊光暈）
    const yO = py(grow(d.o)), yC = py(grow(d.c));
    const top = Math.min(yO, yC), bh = Math.max(2.5, Math.abs(yC - yO));
    x.save();
    if (opts.selIdx === i) { x.shadowColor = "rgba(232,200,122,.65)"; x.shadowBlur = 9; }
    x.fillStyle = gBody;
    x.beginPath(); x.roundRect(cx - cw / 2, top, cw, bh, 2); x.fill();
    x.shadowBlur = 0;
    x.strokeStyle = opts.selIdx === i ? "#e8c87a" : edge;
    x.lineWidth = opts.selIdx === i ? 1.6 : 1; x.stroke();
    x.restore();
    // 分數標籤（最高金字加點、最低淡字）
    x.save(); x.globalAlpha = p; x.textAlign = "center";
    const isMax = d.c === cMax, isMin = d.c === cMin && cMin !== cMax;
    x.font = (isMax ? "bold 12px" : "11px") + " serif";
    x.fillStyle = isMax ? "#e8c87a" : isMin ? "#8f9a8c" : "#cbbd97";
    const ly = Math.max(11, py(Math.max(d.o, d.c)) - 7);
    x.fillText(String(d.c), cx, opts.nowIdx === i ? Math.max(ly, padT - 2) : ly);
    if (isMax) { x.fillStyle = "#e8c87a"; x.beginPath(); x.arc(cx, ly + 5, 1.8, 0, 7); x.fill(); }
    x.restore();
    // 量柱（同色系半透明漸層）
    const vh = d.moving / vmax * volH * e;
    if (vh > 0.5) {
      const gVol = x.createLinearGradient(0, H - padB - vh, 0, H - padB);
      gVol.addColorStop(0, up ? "rgba(196,106,82,.55)" : "rgba(90,140,112,.55)");
      gVol.addColorStop(1, up ? "rgba(150,66,47,.18)" : "rgba(44,80,64,.18)");
      x.fillStyle = gVol;
      x.beginPath(); x.roundRect(cx - cw / 2, H - padB - vh, cw, vh, 2); x.fill();
    }
  });
  x.fillStyle = "#a9a58f"; x.font = "11px serif"; x.textAlign = "center";
  labels.forEach((lbl, i) => { if (lbl) x.fillText(lbl, padL + step * (i + 0.5), H - 12); });
  return { padL, step, n, padT, priceH };
}
function drawDec(x, W, H) {
  const nowDec = Math.min(8, Math.floor(lifeNowAge() / 10));
  LIFE._geom = { kind: "dec", ...drawKBase(x, W, H, LIFE.decades, LIFE.decades.map((d, i) => i % 2 === 0 ? d.label : null), { nowIdx: nowDec }) };
}
function drawYears(x, W, H) {
  const seg = LIFE.years.slice(LIFE.decSel * 10, LIFE.decSel * 10 + 10);
  const nowAge = lifeNowAge();
  const g = drawKBase(x, W, H, seg, seg.map((d, i) => i % 2 === 0 ? d.age + "歲" : null),
    { nowIdx: seg.findIndex(d => d.age === nowAge), selIdx: seg.findIndex(d => d.age === LIFE.sel) });
  // 近五年平均金線
  const py = v => g.padT + (100 - v) / 100 * g.priceH;
  x.strokeStyle = "#d9b877"; x.lineWidth = 1.6; x.lineJoin = "round";
  x.shadowColor = "rgba(232,200,122,.4)"; x.shadowBlur = 4; x.beginPath();
  seg.forEach((d, i) => { const cx = g.padL + g.step * (i + 0.5); i ? x.lineTo(cx, py(d.ma)) : x.moveTo(cx, py(d.ma)); });
  x.stroke(); x.shadowBlur = 0;
  LIFE._geom = { kind: "years", ...g };
}
function buildLifeSel() {
  const sel = $("lifeYearSel");
  let opts;
  if (LIFE.view === "dec") {
    opts = LIFE.decades.map((d, j) => `<option value="d${j}">${d.label}（${LIFE.y + d.age0}年起）</option>`);
  } else {
    const list = LIFE.view === "curve" ? LIFE.years : LIFE.years.slice(LIFE.decSel * 10, LIFE.decSel * 10 + 10);
    opts = list.map(d => `<option value="${d.age}">${d.age}歲・${d.year}年</option>`);
  }
  sel.innerHTML = opts.join("");
  sel.onchange = () => {
    const v = sel.value;
    if (v[0] === "d") drillDec(Number(v.slice(1)));
    else selectLife(Number(v));
  };
}
function drillDec(j) {
  LIFE.view = "years"; LIFE.decSel = j; LIFE._kT0 = performance.now();
  document.querySelectorAll("#lifeSwitch button").forEach(x => x.classList.toggle("on", x.dataset.v === "dec"));
  $("lifeBack").style.display = "";
  buildLifeSel();
  selectLife(j * 10 + 5);
}
function selectLife(i) {
  LIFE.sel = i;
  const d = LIFE.years[i];
  if (!d) return;
  if (LIFE.view !== "dec") $("lifeYearSel").value = String(i);
  const g = d.g;
  $("lifeInfo").innerHTML = `<div class="yr">${d.age}歲・${d.year}年</div>
    <div class="gname">${guaLabel(g.n, g.name)}</div>
    <div>${esc(g.guaci)}</div>
    <div style="color:var(--ink2);font-size:.85rem;">${d.moving > 0 ? "動盪 " + d.moving + " 爻" : "平穩無動爻"}・運勢 ${d.c}</div>
    <div style="margin-top:8px;"><a class="xlink" href="/liunian" style="margin:4px auto 0;">已記住你的生日・一鍵看 2027 逐月詳解與宜忌 →</a></div>`;
  drawLife();
}
/* ---------- 命運格局解讀 ---------- */
function lifePattern() {
  const ys = LIFE.years;
  const avg = (x, y) => { let s = 0, n = 0; for (let i = x; i <= y; i++) { s += ys[i].sc; n++; } return s / n; };
  const early = avg(0, 29), mid = avg(30, 59), late = avg(60, 90);
  const vals = ys.map(d => d.sc);
  const vol = Math.max(...vals) - Math.min(...vals);
  if (late > mid + 2 && mid > early + 2) return ["步步高升型", "你的山水一路向上，越走越高。時間是你的朋友，急什麼。"];
  if (mid > early + 8 && mid > late + 8) return ["中年高峰型", "人生最高峰落在中年，前半場積累，後半場收成，節奏剛剛好。"];
  if (early > mid + 5 && early > late + 5) return ["先盛後穩型", "早年得意，起點比人高。記得為後半場留白，守得住才是贏。"];
  if (vol > 38) return ["波瀾壯闊型", "起伏比別人大，但每一次低谷都墊高了下一波。高峰值得，低谷別怕。"];
  return ["細水長流型", "沒有大起大落，穩穩走就是你的贏法。別人追浪，你走自己的路。"];
}
/* ---------- 人生自傳：七章故事 ---------- */
const LIFE_STAGES = [
  { name: "童年", a0: 0, a1: 12, open: "故事從{by}年開始，你帶著{ming}的命來到這個世界，什麼都不懂，什麼都敢。" },
  { name: "少年", a0: 13, a1: 19, open: "十三歲，世界開始有了稜角，你第一次發現，大人也有答不出來的問題。" },
  { name: "青年", a0: 20, a1: 29, open: "二十歲，你走出家門，風很大，但你決定先走再說。" },
  { name: "壯年", a0: 30, a1: 39, open: "三十歲，人生的第一個分水嶺，每個選擇都開始有了重量。" },
  { name: "中年", a0: 40, a1: 49, open: "四十歲，你終於學會分辨，什麼是真正重要的，什麼只是喧囂。" },
  { name: "盛年", a0: 50, a1: 59, open: "五十歲，你不再跟命運較勁，開始學會跟它合作。" },
  { name: "晚年", a0: 60, a1: 90, open: "六十歲以後，山水漸緩，你開始把故事，說給別人聽。" },
];
function stageSeg(a0, a1) { return LIFE.years.filter(d => d.age >= a0 && d.age <= a1); }
function stageAvg(seg) { return seg.reduce((s, d) => s + d.sc, 0) / seg.length; }
function lifeStoryHTML() {
  const nowA = lifeNowAge();
  const ming = LIFE.ming.name, by = LIFE.y;
  let prevAvg = null, html = "";
  LIFE_STAGES.forEach((st, si) => {
    const seg = stageSeg(st.a0, st.a1);
    if (!seg.length) return;
    const avg = stageAvg(seg);
    let peak = seg[0], valley = seg[0];
    seg.forEach(d => { if (d.sc > peak.sc) peak = d; if (d.sc < valley.sc) valley = d; });
    const len = st.a1 - st.a0 + 1;
    const open = st.open.replace("{by}", by).replace("{ming}", ming);
    let trend;
    const span = peak.sc - valley.sc;
    const vi = si % 3;
    if (span >= 30) trend = [
      `這${len}年大起大落，${peak.age}歲行「${peak.g.name}」卦站上高處，${valley.age}歲遇「${valley.g.name}」卦跌入低谷，像兩座對望的山。`,
      `這${len}年像坐雲霄飛車，${peak.age}歲「${peak.g.name}」卦的高，和${valley.age}歲「${valley.g.name}」卦的低，你都嘗過了。`,
      `高高低低的一段路，${peak.age}歲「${peak.g.name}」卦給你掌聲，${valley.age}歲「${valley.g.name}」卦教你謙卑。`][vi];
    else if (prevAvg !== null && avg > prevAvg + 4) trend = [
      `這${len}年一路向上，${peak.age}歲那年「${peak.g.name}」卦，是這段路的最高處。`,
      `坡度雖緩，但一直在往上，${peak.age}歲「${peak.g.name}」卦那年，你站得比十年前更高。`,
      `這${len}年是上坡路，走得慢但走得穩，${peak.age}歲「${peak.g.name}」卦是給你的獎章。`][vi];
    else if (prevAvg !== null && avg < prevAvg - 4) trend = [
      `這${len}年走下坡，${valley.age}歲那年「${valley.g.name}」卦最低，記得守，別亂動。`,
      `這${len}年是退潮期，${valley.age}歲「${valley.g.name}」卦那年水最淺，沉住氣，等水回來。`,
      `低調的${len}年，${valley.age}歲「${valley.g.name}」卦提醒你：收，是為了下一次放。`][vi];
    else trend = [
      `這${len}年沒有大風大浪，「${peak.g.name}」卦相伴，是細水長流的日子。`,
      `這${len}年步子不大，但每一步都踩得實，「${peak.g.name}」卦說，慢就是快。`,
      `日子平平地過，「${peak.g.name}」卦在這十年裡，是你安靜的底氣。`][vi];
    prevAvg = avg;
    const here = (nowA >= st.a0 && nowA <= st.a1) ? '<span class="here">你正在這裡</span>' : "";
    const repGua = peak.g.name;
    html += `<div class="story-ch"><div class="sch-t">第${["一","二","三","四","五","六","七"][si]}章・${st.name} <span>${st.a0}–${st.a1}歲・${by + st.a0}–${by + st.a1}年</span>${here}</div><p>${open}</p><p>${trend}</p><p class="sch-c">「${repGua}」——${esc(MING_TXT[repGua] || "")}</p></div>`;
  });
  return html;
}
function lifeReadingHTML() {
  const [name, desc] = lifePattern();
  return `<div class="life-reading"><div class="story-head">◈ 你的自傳</div>` + lifeStoryHTML() +
    `<div class="story-tail"><b>命運格局・${name}</b><p>${desc}</p><p class="how">怎麼看：曲線是運勢起伏・<span style="color:#8a6d2f">金點</span>是人生高峰・<span style="color:#8a6d2f">「今」</span>是你現在的位置・點曲線看那一年</p></div></div>`;
}
/* ---------- 命運山水音效（WebAudio 合成） ---------- */
let _lifeAC = null;
function lifeAC() {
  if (!_lifeAC) _lifeAC = new (window.AudioContext || window.webkitAudioContext)();
  if (_lifeAC.state === "suspended") _lifeAC.resume();
  return _lifeAC;
}
function lifeGong() {
  try {
    const ac = lifeAC(), t = ac.currentTime;
    [[196, .5], [294, .28], [392, .16]].forEach(([f, g]) => {
      const o = ac.createOscillator(), gn = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(g * 0.5, t + 0.03);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + 2.3);
    });
  } catch (e) {}
}
function lifeChime() {
  try {
    const ac = lifeAC(), t = ac.currentTime;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = "triangle"; o.frequency.value = 880;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + 1);
  } catch (e) {}
}
function lifeGo() {
  const v = $("birthDate").value;
  if (!v) { toast("請先選擇出生日期"); return; }
  const [yy, mm, dd] = v.split("-").map(Number);
  localStorage.setItem("yiwen_birth", v);
  LIFE = buildLife(yy, mm, dd);
  const mg = LIFE.ming;
  const mingTxt = MING_TXT[mg.name] || "";
  $("lifeMing").innerHTML = `<div style="color:var(--ink2);font-size:.85rem;letter-spacing:.2em;">你的命卦</div><div style="font-size:1.35rem;letter-spacing:.12em;margin:6px 0;"><b>${guaLabel(mg.n, mg.name)}</b></div>${guaLinesHTML(mg.name)}<div class="ming-txt">${esc(mingTxt)}<div class="hint" style="margin-top:4px;">命卦小傳講的是傾向，不是定論。</div></div><div style="color:var(--ink2);font-size:.9rem;margin-top:6px;">${esc(mg.guaci)}</div>`;
  ["lifeSwitch", "lifeCanvas", "lifeLegend", "lifePick", "lifeInfo", "lifeShare"].forEach(id => $(id).style.display = "");
  $("lifeReading").innerHTML = lifeReadingHTML();
  const sc = $("lifeScroll"); sc.style.display = "";
  sc.classList.remove("unroll"); void sc.offsetWidth; sc.classList.add("unroll");
  lifeGong();
  animateLife();
  $("lifeBack").style.display = "none";
  document.querySelectorAll("#lifeSwitch button").forEach(x => x.classList.toggle("on", x.dataset.v === "curve"));
  buildLifeSel();
  selectLife(lifeNowAge());
}
$("lifeGo").addEventListener("click", lifeGo);
const lifeNowAge = () => Math.max(0, Math.min(90, new Date().getFullYear() - LIFE.y));
const lifeDecHint = () => { $("lifeInfo").innerHTML = `<div style="color:var(--ink2);font-size:.9rem;">點一根柱子，看那十年每一年的運勢。</div>`; };
document.querySelectorAll("#lifeSwitch button").forEach(b => b.onclick = () => {
  if (!LIFE) return;
  LIFE.view = b.dataset.v; LIFE._kT0 = performance.now();
  document.querySelectorAll("#lifeSwitch button").forEach(x => x.classList.toggle("on", x === b));
  $("lifeBack").style.display = "none";
  buildLifeSel();
  if (LIFE.view === "curve") { LIFE.sel = null; selectLife(lifeNowAge()); }
  else { LIFE.sel = null; lifeDecHint(); drawLife(); }
});
$("lifeBack").addEventListener("click", () => {
  if (!LIFE) return;
  LIFE.view = "dec"; LIFE.sel = null; LIFE._kT0 = performance.now();
  document.querySelectorAll("#lifeSwitch button").forEach(x => x.classList.toggle("on", x.dataset.v === "dec"));
  $("lifeBack").style.display = "none";
  buildLifeSel();
  lifeDecHint(); drawLife();
});
/* ---------- 命運山水圖卡分享 ---------- */
function wrapText(x, text, maxW) {
  const lines = []; let line = "";
  for (const ch of text) {
    if (x.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
    else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
$("lifeShare").addEventListener("click", async () => {
  if (!LIFE) return;
  gaEvent("share_card_click", { source: "life" });
  LIFE.animP = 1;
  const W = 1080, H = 1350;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  await cardFont();
  await cardBase(x, W, H, "img/home-hero.webp", 460);
  x.textAlign = "center";
  x.fillStyle = "#f3ecdc"; x.font = `36px ${CARD_SERIF}`;
  try { x.letterSpacing = "6px"; } catch (e) {}
  x.fillText("易問・人生命運山水", W / 2, 116);
  const mg = LIFE.ming;
  cardName(x, W, `${guaLabel(mg.n, mg.name)}`, 560);
  try { x.letterSpacing = "0px"; } catch (e) {}
  x.fillStyle = "#d9c9a3"; x.font = `34px ${CARD_SERIF}`;
  let yy = 632;
  wrapLinesC(x, MING_TXT[mg.name] || "", 860, 2).forEach(ln => { x.fillText(ln, W / 2, yy); yy += 52; });
  const sc = document.createElement("canvas"); sc.width = 960; sc.height = 300;
  const sx = sc.getContext("2d");
  sx.fillStyle = "rgba(243,236,220,.04)"; sx.fillRect(0, 0, 960, 300);
  const keepGeom = LIFE._geom;
  drawCurve(sx, 960, 300);
  LIFE._geom = keepGeom;
  x.drawImage(sc, 60, yy + 6, 960, 300);
  yy = yy + 6 + 300 + 54;
  x.fillStyle = "#f3ecdc"; x.font = `32px ${CARD_SERIF}`;
  x.fillText("人生高峰", W / 2, yy);
  x.fillStyle = "#e8c87a"; x.font = `32px ${CARD_SERIF}`;
  x.fillText(LIFE.peaks.map(p => `${p}歲・${LIFE.years[p].g.name}`).join("　"), W / 2, yy + 54);
  await cardSeal(x, W, H);
  cardFooter(x, W, H);
  showCardPreview(cv.toDataURL("image/png"), "易問-命運山水.png", `這是我在易問排出的人生命運山水，命卦是第${mg.n}卦・${mg.name}卦。你也可以免費排一張，看看自己的人生高峰在哪幾歲：https://yiwen64.com/${refMyCode() ? "?ref=" + refMyCode() : ""}`, "life");
});
$("lifeCanvas").addEventListener("click", e => {
  if (!LIFE || !LIFE._geom) return;
  const r = $("lifeCanvas").getBoundingClientRect();
  const gm = LIFE._geom;
  const x = e.clientX - r.left;
  if (gm.kind === "curve") {
    const i = Math.round((x - gm.padL) / (gm.W - gm.padL - gm.padR) * 90);
    if (i >= 0 && i <= 90) selectLife(i);
  } else if (gm.kind === "dec") {
    const j = Math.floor((x - gm.padL) / gm.step);
    if (j >= 0 && j < 9) drillDec(j);
  } else {
    const k = Math.floor((x - gm.padL) / gm.step);
    if (k >= 0 && k < 10) selectLife(LIFE.decSel * 10 + k);
  }
});
let _lrzT = null;
window.addEventListener("resize", () => { clearTimeout(_lrzT); _lrzT = setTimeout(drawLife, 200); });
(function lifeInit() {
  const v = localStorage.getItem("yiwen_birth");
  if (v && $("birthDate")) { $("birthDate").value = v; }
})();

/* ---------- 專題模板 ---------- */
const TOPIC_TPL = {
"求職": "我該不該接受＿＿公司的 offer？職位是＿＿，年薪＿＿萬，我最猶豫的是＿＿。",
"感情": "我跟＿＿目前的狀態是＿＿，讓我在意的是＿＿，該繼續還是放手？",
"創業": "我想做＿＿（項目），預計投入＿＿萬，現在最大的不確定是＿＿，時機對嗎？",
"考試": "＿＿考試在＿＿月登場，我目前的準備程度是＿＿，該把力氣放在哪裡？",
"人際": "我跟＿＿（同事／朋友／家人）最近＿＿，我想＿＿，怎麼做比較好？",
"抉擇": "我在「＿＿」和「＿＿」之間猶豫，考量的是＿＿，該怎麼選？",
"商戰": "面對＿＿（對手／競爭局面），我的優勢是＿＿、劣勢是＿＿，下一步該攻還是守？"
};
let curTopic = "";
$("q").addEventListener("input", () => {
curTopic = "";
});
$("goDivine").addEventListener("click", doDivine);
$("goAI").addEventListener("click", goAI);
(function handleReturn() {
  const q = new URLSearchParams(location.search);
  if (q.get("login") === "ok") { toast("登入成功，歡迎回來"); history.replaceState(null, "", location.pathname); loadMe(); }
  if (q.get("login") === "fail") { toast("登入失敗，請再試一次"); history.replaceState(null, "", location.pathname); }
  if (q.get("paid") === "1") { toast("付款成功，額度已入帳"); history.replaceState(null, "", location.pathname); setTimeout(() => loadMe(), 1500); }
})();
/* ---------- 圖卡分享（2026-12-16：分享出去要有圖卡，不要只有連結） ---------- */
// 連結寫進 text、不放 url 欄位：files+url 同送時 LINE 會丟掉圖，只剩連結。
async function shareCardFile(dataURL, filename, text, audio) {
  // audio: { blob, name } 卦音 WAV（可缺）。三層退路：
  // ① 圖卡＋聲音一起分享 ② 裝置不收雙檔→只分享圖卡，文案明說聲音沒跟上、點連結聽
  // ③ 無系統分享→圖卡（＋聲音）下載、文案複製，貼到 LINE 即可。
  const noAudioNote = "\n（聲音沒能一起傳出，點上面的連結就能聽這一卦）";
  const fallback = () => {
    const dl = (href, name) => {
      const a = document.createElement("a");
      a.download = name; a.href = href;
      document.body.appendChild(a); a.click(); a.remove();
    };
    dl(dataURL, filename);
    let audioUrl = "";
    if (audio && audio.blob) { audioUrl = URL.createObjectURL(audio.blob); dl(audioUrl, audio.name); }
    const msg = audio ? "圖卡和卦音已下載、文案已複製，一起貼到 LINE 即可"
                      : "圖卡已下載、文案已複製，貼到 LINE 即可";
    const done = () => { toast(msg); if (audioUrl) setTimeout(() => URL.revokeObjectURL(audioUrl), 4000); };
    const copyText = audio ? (text || "") + noAudioNote : text;
    if (copyText && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(copyText).then(done).catch(() => copyFallback(copyText, done));
    } else if (copyText) copyFallback(copyText, done);
    else toast(audio ? "圖卡和卦音已下載，貼到 LINE 即可" : "圖卡已下載，貼到 LINE 即可");
    return "download";
  };
  const track = mode => { try { gaEvent("guayin_share", { mode }); } catch (e) {} return mode; };
  try {
    const bin = atob(dataURL.split(",")[1] || "");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const imgFile = new File([new Blob([bytes], { type: "image/png" })], filename, { type: "image/png" });
    const files = [imgFile];
    if (audio && audio.blob) files.push(new File([audio.blob], audio.name, { type: "audio/wav" }));
    if (navigator.share && navigator.canShare) {
      if (files.length > 1 && navigator.canShare({ files })) {
        await navigator.share({ files, text: text || "" });
        return track("image+audio");
      }
      if (navigator.canShare({ files: [imgFile] })) {
        await navigator.share({ files: [imgFile], text: (text || "") + (audio ? noAudioNote : "") });
        if (audio) toast("這個裝置沒辦法把聲音一起傳出，已分享圖卡＋連結，點連結就能聽這一卦");
        return track(audio ? "image_only_degraded" : "image_only");
      }
    }
  } catch (e) {
    if (e && e.name === "AbortError") return "aborted"; // 使用者自己取消，不報錯也不下載
  }
  return track(fallback());
}
/* ---------- 圖卡預覽 ---------- */
function showCardPreview(dataURL, filename, shareText, source, audioSpec) {
  let m = $("cardModal");
  if (!m) {
    m = document.createElement("div");
    m.id = "cardModal";
    m.innerHTML = `<div class="cardmodal-bg"></div><div class="cardmodal-box">
      <img id="cardModalImg" alt="圖卡預覽">
      <div class="cardmodal-actions">
        <button id="cardModalShare" class="btn">分享圖卡</button>
        <a id="cardModalDl" class="btn ghost" target="_blank" rel="noopener">下載圖片</a>
        <button id="cardModalClose" class="btn ghost">關閉</button>
      </div>
      <div class="hint" id="cardModalHint">按「分享圖卡」可直接傳到 LINE；長按圖片也可儲存到相簿</div>
    </div>`;
    document.body.appendChild(m);
    m.querySelector(".cardmodal-bg").onclick = closeCardModal;
    m.querySelector("#cardModalClose").onclick = closeCardModal;
  }
  $("cardModalImg").src = dataURL;
  const dl = $("cardModalDl");
  dl.href = dataURL; dl.download = filename;
  const shareBtn = $("cardModalShare"), hint = m.querySelector(".hint");
  const canAudio = !!(audioSpec && window.GuaYin && GuaYin.renderWav);
  // 預覽一開就在背景把卦音渲染好：按分享時直接送出，不讓等待吃掉系統分享的時機
  const audioPromise = canAudio
    ? GuaYin.renderWav(audioSpec.bits, audioSpec.moving)
        .then(r => ({ blob: r.blob, name: `易問_${audioSpec.name}卦音.wav` }))
        .catch(() => null)
    : Promise.resolve(null);
  shareBtn.textContent = canAudio ? "分享圖卡＋卦音" : "分享圖卡";
  if (hint) hint.textContent = canAudio
    ? "按分享，圖卡和這一卦的聲音（約 30 秒）一起傳到 LINE；裝置不支援雙檔時會改傳圖卡＋連結"
    : "按「分享圖卡」可直接傳到 LINE；長按圖片也可儲存到相簿";
  shareBtn.onclick = async () => {
    gaEvent("share_card_click", { source: (source || "card") + "_share" });
    const label = shareBtn.textContent;
    shareBtn.disabled = true; shareBtn.textContent = canAudio ? "正在做卦音…" : label;
    const audio = await audioPromise;
    shareBtn.disabled = false; shareBtn.textContent = label;
    shareCardFile(dataURL, filename, shareText || "https://yiwen64.com/", audio);
  };
  m.classList.add("open");
}
function closeCardModal() { const m = $("cardModal"); if (m) m.classList.remove("open"); }
$("shareBtn").addEventListener("click", () => { gaEvent("share_card_click", { source: "ask" }); shareCard(); });
document.addEventListener("click", e => {
  const p = $("authPanel");
  if (p && p.classList.contains("open") && !e.target.closest(".auth-menu")) p.classList.remove("open");
});
$("askAgain").addEventListener("click", () => {
$("q").value = "";
window.scrollTo({ top: 0, behavior: "smooth" });
setTimeout(() => { try { $("q").focus({ preventScroll: true }); } catch (e) { $("q").focus(); } }, 650);
});
/* ---------- 決策卦陣（Wave 4） ---------- */
const DC_XIAN = { 1: "乾", 2: "兌", 3: "離", 4: "震", 5: "巽", 6: "坎", 7: "艮", 8: "坤" };
const DC_WUXING = { "乾": "金", "兌": "金", "震": "木", "巽": "木", "坎": "水", "離": "火", "坤": "土", "艮": "土" };
const DC_SHENG = { "木": "火", "火": "土", "土": "金", "金": "水", "水": "木" };
const DC_KE = { "木": "土", "土": "水", "水": "火", "火": "金", "金": "木" };
function dcBitsOf(g) { const t = { "乾": [1,1,1], "兌": [1,1,0], "離": [1,0,1], "震": [1,0,0], "巽": [0,1,1], "坎": [0,1,0], "艮": [0,0,1], "坤": [0,0,0] }; return [...t[g.lower_trigram], ...t[g.upper_trigram]]; }
function dcGuaByTri(up, lo) { return GUA.find(g => g.upper_trigram === up && g.lower_trigram === lo); }
function dcTiyong(ben, movingIdx) {
  const mi = movingIdx && movingIdx.length ? movingIdx[0] : -1;
  let ti, yong;
  if (mi >= 0 && mi < 3) { yong = ben.lower_trigram; ti = ben.upper_trigram; }
  else if (mi >= 3) { yong = ben.upper_trigram; ti = ben.lower_trigram; }
  else { ti = ben.lower_trigram; yong = ben.upper_trigram; }
  const tw = DC_WUXING[ti], yw = DC_WUXING[yong];
  let rel, adj;
  if (tw === yw) { rel = "體用比和"; adj = 5; }
  else if (DC_SHENG[yw] === tw) { rel = "用生體"; adj = 15; }
  else if (DC_KE[tw] === yw) { rel = "體克用"; adj = 10; }
  else if (DC_SHENG[tw] === yw) { rel = "體生用"; adj = -10; }
  else { rel = "用克體"; adj = -15; }
  const yang = dcBitsOf(ben).reduce((s, b) => s + b, 0);
  const score = Math.max(5, Math.min(95, Math.round(yang / 6 * 100) + adj));
  return { ti, yong, rel, score, txt: `體卦${ti}（${tw}）・用卦${yong}（${yw}）・${rel}` };
}
function dcWordCast(label) {
  const clean = label.replace(/\s+/g, "");
  const n = [...clean].length;
  const upN = Math.ceil(n / 2) % 8 || 8;
  const loN = (n >= 2 ? Math.floor(n / 2) : n) % 8 || 8;
  const mv = n % 6 || 6;
  const ben = dcGuaByTri(DC_XIAN[upN], DC_XIAN[loN]);
  const zhiBits = dcBitsOf(ben).map((b, i) => i === mv - 1 ? 1 - b : b);
  const triOf = b => ({ "111": "乾", "110": "兌", "101": "離", "100": "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤" })[b];
  const zhi = dcGuaByTri(triOf(zhiBits.slice(3, 6).join("")), triOf(zhiBits.slice(0, 3).join("")));
  return { ben, zhi, movingIdx: [mv - 1], formula: `字數 ${n}：上卦 ${Math.ceil(n / 2)}÷8 餘 ${upN}→${DC_XIAN[upN]}；下卦 ${n >= 2 ? Math.floor(n / 2) : n}÷8 餘 ${loN}→${DC_XIAN[loN]}；動爻 ${n}÷6 餘 ${mv}` };
}
function dcCoinCast() {
  const yaos = [];
  for (let i = 0; i < 6; i++) { const { v } = coinToss(); yaos.push({ yang: v === 7 || v === 9, moving: v === 6 || v === 9 }); }
  const bits = yaos.map(y => y.yang ? 1 : 0);
  const triOf = b => ({ "111": "乾", "110": "兌", "101": "離", "100": "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤" })[b];
  const ben = dcGuaByTri(triOf(bits.slice(3, 6).join("")), triOf(bits.slice(0, 3).join("")));
  const movingIdx = yaos.map((y, i) => y.moving ? i : -1).filter(i => i >= 0);
  const zhiBits = bits.map((b, i) => movingIdx.includes(i) ? 1 - b : b);
  const zhi = movingIdx.length ? dcGuaByTri(triOf(zhiBits.slice(3, 6).join("")), triOf(zhiBits.slice(0, 3).join(""))) : ben;
  return { ben, zhi, movingIdx, formula: `銅錢六擲：${yaos.map(y => y.yang ? "陽" : "陰").join("")}${movingIdx.length ? `，動爻 ${movingIdx.map(i => i + 1).join("、")}` : "，無動爻"}` };
}
function dcPayload(o) {
  const ty = dcTiyong(o.ben, o.movingIdx);
  return { label: o.label, benGua: { name: o.ben.name, n: o.ben.n, guaci: o.ben.guaci, baihua: bhOf(o.ben.name) },
    zhiGua: { name: o.zhi.name, n: o.zhi.n, guaci: o.zhi.guaci, baihua: bhOf(o.zhi.name) },
    moving: o.movingIdx.map(i => ({ label: o.ben.yao[i].label, ben: o.ben.yao[i].text, zhi: o.zhi.yao[i].text, zhiLabel: o.zhi.yao[i].label })),
    tiyong: ty.txt, score: ty.score, _ty: ty };
}
const DC_TAICALC = [
  { kw: ["買房", "房貸", "房子", "購屋", "間房"], name: "房貸試算", url: "https://taicalc.com/tools/mortgage-calculator" },
  { kw: ["信貸", "貸款", "借錢"], name: "信貸試算", url: "https://taicalc.com/tools/personal-loan-calculator" },
  { kw: ["買車", "車貸", "汽車"], name: "車貸試算", url: "https://taicalc.com/tools/car-loan-calculator" },
  { kw: ["債務", "整合", "卡債"], name: "債務整合試算", url: "https://taicalc.com/tools/debt-consolidation-calculator" },
  { kw: ["租屋", "租金", "租"], name: "租屋補助試算", url: "https://taicalc.com/tools/rent-subsidy-calculator" },
  { kw: ["股票", "ETF", "投資", "基金"], name: "ETF 股息試算", url: "https://taicalc.com/tools/etf-dividend-calculator" },
  { kw: ["退休"], name: "退休金試算", url: "https://taicalc.com/tools/retirement-combined-calculator" },
];
const TY_PLAIN_DC = {"用生體":"外在條件在幫你，順勢推進、接受助力就好。","體克用":"主動權在你手上，事情在你掌控範圍內，可以主動出手。","體用比和":"內外同氣、節奏合拍，照原計畫穩步走就好。","體生用":"你會一直向外付出、耗損自己，先算好成本、留點力。","用克體":"外在壓力壓著你，先守、先避開鋒芒，等壓力過去再動。"};
function dcColHTML(tag, o, aiPart) {
  const ty = o._ty;
  return `<div class="dc-col"><h3>選項 ${tag}：${esc(o.label)}</h3>
    ${guaLinesHTML(o.benGua.name)}
    <div class="dc-score">${ty.score}</div>
    <div class="hint">${guaLabel(o.benGua.n, o.benGua.name)}${o.zhiGua.name !== o.benGua.name ? ` → ${o.zhiGua.name}` : ""}・卦象指標（本站算法）</div>
    <p style="font-size:.92rem;line-height:1.8;margin:4px 0 0;">${esc(TY_PLAIN_DC[ty.rel] || "")}</p>
    <div class="hint">${isEN() ? "Assumes: yang-line count plus Body–Function fit. A rhythm reference, not a win rate." : "假設：看陽爻多不多、你和這件事合不合拍。節奏參考，不是勝率。"}</div>
    <p class="rm-gua" style="font-size:.9rem;">${esc(o.benGua.guaci)}</p>
    <div class="dc-formula">${esc(o.formula)}<br>${esc(ty.txt)}</div>
    ${aiPart ? `<p style="font-size:.93rem;line-height:1.9;">${esc(aiPart.xiankuang || "")}</p><p style="font-size:.9rem;color:var(--cinnabar);">風險：${esc(aiPart.risk || "")}</p>` : ""}
  </div>`;
}
function dcSavePending(q, la, lb, A, B, verdict) {
  const dlv = $("dcDeadline") ? $("dcDeadline").value : "";
  const deadline = dlv ? Math.floor(new Date(dlv + "T23:59:59+08:00").getTime() / 1000) : 0;
  const entry = { id: (crypto.randomUUID ? crypto.randomUUID() : "d" + Date.now()), type: "decision", q, topic: "抉擇",
    ben: A.benGua.name, benN: A.benGua.n, zhi: B.benGua.name, zhiN: B.benGua.n, at: Date.now(), ai: null,
    dc: { a: la, b: lb, aScore: A.score, bScore: B.score, verdict: verdict || "", deadline, choice: "" } };
  const h = getHist(); h.unshift(entry); setHist(h); renderHist();
  fetchTimeout(API_BASE + "/api/decision/register", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId(), hist_id: entry.id, q, a_label: la, b_label: lb, a_ben: A.benGua.name, b_ben: B.benGua.name, deadline }) })
    .then(() => bindPushClient()).catch(() => {});
  return entry;
}
async function dcGo() {
  const q = $("dcQ").value.trim(), la = $("dcA").value.trim(), lb = $("dcB").value.trim();
  const out = $("dcOut");
  if (!q || !la || !lb) { out.innerHTML = `<p class="hint">請填抉擇問題與兩個選項。</p>`; return; }
  const method = $("dcMethod").value;
  const castA = method === "coin" ? dcCoinCast() : dcWordCast(la);
  const castB = method === "coin" ? dcCoinCast() : dcWordCast(lb);
  const A = dcPayload({ ...castA, label: la }), B = dcPayload({ ...castB, label: lb });
  A.formula = castA.formula; B.formula = castB.formula;
  gaEvent("decision_complete", { method }); /* 只送測法名（word/coin），不送問題與選項 */
  out.innerHTML = `<div class="dc-cols">${dcColHTML("A", A, null)}${dcColHTML("B", B, null)}</div><div class="loading">卦陣對照中…</div>`;
  const btn = $("dcGo"); btn.disabled = true;
  try {
    const r = await fetchTimeout(API_BASE + "/divine/decision", { method: "POST", headers: authHeaders(),
      body: JSON.stringify({ lang: LANG, client_id: clientId(), question: q, a: A, b: B }) }, 30000);
    if (r.status === 402 || r.status === 429) {
      let _m = "", _c = ""; try { const _j = await r.json(); _m = _j.message || ""; _c = _j.error || ""; } catch (e) {}
      dcSavePending(q, la, lb, A, B, "");
      out.innerHTML = `<div class="dc-cols">${dcColHTML("A", A, null)}${dcColHTML("B", B, null)}</div>` + (r.status === 429 ? `<p class="hint">${esc(_m || "現在人多，AI 對照稍後再試；雙卦指標已先給你。")}</p>` : refUnlockCardHTML(_c || "need_pro_decision", _m)) + `<p class="hint">這組雙卦已存進待決策清單，之後可回來選定並接驗卦。</p>`;
      renderDcList();
      btn.disabled = false; return;
    }
    const d = await r.json();
    if (!d.verdict) throw new Error(d.error || "busy");
    refInit();
    const tc = DC_TAICALC.find(t => t.kw.some(k => (q + la + lb).includes(k)));
    out.innerHTML = `<div class="dc-cols">${dcColHTML("A", A, d.a)}${dcColHTML("B", B, d.b)}</div>
      <div class="dc-verdict"><b>對照結論</b><br><span id="dcVerdictTxt"></span></div>
      <p style="font-size:.93rem;line-height:1.9;"><b>決定前先確認：</b>${esc(d.check || "")}</p>
      ${tc ? `<a class="dc-xlink" href="${tc.url}" target="_blank" rel="noopener">數字面先算清楚：TaiCalc ${tc.name} →</a>` : ""}
      <p class="hint">這個分數只是節奏參考：看陽爻多不多、你和這件事合不合拍，不是勝率。決定，永遠在你手上。</p>`;
    if (window.ywType) ywType($("dcVerdictTxt"), d.verdict); if (window.ywSound) ywSound.chime();
    const entry = dcSavePending(q, la, lb, A, B, d.verdict);
    const deadline = entry.dc.deadline;
    renderDcList();
    toast(deadline ? "已加入待決策清單，期限前一天會提醒你" : "已存入待決策清單");
  } catch (e) {
    out.innerHTML = `<div class="dc-cols">${dcColHTML("A", A, null)}${dcColHTML("B", B, null)}</div><p class="hint">對照解讀暫時忙線，卦象與指標已先給你，稍後再按一次。</p>`;
  }
  btn.disabled = false;
}
function renderDcList(focusId) {
  const box = $("dcList"); if (!box) return;
  const list = getHist().filter(x => x.type === "decision");
  if (!list.length) { box.innerHTML = ""; return; }
  const now = Date.now();
  box.innerHTML = `<h3 style="margin:16px 0 4px;font-size:1rem;letter-spacing:.1em;">待決策清單</h3>` + list.map(x => {
    const dl = x.dc.deadline ? new Date(x.dc.deadline * 1000) : null;
    const dlTxt = dl ? `期限 ${dl.toLocaleDateString(LANG === "en" ? "en-US" : "zh-TW")}${x.dc.choice ? "" : (x.dc.deadline * 1000 - now < 86400000 ? "（快到了）" : "")}` : "未設期限";
    const btns = x.dc.choice
      ? `<span class="rv-badge hit">已決定：${x.dc.choice === "none" ? "都不選" : "選項 " + x.dc.choice}</span>`
      : `<div class="dc-btns"><button data-choice="A" data-id="${x.id}">選 A</button><button data-choice="B" data-id="${x.id}">選 B</button><button data-choice="none" data-id="${x.id}">都不選</button></div>`;
    return `<div class="dc-item" id="dc-${x.id}"${focusId === x.id ? ' style="background:#f3ecd9;"' : ""}>
      <div><b>${esc(x.q)}</b></div>
      <div class="hint">A ${esc(x.dc.a)}（${esc(x.ben)}・${x.dc.aScore}）／B ${esc(x.dc.b)}（${esc(x.zhi)}・${x.dc.bScore}）・${dlTxt}</div>
      ${btns}</div>`;
  }).join("");
  box.querySelectorAll("button[data-choice]").forEach(b => b.onclick = () => dcChoose(b.dataset.id, b.dataset.choice));
}
async function dcChoose(id, choice) {
  const h = getHist();
  const x = h.find(v => v.id === id);
  if (!x) return;
  x.dc.choice = choice;
  setHist(h);
  try {
    await fetchTimeout(API_BASE + "/api/decision/done", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId(), hist_id: id, choice }) });
  } catch (e) {}
  // 決策完成 → 接驗卦回訪（以所選選項的卦為準）
  const benName = choice === "B" ? x.zhi : x.ben;
  registerReview({ id: x.id, q: x.q, topic: "抉擇", ben: benName, zhi: benName, at: Date.now() });
  renderDcList();
  toast("已記下你的決定，7 天後回訪結果");
}
function gotoReviewCard() {
  switchTab("daily");
  renderReviewCard();
  const c = $("reviewCard");
  if (c && c.style.display !== "none") setTimeout(() => c.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
}
/* 姊妹站 Arcana 帶問題過來：?q= 預填提問框，清理 q 不動 ref/gua 等其他參數 */
(function handleSisterQ() {
  const p = new URLSearchParams(location.search);
  const sq = (p.get("q") || "").trim().slice(0, 200);
  if (!sq) return;
  const box = $("q");
  if (box && !box.value) box.value = sq;
  p.delete("q");
  const rest = p.toString();
  history.replaceState(null, "", location.pathname + (rest ? "?" + rest : ""));
})();
refCaptureParam();
refInit();
loadMe();
load();
renderReviewCard();
renderDcList();
$("dcGo").addEventListener("click", dcGo);
(function handleReviewLink() {
  const q = new URLSearchParams(location.search);
  const tabParam = q.get("tab");
  if (tabParam && TABMAP[tabParam]) {
    switchTab(tabParam);
    if (q.get("goto") === "decision") setTimeout(() => document.getElementById("decisionCard")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }
  const rid = q.get("review");
  if (rid) {
    switchTab("daily");
    renderReviewCard(rid);
    const c = $("reviewCard");
    if (c && c.style.display !== "none") setTimeout(() => c.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    history.replaceState(null, "", location.pathname);
  }
  const did = q.get("decision");
  if (did) {
    renderDcList(did);
    const c = $("decisionCard");
    if (c) setTimeout(() => c.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    history.replaceState(null, "", location.pathname);
  }
  if (q.get("guali")) {
    switchTab("daily");
    const c = $("gualiCard");
    if (c) setTimeout(() => c.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    history.replaceState(null, "", location.pathname);
  }
})();

/* ===== 音效＋打字機 ===== */
(function(){
  try{ window.__ywMuted = localStorage.getItem("yw-sound")==="off"; }catch(e){ window.__ywMuted=false; }
  let AC=null;
  function ac(){ if(window.__ywMuted) return null;
    try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==="suspended")AC.resume(); return AC; }catch(e){ return null; } }
  function noiseBuf(c,dur){ const b=c.createBuffer(1,c.sampleRate*dur,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length); return b; }
  window.ywSound={
    shake(){ const c=ac(); if(!c)return; const t=c.currentTime;
      for(let k=0;k<7;k++){ const s=c.createBufferSource(); s.buffer=noiseBuf(c,.16);
        const f=c.createBiquadFilter(); f.type="bandpass"; f.frequency.value=2400+Math.random()*1600; f.Q.value=1.1;
        const g=c.createGain(); const tt=t+k*.19+Math.random()*.05;
        g.gain.setValueAtTime(.0001,tt); g.gain.exponentialRampToValueAtTime(.10,tt+.03); g.gain.exponentialRampToValueAtTime(.0001,tt+.16);
        s.connect(f);f.connect(g);g.connect(c.destination); s.start(tt); } },
    wood(){ const c=ac(); if(!c)return; const t=c.currentTime;
      const o=c.createOscillator(),g=c.createGain(); o.type="sine";
      o.frequency.setValueAtTime(210,t); o.frequency.exponentialRampToValueAtTime(88,t+.14);
      g.gain.setValueAtTime(.28,t); g.gain.exponentialRampToValueAtTime(.0001,t+.2);
      o.connect(g);g.connect(c.destination); o.start(t);o.stop(t+.22);
      const s=c.createBufferSource(); s.buffer=noiseBuf(c,.05);
      const f=c.createBiquadFilter(); f.type="lowpass"; f.frequency.value=900;
      const g2=c.createGain(); g2.gain.setValueAtTime(.12,t); g2.gain.exponentialRampToValueAtTime(.0001,t+.05);
      s.connect(f);f.connect(g2);g2.connect(c.destination); s.start(t); },
    bowl(){ const c=ac(); if(!c)return; const t=c.currentTime;
      [196,294,392].forEach((fr,i)=>{ const o=c.createOscillator(),g=c.createGain(); o.type="sine"; o.frequency.value=fr;
        g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.11/(i+1),t+.06);
        g.gain.exponentialRampToValueAtTime(.0001,t+2.6); o.connect(g);g.connect(c.destination); o.start(t);o.stop(t+2.7); }); },
    chime(){ const c=ac(); if(!c)return; const t=c.currentTime;
      [1318,1760].forEach((fr,i)=>{ const o=c.createOscillator(),g=c.createGain(); o.type="sine"; o.frequency.value=fr;
        const tt=t+i*.12; g.gain.setValueAtTime(.0001,tt); g.gain.exponentialRampToValueAtTime(.05,tt+.02);
        g.gain.exponentialRampToValueAtTime(.0001,tt+.9); o.connect(g);g.connect(c.destination); o.start(tt);o.stop(tt+1); }); }
  };
  const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.ywType=function(el,text){
    if(!el) return; text=String(text||"");
    if(RM||text.length<2){ el.textContent=text; return; }
    el.textContent=""; el.classList.add("typing");
    let i=0, done=false;
    const finish=()=>{ if(done)return; done=true; el.textContent=text; el.classList.remove("typing"); };
    el.onclick=finish;
    const step=()=>{ if(done)return;
      i+= (text.length>600?3:2);
      el.textContent=text.slice(0,i);
      if(i>=text.length){ finish(); return; }
      const ch=text[i-1];
      setTimeout(step, "，。；：！？、".includes(ch)?150:26);
    };
    step();
  };
  window.ywTypeBlocks=function(root){
    if(!root) return;
    const ps=[...root.querySelectorAll(".ai-block > p")];
    if(RM||!ps.length) return;
    const texts=ps.map(p=>p.textContent); ps.forEach(p=>p.textContent="");
    let idx=0;
    const next=()=>{ if(idx>=ps.length)return; const p=ps[idx],t=texts[idx]; idx++;
      let i=0,done=false; p.classList.add("typing");
      const finish=()=>{ if(done)return; done=true; p.textContent=t; p.classList.remove("typing"); next(); };
      p.onclick=finish;
      const step=()=>{ if(done)return; i+=3; p.textContent=t.slice(0,i);
        if(i>=t.length){ finish(); return; }
        setTimeout(step,"，。；：！？、".includes(t[i-1])?130:22); };
      step(); };
    next();
  };
  const tg=document.getElementById("soundToggle");
  if(tg){ const paint=()=>tg.classList.toggle("on",!window.__ywMuted); paint();
    tg.addEventListener("click",()=>{ window.__ywMuted=!window.__ywMuted;
      try{localStorage.setItem("yw-sound",window.__ywMuted?"off":"on")}catch(e){}
      paint(); if(!window.__ywMuted&&window.ywSound) ywSound.chime(); }); }
})();

/* 換新網域推播提示：只在 yiwen64.com 顯示（舊網址的推播訂閱帶不過來，要重新開啟一次） */
(function () {
  if (!/(^|\.)yiwen64\.com$/.test(location.hostname)) return;
  document.querySelectorAll(".yw-newdomain-note").forEach(el => { el.style.display = ""; });
})();

/* ---------- 問法引導／靜卦／卦歷時間軸（2026-12-18） ---------- */
(function () {
  const EN = () => (typeof LANG !== "undefined" && LANG === "en");
  const ga = (n, p) => { try { if (window.gtag) gtag("event", n, p || {}); } catch (e) {} };

  /* ===== 1. 問法引導：選領域→選卡點→組成一句可編輯的問句 ===== */
  const DOMAINS = ["感情", "工作", "抉擇", "財運", "其他"];
  const STUCKS = ["想做又怕", "想停又捨不得", "兩個都想要", "不知道下一步"];
  const ASK_TPL = {
    "感情": { "想做又怕": "我和＿＿的關係，我想往前一步，又怕＿＿。現在適合主動嗎？還是先等一等？",
      "想停又捨不得": "我和＿＿的關係讓我很累，想放手又捨不得。我該怎麼看這段關係接下來的走向？",
      "兩個都想要": "我在＿＿和＿＿之間拉扯，兩個都放不下。哪一邊比較適合現在的我？",
      "不知道下一步": "我和＿＿目前的狀態是＿＿，我不知道下一步該怎麼做。請給我一個方向。" },
    "工作": { "想做又怕": "我想＿＿（換工作／接新案子／開口談），又怕＿＿。現在是適合行動的時候嗎？",
      "想停又捨不得": "現在的工作讓我很消耗，想離開又捨不得＿＿。我該留下調整，還是準備離開？",
      "兩個都想要": "我在＿＿和＿＿兩個工作選項之間猶豫。哪一個比較適合我接下來一年的狀態？",
      "不知道下一步": "我的工作目前卡在＿＿，不知道下一步該往哪裡使力。請給我一個方向。" },
    "抉擇": { "想做又怕": "我想做＿＿，又怕後果是＿＿。這件事現在適合出手嗎？",
      "想停又捨不得": "＿＿這件事我想停下來，又捨不得已經投入的＿＿。該停還是該繼續？",
      "兩個都想要": "我在「＿＿」和「＿＿」之間選不出來。兩邊各自的節奏和代價是什麼？",
      "不知道下一步": "面對＿＿，我不知道下一步該怎麼做。請給我一個方向。" },
    "財運": { "想做又怕": "我想把錢投入＿＿，又怕＿＿。現在適合進場，還是先觀望？",
      "想停又捨不得": "＿＿這筆投入目前＿＿，想停損又捨不得。該停還是該等？",
      "兩個都想要": "我的錢想放在＿＿，也想留給＿＿。哪一邊先，比較適合現在的我？",
      "不知道下一步": "我目前的財務狀況是＿＿，不知道下一步該怎麼安排。請給我一個方向。" },
    "其他": { "想做又怕": "我想做＿＿，又怕＿＿。現在適合行動嗎？",
      "想停又捨不得": "＿＿我想停下來，又捨不得＿＿。該停還是該繼續？",
      "兩個都想要": "我在＿＿和＿＿之間拉扯。哪一邊比較適合現在的我？",
      "不知道下一步": "我目前卡在＿＿，不知道下一步該怎麼做。請給我一個方向。" }
  };

  const ASK_TPL_EN = {
    "感情": { "想做又怕": "I want to take a step forward with __, but I'm afraid of __. Is now the time to act, or should I wait?",
      "想停又捨不得": "My relationship with __ is wearing me out. I want to let go but can't. How should I see where this is heading?",
      "兩個都想要": "I'm torn between __ and __ and can't let either go. Which one fits who I am right now?",
      "不知道下一步": "Things with __ are currently __, and I don't know what to do next. Please point me in a direction." },
    "工作": { "想做又怕": "I want to __ (change jobs / take a new project / speak up), but I'm afraid of __. Is now the right time to act?",
      "想停又捨不得": "My current work is draining me. I want to leave but can't let go of __. Should I stay and adjust, or prepare to leave?",
      "兩個都想要": "I'm torn between two work options, __ and __. Which one fits my next year better?",
      "不知道下一步": "My work is stuck on __ and I don't know where to push next. Please point me in a direction." },
    "抉擇": { "想做又怕": "I want to do __, but I'm afraid the result will be __. Is now the time to move?",
      "想停又捨不得": "I want to stop __, but I can't let go of what I've already put into __. Stop, or keep going?",
      "兩個都想要": "I can't choose between __ and __. What are the rhythm and the cost of each side?",
      "不知道下一步": "Facing __, I don't know what to do next. Please point me in a direction." },
    "財運": { "想做又怕": "I want to put money into __, but I'm afraid of __. Enter now, or watch and wait?",
      "想停又捨不得": "My investment in __ is currently __. I want to cut losses but can't let go. Stop, or wait?",
      "兩個都想要": "I want my money in __, and also saved for __. Which comes first for me right now?",
      "不知道下一步": "My finances are currently __ and I don't know how to arrange the next step. Please point me in a direction." },
    "其他": { "想做又怕": "I want to do __, but I'm afraid of __. Is now the time to act?",
      "想停又捨不得": "I want to stop __, but I can't let go of __. Stop, or keep going?",
      "兩個都想要": "I'm torn between __ and __. Which one fits who I am right now?",
      "不知道下一步": "I'm stuck on __ and don't know what to do next. Please point me in a direction." }
  };
  const guideBox = $("askGuide");
  if (guideBox) {
    let domain = "", stuck = "";
    guideBox.innerHTML =
      '<button type="button" class="guide-open" id="guideOpen">不知道怎麼問？一步一步來 →</button>' +
      '<div class="guide-panel" id="guidePanel" hidden>' +
      '<div class="guide-step">先選一個領域</div><div class="guide-row" id="guideDomains">' +
      DOMAINS.map(d => '<button type="button" data-d="' + d + '">' + d + "</button>").join("") + "</div>" +
      '<div class="guide-step">你現在最卡的是哪一種感覺？</div><div class="guide-row" id="guideStucks">' +
      STUCKS.map(s => '<button type="button" data-s="' + s + '">' + s + "</button>").join("") + "</div>" +
      '<div class="guide-out" id="guideOut" hidden><div class="guide-step">幫你整理成一句話，改成你的狀況就能起卦：</div>' +
      '<textarea id="guideText" rows="3" aria-label="整理好的問句，可修改"></textarea>' +
      '<div class="guide-actions"><button type="button" class="btn" id="guideUse">用這句問</button>' +
      '<button type="button" class="guide-skip" id="guideSkip">不用了，我自己打</button></div></div>' +
      '<button type="button" class="guide-skip" id="guideClose">先跳過，直接打字也可以</button></div>';
    const panel = $("guidePanel");
    $("guideOpen").onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) ga("ask_guide_open"); };
    $("guideClose").onclick = () => { panel.hidden = true; $("q").focus(); };
    const compose = () => {
      if (!domain || !stuck) return;
      $("guideOut").hidden = false;
      $("guideText").value = (EN() ? ASK_TPL_EN : ASK_TPL)[domain][stuck];
    };
    $("guideDomains").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      domain = b.dataset.d;
      guideBox.querySelectorAll("#guideDomains button").forEach(x => x.classList.toggle("on", x === b));
      compose();
    });
    $("guideStucks").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      stuck = b.dataset.s;
      guideBox.querySelectorAll("#guideStucks button").forEach(x => x.classList.toggle("on", x === b));
      compose();
    });
    $("guideSkip").onclick = () => { panel.hidden = true; $("q").focus(); };
    $("guideUse").onclick = () => {
      const v = $("guideText").value.trim(); if (!v) return;
      $("q").value = v;
      try { curTopic = domain === "其他" ? "" : domain; } catch (e) {}
      panel.hidden = true;
      ga("ask_guide_use", { domain: domain, stuck: stuck });
      $("q").focus();
      $("modes").scrollIntoView({ behavior: "smooth", block: "center" });
    };
  }

  /* ===== 2. 靜卦：起卦後、解讀前，先靜 30 秒 ===== */
  const jingBtn = $("jingBtn");
  let jingTimer = null;
  function closeJing() {
    const ov = $("jingOverlay");
    if (jingTimer) { clearInterval(jingTimer); jingTimer = null; }
    if (ov) {
      const gy = ov.querySelector(".jing-guayin");
      if (gy && gy._guayin) { try { gy._guayin.stop(); } catch (e) {} }
      ov.remove();
    }
    document.body.style.overflow = "";
  }
  function openJing() {
    if (!cur || !cur.ben) { toast("先起一卦，再來靜卦"); return; }
    closeJing();
    const mv = cur.yaos.map((y, i) => y.moving ? i : -1).filter(i => i >= 0);
    const sentence = mv.length
      ? (EN() ? "Line " + (mv[0] + 1) + " " : cur.yaos[mv[0]].label) + "「" + cur.ben.yao[mv[0]].text + "」"
      : "「" + cur.ben.guaci + "」";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ov = document.createElement("div");
    ov.id = "jingOverlay"; ov.className = "jing-overlay";
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "靜卦");
    const lines = cur.yaos.map((y, i) =>
      '<div class="jing-line' + (y.moving ? " moving" : "") + '" style="animation-delay:' +
      (reduced ? 0 : (i * 2.2)) + 's">' +
      (y.yang ? "<i></i>" : '<i class="l"></i><i class="r"></i>') + "</div>").reverse().join("");
    ov.innerHTML =
      '<div class="jing-paper"></div><div class="jing-inner">' +
      '<div class="jing-title">靜卦</div>' +
      '<div class="jing-sub">先不讀。看著這一卦，聽它唱完。</div>' +
      '<div class="jing-lines">' + lines + "</div>" +
      '<div class="jing-name">' + esc(typeof guaLabel === "function" ? guaLabel(cur.ben.n, cur.ben.name) : "第" + cur.ben.n + "卦・" + cur.ben.name) + "</div>" +
      '<div class="jing-guayin"></div>' +
      '<div class="jing-progress"><i id="jingBar"></i></div>' +
      '<div class="jing-end" id="jingEnd" hidden><div class="jing-sentence">' + esc(sentence) + "</div>" +
      '<div class="jing-actions"><button type="button" class="btn ghost" id="jingCopy">複製這句話</button>' +
      '<button type="button" class="btn" id="jingRead">開始解讀</button></div></div>' +
      '<button type="button" class="jing-leave" id="jingLeave">先離開，不用等完</button>' +
      "</div>";
    document.body.appendChild(ov);
    document.body.style.overflow = "hidden";
    ga("jinggua_open", { gua_n: cur.ben.n });
    if (window.GuaYin) {
      const gy = ov.querySelector(".jing-guayin");
      GuaYin.mount(gy, { bits: cur.yaos.map(y => y.yang ? 1 : 0),
        moving: cur.yaos.map(y => !!y.moving), name: cur.ben.name, n: cur.ben.n, variant: "jinggua" });
      const play = gy.querySelector("button");
      if (play) setTimeout(() => play.click(), 350);
    }
    const total = 30, t0 = Date.now();
    const bar = ov.querySelector("#jingBar");
    const finish = () => {
      if (jingTimer) { clearInterval(jingTimer); jingTimer = null; }
      if (bar) bar.style.width = "100%";
      const end = ov.querySelector("#jingEnd"); if (end) end.hidden = false;
      const leave = ov.querySelector("#jingLeave"); if (leave) leave.hidden = true;
      ga("jinggua_complete", { gua_n: cur.ben.n });
    };
    if (reduced) { finish(); }
    else {
      jingTimer = setInterval(() => {
        const el = (Date.now() - t0) / 1000;
        if (bar) bar.style.width = Math.min(100, el / total * 100) + "%";
        if (el >= total) finish();
      }, 250);
    }
    ov.querySelector("#jingLeave").onclick = () => { ga("jinggua_leave"); closeJing(); };
    ov.querySelector("#jingRead").onclick = () => {
      closeJing();
      const a = $("aiCard"); if (a) a.scrollIntoView({ behavior: "smooth" });
    };
    ov.querySelector("#jingCopy").onclick = async () => {
      try { await navigator.clipboard.writeText((typeof guaLabel === "function" ? guaLabel(cur.ben.n, cur.ben.name) : "第" + cur.ben.n + "卦・" + cur.ben.name) + " " + sentence + " — 易問 YIWEN64"); toast("複製好了，貼到備忘錄吧"); }
      catch (e) { toast("複製不了，長按這句話手動複製"); }
    };
  }
  if (jingBtn) jingBtn.onclick = openJing;
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $("jingOverlay")) closeJing(); });

  /* ===== 3. 卦歷時間軸：每日一卦＋問事紀錄，一條墨線慢慢長 ===== */
  function dailyGuaOf(d) {
    if (!GUA.length) return null;
    const _t = twParts(d);
    const seed = _t.y * 10000 + _t.m * 100 + _t.d;
    const rnd = mulberry32(seed);
    const g = GUA[Math.floor(rnd() * 64)];
    const yi = Math.floor(rnd() * 6);
    return { g: g, yi: yi };
  }
  function timelineItems() {
    const items = [];
    const _tw = twParts(new Date());
    const today = new Date(Date.UTC(_tw.y, _tw.m - 1, _tw.d));
    for (let i = 0; i < 14; i++) {
      const d = new Date(today.getTime() - i * 86400000);
      const dg = dailyGuaOf(d); if (!dg) continue;
      items.push({ at: d.getTime() + 7 * 3600000, kind: "daily", ben: dg.g.name, benN: dg.g.n,
        moving: false, label: "每日一卦", q: dg.g.yao[dg.yi].label + "「" + dg.g.yao[dg.yi].text + "」" });
    }
    getHist().forEach(x => items.push({ at: x.at, kind: "ask", ben: x.ben, benN: x.benN,
      zhi: x.zhi, moving: x.zhi && x.zhi !== x.ben, label: x.topic || "問事", q: x.q || "" }));
    return items.sort((a, b) => b.at - a.at);
  }
  const fmtDay = ts => {
    const p = twParts(new Date(ts)), n = twParts(new Date());
    const key = x => x.y * 10000 + x.m * 100 + x.d;
    const yest = twParts(new Date(Date.now() - 86400000));
    const same = key(p) === key(n), isYest = key(p) === key(yest);
    if (EN()) return (same ? "Today" : isYest ? "Yesterday" : p.m + "/" + p.d) +
      " · " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][p.wd];
    return (same ? "今天" : isYest ? "昨天" : p.m + "/" + p.d) +
      "・" + ["日", "一", "二", "三", "四", "五", "六"][p.wd];
  };
  const TOPIC_EN = { "感情": "Love", "工作": "Work", "抉擇": "Decision", "財運": "Money", "其他": "Other", "問事": "Asked" };
  const tlLabel = i => EN() ? (i.kind === "daily" ? "Daily hexagram" : (TOPIC_EN[i.label] || i.label)) : i.label;
  const tlGua = i => (EN() && i.benN && typeof guaLabel === "function")
    ? guaLabel(i.benN, i.ben) : ((i.benN ? "第" + i.benN + "卦・" : "") + i.ben.replace("无","無").replace("恒","恆"));
  window.renderTimeline = function () {
    const box = $("gualiTimeline"); if (!box) return;
    const items = timelineItems();
    const askCount = items.filter(i => i.kind === "ask").length;
    box.innerHTML =
      '<div class="tl-head"><span>你的卦歷</span><span class="tl-count">' +
      (EN() ? "Daily hexagrams, last 14 days" + (askCount ? " · " + askCount + " asked" : "")
            : "近 14 天每日一卦" + (askCount ? "・問過 " + askCount + " 卦" : "")) + "</span></div>" +
      '<div class="tl-list">' + items.map(i =>
        '<div class="tl-item' + (i.moving ? " moving" : "") + '">' +
        '<span class="tl-dot"></span><div class="tl-body">' +
        '<div class="tl-meta">' + fmtDay(i.at) + (EN() ? " · " : "・") + esc(tlLabel(i)) + "</div>" +
        '<div class="tl-gua">' + esc(tlGua(i)) +
        (i.zhi && i.zhi !== i.ben ? " → " + esc(i.zhi) : "") + "</div>" +
        (i.q ? '<div class="tl-q">' + esc(i.q.slice(0, 46)) + "</div>" : "") +
        "</div></div>").join("") + "</div>" +
      '<button type="button" class="btn ghost tl-export" id="tlExport">存成一張長圖</button>' +
      '<div class="hint">深墨的點，是那一卦有變爻——事情正在動。卦歷只存在這台裝置。</div>';
    const ex = $("tlExport");
    if (ex) ex.onclick = () => exportTimeline(items);
  };
  function exportTimeline(items) {
    const W = 750, rowH = 92, H = 190 + items.length * rowH + 70;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const light = document.documentElement.getAttribute("data-theme") === "light";
    x.fillStyle = light ? "#F4EFE6" : "#0D1915"; x.fillRect(0, 0, W, H);
    x.fillStyle = light ? "#232625" : "#F2ECE0";
    x.font = "600 40px 'Noto Serif TC',serif"; x.fillText(EN() ? "Hexagram Calendar" : "卦歷", 56, 84);
    x.font = "24px 'Noto Sans TC',sans-serif";
    x.fillStyle = light ? "#6E726E" : "#B9B2A0";
    x.fillText(EN() ? "The hexagrams I have seen lately" : "這段時間，我看過的卦", 56, 126);
    x.strokeStyle = light ? "#D8CFBB" : "rgba(216,209,190,.35)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(76, 160); x.lineTo(76, H - 60); x.stroke();
    items.forEach((i, idx) => {
      const y = 190 + idx * rowH;
      x.beginPath(); x.arc(76, y + 8, i.moving ? 9 : 6, 0, 7);
      x.fillStyle = i.moving ? "#B63E2E" : (light ? "#B4A488" : "#8A8474"); x.fill();
      x.fillStyle = light ? "#6E726E" : "#B9B2A0"; x.font = "22px 'Noto Sans TC',sans-serif";
      x.fillText(fmtDay(i.at) + (EN() ? " · " : "・") + tlLabel(i), 112, y);
      x.fillStyle = light ? "#232625" : "#F2ECE0"; x.font = "600 30px 'Noto Serif TC',serif";
      x.fillText(tlGua(i) + (i.zhi && i.zhi !== i.ben ? " → " + i.zhi : ""), 112, y + 40);
      if (i.q) { x.fillStyle = light ? "#6E726E" : "#B9B2A0"; x.font = "22px 'Noto Sans TC',sans-serif";
        x.fillText(i.q.slice(0, 30), 112, y + 70); }
    });
    x.fillStyle = light ? "#6E726E" : "#B9B2A0"; x.font = "22px 'Noto Sans TC',sans-serif";
    x.fillText("易問 YIWEN64・yiwen64.com", 56, H - 28);
    c.toBlob(async blob => {
      if (!blob) return;
      const file = new File([blob], "yiwen-guali.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: EN() ? "My hexagram calendar" : "我的卦歷" }); ga("guali_export", { via: "share" }); return; } catch (e) {}
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "yiwen-guali.png"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      ga("guali_export", { via: "download" });
    }, "image/png");
  }
  /* 記錄頁切入時刷新卦歷（renderHist 之後） */
  const _renderHist = renderHist;
  renderHist = function () { _renderHist(); window.renderTimeline(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => window.renderTimeline());
  else window.renderTimeline();
})();
