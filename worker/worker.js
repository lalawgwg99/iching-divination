// 易問 v2 Worker — AI 解卦＋LINE 登入＋綠界金流＋額度系統
const MODEL = "@cf/google/gemma-4-26b-a4b-it"; // 2026-12-09 升級（A/B 實測：引文 38/38、字數達標、成本 1/6）
const FALLBACK_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"; // 主模型失敗/JSON 解析失敗時自動重跑
const TESTING_UNLIMITED = true; // 2026-11-26 先開放：不限次數、不用密碼（翻回 false 即恢復兌換碼制）
const DAILY_GUA = [{"n":1,"name":"乾","guaci":"乾：元亨。利貞。","qs":"天行健，君子以自強不息——該出手時就出手。"},{"n":2,"name":"坤","guaci":"坤：元亨。利牝馬之貞。君子有攸往，先迷後得主。利西南得朋，東北喪朋。安貞，吉。","qs":"厚德載物，先守後攻，柔軟是最強的韌性。"},{"n":3,"name":"屯","guaci":"屯：元亨，利貞。勿用有攸往，利建侯。","qs":"種子破土前都在黑暗裡，別急。"},{"n":4,"name":"蒙","guaci":"蒙：亨。匪我求童蒙，童蒙求我。初筮告，再三瀆，瀆則不告。利貞。","qs":"不懂就問，是最快的路。"},{"n":5,"name":"需","guaci":"需：有孚，光亨。貞吉，利涉大川。","qs":"該等的時候等，本身就是實力。"},{"n":6,"name":"訟","guaci":"訟：有孚，窒，惕，中吉，終凶。利見大人，不利涉大川。","qs":"贏了道理輸了關係，不划算。"},{"n":7,"name":"師","guaci":"師：貞丈人吉，无咎。","qs":"帶人先帶心，號令要清楚。"},{"n":8,"name":"比","guaci":"比：吉。原筮元永貞，无咎。不寧方來，後夫凶。","qs":"選對夥伴，事半功倍。"},{"n":9,"name":"小畜","guaci":"小畜：亨。密雲不雨，自我西郊。","qs":"小步前進，別想一次到位。"},{"n":10,"name":"履","guaci":"履虎尾，不咥人，亨。","qs":"禮數做足，貴人自來。"},{"n":11,"name":"泰","guaci":"泰：小往大來，吉亨。","qs":"好運來時，要敢接。"},{"n":12,"name":"否","guaci":"否之匪人，不利君子貞，大往小來。","qs":"低潮時不亂動，就是贏。"},{"n":13,"name":"同人","guaci":"同人于野，亨。利涉大川，利君子貞。","qs":"同頻的人會互相照亮。"},{"n":14,"name":"大有","guaci":"大有：元亨。","qs":"得到越多，越要低調。"},{"n":15,"name":"謙","guaci":"謙：亨，君子有終。","qs":"真本事不需要張揚。"},{"n":16,"name":"豫","guaci":"豫：利建侯行師。","qs":"開心的時候，想想風險。"},{"n":17,"name":"隨","guaci":"隨：元亨。利貞。无咎。","qs":"順勢而為，比逆流划船輕鬆。"},{"n":18,"name":"蠱","guaci":"蠱：元亨。利涉大川。先甲三日，後甲三日。","qs":"該修的現在修，別拖。"},{"n":19,"name":"臨","guaci":"臨：元亨。利貞。至于八月有凶。","qs":"位置越高，姿態越低。"},{"n":20,"name":"觀","guaci":"觀：盥而不薦，有孚顒若。","qs":"先看清楚，再出手。"},{"n":21,"name":"噬嗑","guaci":"噬嗑：亨。利用獄。","qs":"該斷就斷，拖只會更痛。"},{"n":22,"name":"賁","guaci":"賁：亨。小利有攸往。","qs":"門面顧好，是對人的尊重。"},{"n":23,"name":"剝","guaci":"剝：不利。有攸往。","qs":"逆風時，先保本。"},{"n":24,"name":"復","guaci":"復：亨。出入无疾，朋來无咎。反復其道，七日來復，利有攸往。","qs":"跌倒了，爬起來就是新的開始。"},{"n":25,"name":"无妄","guaci":"无妄：元亨。利貞。其匪正有眚，不利有攸往。","qs":"別算計太多，真誠最省力。"},{"n":26,"name":"大畜","guaci":"大畜：利貞，不家食吉，利涉大川。","qs":"存夠了本事，就等風來。"},{"n":27,"name":"頤","guaci":"頤：貞吉。觀頤，自求口實。","qs":"照顧好身體，才有本錢談未來。"},{"n":28,"name":"大過","guaci":"大過：棟橈，利有攸往，亨。","qs":"非常時期，別用平常心態。"},{"n":29,"name":"坎","guaci":"習坎：有孚，維心亨。行有尚。","qs":"關關難過，關關過。"},{"n":30,"name":"離","guaci":"離：利貞。亨。畜牝牛，吉。","qs":"發光之前，先找對可以依靠的。"},{"n":31,"name":"咸","guaci":"咸：亨。利貞。取女吉。","qs":"真誠相待，感應自然來。"},{"n":32,"name":"恒","guaci":"恆：亨，无咎。利貞，利有攸往。","qs":"每天做一點，勝過一次爆發。"},{"n":33,"name":"遯","guaci":"遯：亨。小利貞。","qs":"退一步不是輸，是為了走更遠。"},{"n":34,"name":"大壯","guaci":"大壯：利貞。","qs":"強的時候，更要守規矩。"},{"n":35,"name":"晉","guaci":"晉：康侯用錫馬蕃庶，晝日三接。","qs":"順風時，把帆張滿。"},{"n":36,"name":"明夷","guaci":"明夷：利艱貞。","qs":"環境不對時，先保護自己。"},{"n":37,"name":"家人","guaci":"家人：利女貞。","qs":"把家顧好，是最大的底氣。"},{"n":38,"name":"睽","guaci":"睽：小事吉。","qs":"不合沒關係，各走各的也行。"},{"n":39,"name":"蹇","guaci":"蹇：利西南，不利東北；利見大人，貞吉。","qs":"卡住的時候，停下來想比硬闖好。"},{"n":40,"name":"解","guaci":"解：利西南，无所往，其來復吉。有攸往，夙吉。","qs":"難關過了，就別再回頭看。"},{"n":41,"name":"損","guaci":"損：有孚，元吉。无咎，可貞，利有攸往。曷之用？二簋可用享。","qs":"有捨才有得。"},{"n":42,"name":"益","guaci":"益：利有攸往。利涉大川。","qs":"幫人，就是幫未來的自己。"},{"n":43,"name":"夬","guaci":"夬：揚于王庭，孚號，有厲，告自邑，不利即戎，利有攸往。","qs":"該切割的，漂亮地切割。"},{"n":44,"name":"姤","guaci":"姤：女壯，勿用取女。","qs":"好的開始要珍惜，壞的苗頭要早斷。"},{"n":45,"name":"萃","guaci":"萃：王假有廟，利見大人，亨。利貞。用大牲吉，利有攸往。","qs":"把對的人聚在一起，事就成了一半。"},{"n":46,"name":"升","guaci":"升：元亨，用見大人，勿恤，南征吉。","qs":"爬樓梯比坐電梯踏實。"},{"n":47,"name":"困","guaci":"困：亨，貞大人吉，无咎，有言不信。","qs":"被困住時，守住心就不算輸。"},{"n":48,"name":"井","guaci":"井：改邑不改井，无喪无得，往來井井。汔至亦未繘井。羸其瓶，凶。","qs":"做那口人人需要的井。"},{"n":49,"name":"革","guaci":"革：已日乃孚，元亨。利貞。悔亡。","qs":"該換跑道時，別留戀舊地圖。"},{"n":50,"name":"鼎","guaci":"鼎：元吉，亨。","qs":"能扛鼎的人，先穩住自己。"},{"n":51,"name":"震","guaci":"震：亨。震來虩虩，笑言啞啞。震驚百里，不喪匕鬯。","qs":"被嚇醒之後，記得往前走。"},{"n":52,"name":"艮","guaci":"艮：艮其背，不獲其身，行其庭，不見其人，无咎。","qs":"懂得停下來，也是一種能力。"},{"n":53,"name":"漸","guaci":"漸：女歸吉，利貞。","qs":"慢就是快，穩就是贏。"},{"n":54,"name":"歸妹","guaci":"歸妹：征凶，无攸利。","qs":"位置不對時，先把本分做好。"},{"n":55,"name":"豐","guaci":"豐：亨。王假之，勿憂，宜日中。","qs":"最滿的時候，記得留白。"},{"n":56,"name":"旅","guaci":"旅：小亨，旅貞吉。","qs":"出門在外，低調平安是福。"},{"n":57,"name":"巽","guaci":"巽：小亨。利有攸往。利見大人。","qs":"柔軟的身段，走得進人心。"},{"n":58,"name":"兌","guaci":"兌：亨。利貞。","qs":"讓人開心的人，運氣不會差。"},{"n":59,"name":"渙","guaci":"渙：亨，王假有廟，利涉大川，利貞。","qs":"散了，就一個一個找回來。"},{"n":60,"name":"節","guaci":"節：亨。苦節不可貞。","qs":"有節制的人，走得遠。"},{"n":61,"name":"中孚","guaci":"中孚：豚魚吉，利涉大川，利貞。","qs":"誠信是最硬的通貨。"},{"n":62,"name":"小過","guaci":"小過：亨。利貞。可小事，不可大事。飛鳥遺之音，不宜上宜下，大吉。","qs":"小事做到位，大事自然來。"},{"n":63,"name":"既濟","guaci":"既濟：亨小。利貞。初吉終亂。","qs":"成功之後，更要小心。"},{"n":64,"name":"未濟","guaci":"未濟：亨。小狐汔濟，濡其尾，无攸利。","qs":"故事還沒完，好戲在後頭。"}];
const FRONTEND = "https://yiwen64.com";
const API_HOST = "https://yiwen-api.taicalc.com";

const SYS = `你是「易問」的解卦師，精通《周易》經文與象數義理。你用台灣繁體中文、白話但典雅的語氣解卦。
規則：
1. 只輸出 JSON，不要輸出其他文字。格式：{"xiankuang":"...","bianhua":"...","jianyi":"...","tixing":"..."}，有問事領域時再加 "sanzhi":{"ju":"...","shi":"...","xin":"..."}（只放適用的欄位）
2. xiankuang：依本卦卦辭與卦象，描述問事者當下的處境（2-4句）。
3. bianhua：依變爻爻辭與之卦，指出正在變化或需要注意的關鍵（2-4句）。
4. jianyi：給出具體、可執行的行動建議（2-4句）。
5. tixing：一句警醒或安頓人心的話（1-2句）。
6. 不可鐵口直斷吉凶禍福，不可給醫療、法律、投資買賣點等專業建議；語氣是參謀，不是神明。
7. 若問題空泛，仍就卦象給通用的人生建議。
8. 全文一律使用繁體中文（台灣用法），嚴禁出現任何簡體字。
9. 若使用者訊息中有「問事領域」（求職／感情／創業／考試／人際／抉擇／商戰），在 JSON 中增加 "sanzhi" 物件，每欄 1-2 句，不適用的欄位直接省略，不要硬湊：
   - "ju"（觀局・易經）：必有，一句話點出卦象的大勢。
   - "shi"（取勢・兵法）：領域為商戰／求職／創業／抉擇時才有，取貼合卦象的一兩句兵法（如知己知彼、不戰而屈人之兵、兵貴神速、上下同欲者勝、避實擊虛等），轉化為現代商場或職場競爭的具體打法，務實、不掉書袋。
   - "xin"（懂心・人心）：領域為人際／感情／抉擇／考試時才有，人性心理視角（如界限感、期望管理、換位思考、損失厭惡、沉沒成本），用白話講，不貼學術標籤。不可做心理診斷或諮商，不可貼病名。
10. 【經文鐵律】解卦只能引用本次 user 訊息中以「」標示的經文原文（卦辭／爻辭／白話）。絕對不准杜撰不存在的爻辭；絕對不准把 A 卦的爻辭安到 B 卦；絕對不准編造經文出處，也絕對不准自行「補上」本次沒提供的爻辭。引用爻辭時必須與提供的原文一字不差，不可改字、不可縮寫、不可意譯後假裝是原文。
11. 【無變爻】當 user 訊息寫「無變爻」時，bianhua 欄位改為描述本卦的靜態格局與當下處境的延續（例如此卦象提示的長期態勢、適合守成的節奏、當下該穩住的重點），不可虛構「正在變化」「即將轉為之卦」之類的情節。
12. 【卦史對照】若 user 訊息附「【卦史對照】」，那是問事者過去的占問與回訪結果。請在 xiankuang 或 jianyi 中自然引用一次對照（如「上次你問類似的事時…」），只用對照中提供的事實，不可擴寫未提供的細節、不可編造日期或結果；對照與本次卦象無關時可輕輕帶過，不硬湊。`;


// 英文模式：覆寫語言要求（2026-12-12 中英切換）
const EN_OVERRIDE = "\n\nLANGUAGE OVERRIDE (highest priority): Ignore every instruction above that requires Traditional Chinese. Write every output value entirely in clear, natural English for a reader who knows nothing about the I Ching. Keep any quoted classical Chinese exactly as provided in the user message, then explain it in plain English. When a Chinese concept first appears (hexagram, changing line, trigram), add a one-phrase explanation. JSON keys and structure stay exactly the same. Never predict fortune as certainty; no medical, legal, or investment advice.";
function langSys(base, lang) { return lang === "en" ? base + EN_OVERRIDE : base; }

// 簡體字偵測（僅簡體寫法才有的字）
const SIMP_RE = /[龙门见观变发过还请让说认为时来对现点开关无远运进实适这个么与后样]/;

// 卦名-卦序校驗：DAILY_GUA 即 64 卦全表（n↔name），驗證前端傳來的 {n, name} 是否對得上
const GUA_NAME = {};
for (const g of DAILY_GUA) GUA_NAME[g.n] = g.name;
function guaInvalid(g) {
  return !g || typeof g.n !== "number" || g.n < 1 || g.n > 64 || GUA_NAME[g.n] !== g.name;
}

function cors(req) {
  const o = req.headers.get("Origin") || "";
  const h = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Key, X-Dev-Key",
    "Content-Type": "application/json; charset=utf-8",
  };
  if (o === FRONTEND) {
    h["Access-Control-Allow-Origin"] = o;
    h["Access-Control-Allow-Credentials"] = "true";
  } else {
    h["Access-Control-Allow-Origin"] = "*";
  }
  return h;
}
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: cors(req) });

async function runAI(env, model, messages, maxTokens) {
  const input = { messages, max_tokens: maxTokens || 1200 };
  // Gemma 4 預設輸出思考過程會吃光 tokens 截斷 JSON，必須關閉思考（A/B 實測）
  if (model === MODEL) input.chat_template_kwargs = { enable_thinking: false };
  const ai = await env.AI.run(model, input);
  let txt = "";
  if (typeof ai.response === "string") txt = ai.response;
  else if (ai.choices && ai.choices[0]) {
    const c0 = ai.choices[0];
    txt = (c0.message && c0.message.content) || c0.text || "";
  }
  // 剝除可能的思考區塊殘留，避免污染 JSON 解析
  return String(txt).replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}
function aiJsonOk(t) {
  const m = String(t || "").match(/\{[\s\S]*\}/);
  if (!m) return false;
  try { JSON.parse(m[0]); return true; } catch { return false; }
}
async function callAI(env, messages, model, maxTokens, expectJson = true) {
  const useModel = model || MODEL;
  try {
    const txt = await runAI(env, useModel, messages, maxTokens);
    // 主模型回傳不可解析（思考截斷/格式錯誤）時，自動以 fallback 模型重跑一次
    // 純文字端點（追問）不要求 JSON，僅空回應才 fallback
    if (useModel === MODEL && (expectJson ? !aiJsonOk(txt) : !txt)) {
      console.log("[ai] primary JSON parse failed, fallback to " + FALLBACK_MODEL);
      return await runAI(env, FALLBACK_MODEL, messages, maxTokens);
    }
    return txt;
  } catch (e) {
    if (useModel === MODEL) {
      console.log("[ai] primary call failed (" + String(e && e.message || e).slice(0, 120) + "), fallback to " + FALLBACK_MODEL);
      return await runAI(env, FALLBACK_MODEL, messages, maxTokens);
    }
    throw e;
  }
}

/* ---------- session (JWT HS256) ---------- */
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function signSession(env, uid) {
  const header = b64url(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + 2592000 })));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(header + "." + payload)));
  return header + "." + payload + "." + sig;
}
async function verifySession(env, token) {
  try {
    const [h, p, s] = token.split(".");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("HMAC", key,
      Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)),
      new TextEncoder().encode(h + "." + p));
    if (!ok) return null;
    const payload = JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.exp < Date.now() / 1000) return null;
    return payload.uid;
  } catch { return null; }
}
function getCookie(req, name) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}
const sessCookie = tok =>
  `yiwen_sess=${encodeURIComponent(tok)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000`;

/* ---------- D1 helpers ---------- */
async function getEntitlement(env, uid) {
  let e = await env.DB.prepare("SELECT * FROM entitlements WHERE user_id = ?").bind(uid).first();
  if (!e) {
    await env.DB.prepare("INSERT INTO entitlements (user_id) VALUES (?)").bind(uid).run();
    e = { user_id: uid, plan: "free", credits: 0, free_month: "", free_used: 0, expires_at: 0 };
  }
  return e;
}
function monthStr() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
// 回傳 {ok:true} 或 {ok:false, reason}
async function consumeQuota(env, uid) {
  const m = monthStr();
  const e = await getEntitlement(env, uid);
  if (e.plan === "monthly" && e.expires_at > Date.now() / 1000) return { ok: true, plan: "monthly" };
  if (e.free_month !== m) {
    await env.DB.prepare("UPDATE entitlements SET free_month = ?, free_used = 0 WHERE user_id = ?").bind(m, uid).run();
    e.free_month = m; e.free_used = 0;
  }
  if (e.free_used < 3) {
    await env.DB.prepare("UPDATE entitlements SET free_used = free_used + 1 WHERE user_id = ?").bind(uid).run();
    return { ok: true, plan: "free", left: 2 - e.free_used };
  }
  if (e.credits > 0) {
    await env.DB.prepare("UPDATE entitlements SET credits = credits - 1 WHERE user_id = ?").bind(uid).run();
    return { ok: true, plan: "credits", left: e.credits - 1 };
  }
  return { ok: false, reason: "quota_exhausted" };
}

/* ---------- 兌換碼系統（2026-10-11 Phase 0 試點） ---------- */
async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
// 密碼正規化：大寫＋去空格/連字號；字元集排除 0/O/1/I/L，輸入含這些字一律視為抄錯
function normalizeCode(s) {
  return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
/* 開發者模式（2026-12-23）：專屬連結 ?dev=<鑰匙> 開啟，裝置存 localStorage，
   之後請求帶 X-Dev-Key；後端只存鑰匙的 sha256，repo 裡沒有鑰匙本體。
   開發者：日限/決策/追問/命書額度不限；全站 AI 成本天花板（2000/日）保留。 */
const DEV_KEY_HASH = "390f7c2bcd09ac836da647c9790a4a7fa42c5c0ee4ae6c7acda8a2a5ce27d1a7";
async function isDev(req) {
  const k = req.headers.get("X-Dev-Key") || "";
  if (!k || k.length > 80) return false;
  return (await sha256hex(k)) === DEV_KEY_HASH;
}
const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // 排除 0/O/1/I/L
function genCode() {
  const r = crypto.getRandomValues(new Uint8Array(12));
  let s = "";
  for (let i = 0; i < 12; i++) s += CODE_CHARS[r[i] % CODE_CHARS.length];
  return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8, 12);
}
async function ipHash(req) {
  const fwd = req.headers.get("X-Forwarded-For") || "";
  const ip = req.headers.get("CF-Connecting-IP") || fwd.split(",")[0].trim() || "unknown";
  return (await sha256hex("yiwen|" + ip)).slice(0, 32);
}
// 憑證：cookie yiwen_cred 或 Authorization: Bearer；token 本體是 256-bit 隨機，庫裡只存 hash
async function getCred(env, req) {
  let tok = getCookie(req, "yiwen_cred");
  if (!tok) {
    const ah = req.headers.get("Authorization") || "";
    if (ah.startsWith("Bearer ")) tok = ah.slice(7).trim();
  }
  if (!tok) return null;
  const th = await sha256hex(tok);
  const c = await env.DB.prepare("SELECT * FROM credentials WHERE token_hash = ?").bind(th).first();
  if (!c || c.revoked) return null;
  if (c.expires_at && c.expires_at < Date.now() / 1000) return null;
  return c;
}
// 統一入口：兌換碼憑證 → 舊登入額度（ grandfather ）→ 匿名每月 3 次免費
async function checkAccess(env, req) {
  const iph = await ipHash(req);
  if (await isDev(req)) return { ok: true, kind: "dev", dev: true, iph };
  if (TESTING_UNLIMITED) return { ok: true, kind: "open", iph };
  const cred = await getCred(env, req);
  if (cred && cred.type !== "liunian2027") {
    if (cred.type === "subscription") return { ok: true, kind: "cred", cred, iph };
    if (cred.uses_left > 0) return { ok: true, kind: "cred", cred, iph };
    return { ok: false, reason: "quota_exhausted", iph };
  }
  const uid = await verifySession(env, getCookie(req, "yiwen_sess"));
  if (uid) {
    const q = await consumeQuota(env, uid);
    if (q.ok) return { ok: true, kind: "legacy", iph };
    return { ok: false, reason: "quota_exhausted", iph };
  }
  const m = monthStr();
  const aq = await env.DB.prepare("SELECT used FROM anon_quota WHERE ip_hash = ? AND month = ?").bind(iph, m).first();
  const used = aq ? aq.used : 0;
  if (used >= 3) return { ok: false, reason: "quota_exhausted", iph };
  return { ok: true, kind: "free", iph, month: m, freeLeft: 2 - used };
}
// AI 成功後扣額度（失敗不扣）
async function afterAI(env, acc) {
  const now = Math.floor(Date.now() / 1000);
  if (acc.kind === "cred" && acc.cred.type === "one_time") {
    await env.DB.prepare("UPDATE credentials SET uses_left = uses_left - 1, last_used_at = ? WHERE id = ? AND uses_left > 0")
      .bind(now, acc.cred.id).run();
  } else if (acc.kind === "free") {
    await env.DB.prepare("INSERT INTO anon_quota(ip_hash, month, used) VALUES(?, ?, 1) ON CONFLICT(ip_hash, month) DO UPDATE SET used = used + 1")
      .bind(acc.iph, acc.month).run();
  }
  // legacy 在 checkAccess 內已扣（consumeQuota）
}
/* ---------- AI 防爆（D1 計次：ai_usage／ai_global 表 2026-10-11 接上） ---------- */
function twDay() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const p = n => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}
/* 原子預扣：AI 呼叫前先佔全域（2000/日）與單 IP（60/日）額度，併發不超賣；
   AI 失敗呼叫 aiGuardRelease 回補。aiGuard = 預扣 1 次（舊呼叫點語意升級）。 */
async function aiGuardReserve(env, iph, cost = 1, dev = false) {
  const day = twDay();
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO ai_global(day, n) VALUES(?, 0)").bind(day),
    env.DB.prepare("INSERT OR IGNORE INTO ai_usage(day, ip, n) VALUES(?, ?, 0)").bind(day, iph),
  ]);
  const g = await env.DB.prepare("UPDATE ai_global SET n = n + ? WHERE day = ? AND n + ? <= 2000").bind(cost, day, cost).run();
  if (!g.meta.changes) return false;
  // 開發者模式：跳過單 IP 60/日，全站 2000/日成本天花板保留
  const u = dev ? { meta: { changes: 1 } } : await env.DB.prepare("UPDATE ai_usage SET n = n + ? WHERE day = ? AND ip = ? AND n + ? <= 60").bind(cost, day, iph, cost).run();
  if (!u.meta.changes) {
    try { await env.DB.prepare("UPDATE ai_global SET n = MAX(0, n - ?) WHERE day = ?").bind(cost, day).run(); } catch {}
    return false;
  }
  if (Math.random() < 0.05) { // 偶爾清 3 天前舊資料
    try {
      await env.DB.prepare("DELETE FROM ai_usage WHERE day < date(?, '-3 days')").bind(day).run();
      await env.DB.prepare("DELETE FROM ai_global WHERE day < date(?, '-3 days')").bind(day).run();
    } catch {}
  }
  return true;
}
async function aiGuardRelease(env, iph, cost = 1) {
  const day = twDay();
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE ai_global SET n = MAX(0, n - ?) WHERE day = ?").bind(cost, day),
      env.DB.prepare("UPDATE ai_usage SET n = MAX(0, n - ?) WHERE day = ? AND ip = ?").bind(cost, day, iph),
    ]);
  } catch {}
}
async function aiGuard(env, iph) { return aiGuardReserve(env, iph, 1); }
/* 預扣制下成功不需再計次；保留空函式相容舊呼叫點（勿再用它計數） */
async function aiGuardHit(env, iph) {}
/* 輸入上限小工具：所有進 prompt 的欄位一律 slice，不信前端長度 */
const sCap = (v, n) => String(v == null ? "" : v).slice(0, n);
function capGua(g) { return g && typeof g === "object" ? { n: g.n, name: sCap(g.name, 6), guaci: sCap(g.guaci, 400), baihua: sCap(g.baihua, 400) } : g; }
function capMoving(mv) {
  return (Array.isArray(mv) ? mv : []).slice(0, 6).map(m => ({
    label: sCap(m && m.label, 10), ben: sCap(m && m.ben, 200),
    zhi: sCap(m && m.zhi, 200), zhiLabel: sCap(m && m.zhiLabel, 10),
  }));
}
/* client_id 缺失（舊快取頁）改以 IP hash 當日限身分，不再繞過；ip: 前綴保留給系統，冒用視同缺失。
   型別錯/超長一律視同缺失，不截斷（截斷會讓不同 id 碰撞成同一身分） */
function effectiveCid(rawCid, iph) {
  const cid = typeof rawCid === "string" ? rawCid.trim() : "";
  if (cid && cid.length <= 64 && !cid.startsWith("ip:")) return { cid, isIp: false };
  return { cid: "ip:" + iph, isIp: true };
}
/* HTTP 邊界 client_id 檢查：缺失（undefined/null/空字串）回 {cid:null} 由呼叫端決定是否允許；
   有帶但型別非字串、trim 後 >64、或 ip: 前綴（系統保留）回 {bad:true}，呼叫端回 400，不截斷。
   前端正常值為 UUID（36 字）或備援短字串，不受影響 */
function clientIdField(v) {
  if (v == null || v === "") return { cid: null };
  if (typeof v !== "string") return { bad: true };
  const cid = v.trim();
  if (!cid) return { cid: null };
  if (cid.length > 64 || cid.startsWith("ip:")) return { bad: true };
  return { cid };
}
function dailyMsg(st) {
  if (st && st.is_pro) return "今天的進階額度（8 次）已用完，明天再來。";
  if (st && st.share_bonus_claimed) return "今天免費額度（4 次，含分享 +1）已用完。贈友一卦邀 1 位朋友完成首卦，立刻升級每日 8 次＋免費解鎖 2027 命書！";
  return "今天免費額度（3 次）已用完。分享圖卡立刻 +1 次（共 4 次），或邀 1 位朋友升級每日 8 次！";
}

/* ---------- 綠界 CheckMacValue ---------- */
async function ecpayCheckMac(params, hashKey, hashIV) {
  const keys = Object.keys(params).filter(k => k !== "CheckMacValue").sort();
  let s = "HashKey=" + hashKey + "&" + keys.map(k => k + "=" + params[k]).join("&") + "&HashIV=" + hashIV;
  s = encodeURIComponent(s).toLowerCase()
    .replace(/%2d/g, "-").replace(/%5f/g, "_").replace(/%2e/g, ".")
    .replace(/%21/g, "!").replace(/%2a/g, "*").replace(/%28/g, "(").replace(/%29/g, ")");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function tradeNo() {
  return "YW" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();
}
function tradeDate() {
  const d = new Date(Date.now() + 8 * 3600 * 1000); // 台灣時間
  const p = n => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

/* ===== Web Push（每日一卦） ===== */
function b64u(buf) {
  const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64u(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
async function hkdfExpand(ikm, salt, info, len) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8));
}
async function vapidJWT(jwk, aud) {
  const enc = new TextEncoder();
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: "mailto:hello@taicalc.com" })));
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + p));
  return h + "." + p + "." + b64u(sig); // ECDSA sign 直接回傳 raw r||s（64 bytes）
}
async function encryptPush(p256dhB64, authB64, payloadStr) {
  const uaPub = unb64u(p256dhB64);
  const auth = unb64u(authB64);
  const payload = new TextEncoder().encode(payloadStr);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ephPubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const info = (s) => { const e = new TextEncoder().encode(s); const o = new Uint8Array(e.length + 1 + 130); o.set(e); o[e.length] = 0; o.set(uaPub, e.length + 1); o.set(ephPubRaw, e.length + 1 + 65); return o; };
  const cek = await hkdfExpand(shared, auth, info("Content-Encoding: aes128gcm"), 16);
  const nonce = await hkdfExpand(shared, auth, info("Content-Encoding: nonce"), 12);
  const cekKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const m = new Uint8Array(2 + payload.length);
  m.set(payload, 2);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cekKey, m));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const header = new Uint8Array(16 + 4 + 1 + 65);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = 65;
  header.set(ephPubRaw, 21);
  const body = new Uint8Array(header.length + ct.length);
  body.set(header, 0); body.set(ct, header.length);
  return body;
}
async function sendPush(env, sub, payloadObj) {
  const jwk = JSON.parse(env.VAPID_PRIV_JWK);
  const pub = new Uint8Array(65);
  pub[0] = 4; pub.set(unb64u(jwk.x), 1); pub.set(unb64u(jwk.y), 33);
  const url = new URL(sub.endpoint);
  const jwt = await vapidJWT(jwk, url.origin);
  const body = await encryptPush(sub.p256dh, sub.auth, JSON.stringify(payloadObj));
  return fetch(sub.endpoint, {
    method: "POST",
    headers: {
      "Authorization": "vapid t=" + jwt + ", k=" + b64u(pub),
      "Content-Type": "application/octet-stream",
      "Content-Encoding": "aes128gcm",
      "TTL": "86400",
    },
    body,
  });
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- 流月推播（Wave 2） ---------- */
let lnPushColReady = false;
async function lnEnsurePushCol(env) {
  if (lnPushColReady) return;
  const info = await env.DB.prepare("PRAGMA table_info(push_subs)").all();
  const cols = (info.results || []).map(r => r.name);
  if (!cols.includes("report_id")) {
    await env.DB.prepare("ALTER TABLE push_subs ADD COLUMN report_id TEXT").run();
  }
  if (!cols.includes("client_id")) {
    await env.DB.prepare("ALTER TABLE push_subs ADD COLUMN client_id TEXT").run();
  }
  if (!cols.includes("birth")) {
    await env.DB.prepare("ALTER TABLE push_subs ADD COLUMN birth TEXT").run();
  }
  lnPushColReady = true;
}
function lnMonthlyDue(tw) {
  // tw: 台北時間的 Date（以 UTC 欄位讀取）。只在 2027 年每月 1 日觸發；12 月附收尾句；2028 起停止。
  if (tw.getUTCFullYear() !== 2027) return { due: false };
  if (tw.getUTCDate() !== 1) return { due: false };
  const month = tw.getUTCMonth() + 1;
  return { due: true, month, closing: month === 12 };
}
function lnMonthlyPayload(content, month, reportId) {
  const mo = (content.months || [])[month - 1];
  if (!mo) return null;
  let body = `運勢指標 ${mo.score}｜宜：${mo.yi}｜忌：${mo.ji}`;
  if (month === 12) body += "。2027 命書到此告一段落";
  return {
    title: `2027 年 ${month} 月・${mo.name}卦`,
    body,
    url: `https://yiwen64.com/liunian?report=${reportId}#month-${month}`,
    tag: "yiwen-liunian",
  };
}
async function sendLiunianMonthly(env, opts = {}) {
  await lnEnsurePushCol(env);
  const tw = new Date(Date.now() + 8 * 3600 * 1000);
  const due = lnMonthlyDue(tw);
  const month = opts.month || due.month || (tw.getUTCMonth() + 1);
  let q = "SELECT endpoint, p256dh, auth, report_id FROM push_subs WHERE report_id IS NOT NULL AND report_id != ''";
  const binds = [];
  if (opts.onlyReportId) { q += " AND report_id = ?"; binds.push(opts.onlyReportId); }
  const subs = await env.DB.prepare(q).bind(...binds).all();
  const byReport = {};
  for (const s of (subs.results || [])) (byReport[s.report_id] = byReport[s.report_id] || []).push(s);
  let sent = 0, gone = 0, failed = 0;
  for (const rid of Object.keys(byReport)) {
    const row = await env.DB.prepare("SELECT content_json FROM liunian_reports WHERE id = ?").bind(rid).first();
    if (!row) continue;
    let content; try { content = JSON.parse(row.content_json); } catch (e) { continue; }
    const payload = lnMonthlyPayload(content, month, rid);
    if (!payload) continue;
    for (const s of byReport[rid]) {
      try {
        const r = await sendPush(env, s, payload);
        if (r.status === 404 || r.status === 410) {
          await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
          gone++;
        } else if (r.ok || r.status === 201) sent++;
        else failed++;
      } catch (e) { failed++; }
    }
  }
  return { sent, gone, failed, month, reports: Object.keys(byReport).length };
}

async function sendDailyPush(env, testBody) {
  const tw = new Date(Date.now() + 8 * 3600 * 1000);
  const seed = tw.getUTCFullYear() * 10000 + (tw.getUTCMonth() + 1) * 100 + tw.getUTCDate();
  const rnd = mulberry32(seed);
  const g = DAILY_GUA[Math.floor(rnd() * 64)];
  const payload = {
    title: "易問・每日一卦",
    body: testBody || `今日第${g.n}卦・${g.name}：${g.qs}`,
    url: "https://yiwen64.com/",
  };
  let sent = 0, gone = 0;
  const subs = await env.DB.prepare("SELECT endpoint, p256dh, auth FROM push_subs").all();
  for (const s of (subs.results || [])) {
    try {
      const r = await sendPush(env, s, payload);
      if (r.status === 404 || r.status === 410) {
        await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
        gone++;
      } else { sent++; }
    } catch (e) {}
  }
  return { sent, gone, total: (subs.results || []).length };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });

    /* ===== LINE 登入 ===== */
    if (path === "/auth/line") {
      if (!env.LINE_CHANNEL_ID) return json(req, { error: "not_configured" }, 503);
      const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
      const q = new URLSearchParams({
        response_type: "code", client_id: env.LINE_CHANNEL_ID,
        redirect_uri: API_HOST + "/auth/callback", state, scope: "profile openid",
      });
      const headers = { ...cors(req), "Set-Cookie": `yiwen_oauth=${state}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=600`, "Location": "https://access.line.me/oauth2/v2.1/authorize?" + q };
      return new Response(null, { status: 302, headers });
    }
    if (path === "/auth/callback") {
      try {
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (!code || state !== getCookie(req, "yiwen_oauth")) throw new Error("bad state");
        const tk = await fetch("https://api.line.me/oauth2/v2.1/token", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code", code,
            redirect_uri: API_HOST + "/auth/callback",
            client_id: env.LINE_CHANNEL_ID, client_secret: env.LINE_CHANNEL_SECRET,
          }),
        }).then(r => r.json());
        if (!tk.access_token) throw new Error("token failed");
        const prof = await fetch("https://api.line.me/v2/profile", {
          headers: { Authorization: "Bearer " + tk.access_token },
        }).then(r => r.json());
        if (!prof.userId) throw new Error("profile failed");
        return await finishLogin("line:" + prof.userId, prof.displayName, prof.pictureUrl);
      } catch (e) {
        return new Response(null, { status: 302, headers: { Location: FRONTEND + "/?login=fail" } });
      }
    }
    async function finishLogin(uid, name, picture) {
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("INSERT INTO users (id, line_id, name, picture, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, picture = excluded.picture")
        .bind(uid, uid.split(":")[1] || "", name || "", picture || "", now).run();
      await getEntitlement(env, uid);
      const sess = await signSession(env, uid);
      return new Response(null, { status: 302, headers: {
        "Set-Cookie": sessCookie(sess) + ", yiwen_oauth=; Path=/; Max-Age=0",
        "Location": FRONTEND + "/?login=ok",
      }});
    }
    if (path === "/auth/google") {
      if (!env.GOOGLE_CLIENT_ID) return json(req, { error: "not_configured" }, 503);
      const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
      const q = new URLSearchParams({
        response_type: "code", client_id: env.GOOGLE_CLIENT_ID,
        redirect_uri: API_HOST + "/auth/google/callback", state,
        scope: "openid profile email",
      });
      const headers = { ...cors(req), "Set-Cookie": `yiwen_oauth=${state}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=600`, "Location": "https://accounts.google.com/o/oauth2/v2/auth?" + q };
      return new Response(null, { status: 302, headers });
    }
    if (path === "/auth/google/callback") {
      try {
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        if (!code || state !== getCookie(req, "yiwen_oauth")) throw new Error("bad state");
        const tk = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code", code,
            redirect_uri: API_HOST + "/auth/google/callback",
            client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
          }),
        }).then(r => r.json());
        if (!tk.access_token) throw new Error("token failed");
        const info = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
          headers: { Authorization: "Bearer " + tk.access_token },
        }).then(r => r.json());
        if (!info.id) throw new Error("userinfo failed");
        return await finishLogin("google:" + info.id, info.name, info.picture);
      } catch (e) {
        return new Response(null, { status: 302, headers: { Location: FRONTEND + "/?login=fail" } });
      }
    }
    if (path === "/auth/logout") {
      return new Response(null, { status: 302, headers: { "Set-Cookie": "yiwen_sess=; Path=/; Max-Age=0", Location: FRONTEND + "/" } });
    }

    /* ===== 會員資訊 ===== */
    if (path === "/api/me") {
      const uid = await verifySession(env, getCookie(req, "yiwen_sess"));
      if (!uid) return json(req, { loggedIn: false });
      const u = await env.DB.prepare("SELECT id, name, picture FROM users WHERE id = ?").bind(uid).first();
      const e = await getEntitlement(env, uid);
      const m = monthStr();
      const freeLeft = (e.free_month === m) ? Math.max(0, 3 - e.free_used) : 3;
      const monthly = e.plan === "monthly" && e.expires_at > Date.now() / 1000;
      return json(req, {
        loggedIn: true, name: u ? u.name : "", picture: u ? u.picture : "",
        plan: monthly ? "monthly" : "free", credits: e.credits, freeLeft,
        expiresAt: e.expires_at,
      });
    }

    /* ===== 兌換碼：驗證＋核銷＋發憑證（2026-10-11 Phase 0） ===== */
    /* ===== 兌換碼：驗證＋核銷＋發憑證（2026-10-11 Phase 0；/v1 共用核心） ===== */
    // 共用兌換核心：回傳 {ok:true, type, uses_left, expires_at, token} 或 {ok:false, error, hint?, status?}
    async function redeemCode(env, req, codeInput) {
      const iph = await ipHash(req);
      const now = Math.floor(Date.now() / 1000);
      // 驗碼限流：同 IP 10 分鐘內超過 30 次嘗試 → 429
      const att = await env.DB.prepare(
        "SELECT COUNT(*) c FROM redemption_events WHERE ip_hash = ? AND created_at > ? AND event_type = 'redeem_attempt'")
        .bind(iph, now - 600).first();
      if (att && att.c >= 30) return { ok: false, error: "too_many", status: 429 };
      const logFail = async (reason) => {
        try {
          await env.DB.prepare(
            "INSERT INTO redemption_events(code_id, event_type, result, ip_hash, created_at) VALUES(NULL, 'redeem_attempt', ?, ?, ?)")
            .bind(reason, iph, now).run();
        } catch {}
      };
      const norm = normalizeCode(String(codeInput || "").slice(0, 64));
      if (!norm) { await logFail("empty"); return { ok: false, error: "invalid", status: 400 }; }
      if (/[0O1IL]/.test(norm)) { // 密碼字元集沒有這些字，直接給抄寫提示，不查庫
        await logFail("confusable");
        return { ok: false, error: "invalid_hint", hint: "密碼不會包含 0、O、1、I、L，請檢查是否抄錯", status: 400 };
      }
      if (norm.length !== 12) { await logFail("bad_length"); return { ok: false, error: "invalid", status: 400 }; }
      const h = await sha256hex(norm);
      const code = await env.DB.prepare("SELECT * FROM codes WHERE code_hash = ?").bind(h).first();
      /* 同碼短時間重送（雙擊／網路重試）回同一 token，不燒碼：
         token 以 SESSION_SECRET 衍生金鑰 AES-GCM 加密暫存 10 分鐘，庫裡無明碼；
         僅同 IP 可重放，過窗即刪。無 SESSION_SECRET 時不啟用重放（照舊流程）。 */
      const replayKey = async () => {
        if (!env.SESSION_SECRET) return null;
        const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("yiwen-replay|" + env.SESSION_SECRET));
        return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
      };
      const replayLookup = async () => {
        try {
          await env.DB.prepare("CREATE TABLE IF NOT EXISTS redeem_replay(code_id INTEGER PRIMARY KEY, ip_hash TEXT, token_enc TEXT, created_at INTEGER)").run();
          await env.DB.prepare("DELETE FROM redeem_replay WHERE created_at < ?").bind(now - 600).run();
          if (!code || code.status !== "active" || (code.expires_at && code.expires_at < now)) return null;
          const row = await env.DB.prepare("SELECT * FROM redeem_replay WHERE code_id = ? AND ip_hash = ? AND created_at >= ?")
            .bind(code.id, iph, now - 600).first();
          if (!row) return null;
          const key = await replayKey(); if (!key) return null;
          const [ivB, ctB] = String(row.token_enc).split(".");
          const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(ivB) }, key, unb64u(ctB));
          const token = new TextDecoder().decode(pt);
          const cred = await getCredByToken(env, token);
          if (!cred) return null;
          return { ok: true, type: cred.type, uses_left: cred.uses_left, expires_at: cred.expires_at, token, replayed: true };
        } catch { return null; }
      };
      const replayed = await replayLookup();
      if (replayed) return replayed;
      // 失敗一律模糊回應，不區分不存在／已用／過期／撤銷
      if (!code || code.status !== "active" || (code.expires_at && code.expires_at < now) || code.used_count >= code.max_uses) {
        await logFail(!code ? "not_found" : "invalid_state");
        return { ok: false, error: "invalid", status: 400 };
      }
      const tokBytes = crypto.getRandomValues(new Uint8Array(32));
      const token = b64url(tokBytes);
      const th = await sha256hex(token);
      const isLn = code.type === "liunian2027";
      const usesLeft = (code.type === "one_time" || isLn) ? 1 : null;
      // 2026-10-11 盲點2：訂閱週期參數化（月訂30／季訂90／半年訂180天），憑證一律記 subscription 讓下游邏輯不變
      const planDays = { subscription: 30, quarter: 90, halfyear: 180 }[code.type] || 30;
      const expAt = (code.type === "one_time" || isLn) ? 0 : now + planDays * 86400;
      const credType = isLn ? "liunian2027" : code.type === "one_time" ? "one_time" : "subscription";
      const idem = "r" + h.slice(0, 16) + "-" + now + "-" + code.id;
      // 先原子搶額度，搶到才發憑證（舊 batch 搶輸也會插入孤兒憑證）
      const claim = await env.DB.prepare(
        "UPDATE codes SET used_count = used_count + 1 WHERE id = ? AND status = 'active' AND used_count < max_uses").bind(code.id).run();
      if (!claim.meta.changes) {
        // 併發同碼：等贏家寫入重放紀錄後回同一 token
        for (let i = 0; i < 3; i++) {
          await new Promise(r => setTimeout(r, 250));
          const rp = await replayLookup();
          if (rp) return rp;
        }
        await logFail("race_used_up"); return { ok: false, error: "invalid", status: 400 };
      }
      try {
        const stmts = [
          env.DB.prepare("INSERT INTO redemption_events(code_id, event_type, result, idempotency_key, ip_hash, created_at) VALUES(?, 'redeem', 'ok', ?, ?, ?)")
            .bind(code.id, idem, iph, now),
          env.DB.prepare("INSERT INTO credentials(code_id, token_hash, type, uses_left, expires_at, created_at) VALUES(?, ?, ?, ?, ?, ?)")
            .bind(code.id, th, credType, usesLeft, expAt, now),
        ];
        const key = await replayKey();
        if (key) {
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token));
          stmts.push(env.DB.prepare(
            "INSERT INTO redeem_replay(code_id, ip_hash, token_enc, created_at) VALUES(?, ?, ?, ?) ON CONFLICT(code_id) DO UPDATE SET ip_hash = excluded.ip_hash, token_enc = excluded.token_enc, created_at = excluded.created_at")
            .bind(code.id, iph, b64url(iv) + "." + b64url(ct), now));
        }
        await env.DB.batch(stmts);
      } catch (e) {
        try { await env.DB.prepare("UPDATE codes SET used_count = MAX(0, used_count - 1) WHERE id = ?").bind(code.id).run(); } catch {}
        throw e;
      }
      return { ok: true, type: credType, uses_left: usesLeft, expires_at: expAt, token };
    }
    if (path === "/redeem" && req.method === "POST") {
      try {
        const b = await req.json();
        const r = await redeemCode(env, req, b.code);
        if (!r.ok) {
          const body = { error: r.error };
          if (r.hint) body.hint = r.hint;
          return json(req, body, r.status || 400);
        }
        const headers = { ...cors(req),
          "Set-Cookie": `yiwen_cred=${encodeURIComponent(r.token)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000` };
        return new Response(JSON.stringify({ ok: true, type: r.type, uses_left: r.uses_left, expires_at: r.expires_at, token: r.token }),
          { headers });
      } catch (e) { return json(req, { error: "redeem_failed" }, 500); }
    }

    /* ===== 對外整合 API v1（2026-10-11）：給別的網站串接，用 API key 認證 ===== */
    // API key 格式 ppk_live_…，庫裡只存 hash；scopes 以逗號分隔：redeem,verify,consume
    async function getApiKey(env, req) {
      const ah = req.headers.get("Authorization") || "";
      if (!ah.startsWith("Bearer ")) return null;
      const tok = ah.slice(7).trim();
      if (!tok.startsWith("ppk_live_")) return null;
      const h = await sha256hex(tok);
      const k = await env.DB.prepare("SELECT * FROM api_keys WHERE key_hash = ?").bind(h).first();
      if (!k || k.revoked) return null;
      return k;
    }
    function hasScope(k, s) { return String(k.scopes || "").split(",").map(x => x.trim()).includes(s); }
    async function getCredByToken(env, tok) {
      if (!tok) return null;
      const th = await sha256hex(String(tok));
      const c = await env.DB.prepare("SELECT * FROM credentials WHERE token_hash = ?").bind(th).first();
      if (!c || c.revoked) return null;
      if (c.expires_at && c.expires_at < Date.now() / 1000) return null;
      return c;
    }
    async function requireScope(env, req, scope) {
      const k = await getApiKey(env, req);
      if (!k) return { key: null, err: json(req, { error: "unauthorized" }, 401) };
      if (!hasScope(k, scope)) return { key: null, err: json(req, { error: "forbidden_scope" }, 403) };
      return { key: k, err: null };
    }
    // 開通：買家在別的網站輸密碼，別的網站後端拿 API key 來兌換
    if (path === "/api/v1/redeem" && req.method === "POST") {
      const { err } = await requireScope(env, req, "redeem");
      if (err) return err;
      try {
        const b = await req.json();
        const r = await redeemCode(env, req, b.code);
        if (!r.ok) {
          const body = { error: r.error };
          if (r.hint) body.hint = r.hint;
          return json(req, body, r.status || 400);
        }
        // 不設 cookie：server-to-server，token 請對方網站自己保管發給買家
        return json(req, { ok: true, token: r.token, type: r.type, uses_left: r.uses_left, expires_at: r.expires_at });
      } catch (e) { return json(req, { error: "redeem_failed" }, 500); }
    }
    // 查憑證狀態：還有幾次／到何時到期
    if (path === "/api/v1/verify" && req.method === "GET") {
      const { err } = await requireScope(env, req, "verify");
      if (err) return err;
      const tok = new URL(req.url).searchParams.get("token");
      const c = await getCredByToken(env, tok);
      if (!c) return json(req, { ok: false, reason: "invalid_or_expired" });
      return json(req, { ok: true, type: c.type, uses_left: c.uses_left, expires_at: c.expires_at });
    }
    // 扣一次：單次碼扣完即失效；月訂不扣次數只檢查有效
    if (path === "/api/v1/consume" && req.method === "POST") {
      const { err } = await requireScope(env, req, "consume");
      if (err) return err;
      try {
        const b = await req.json();
        const c = await getCredByToken(env, b.token);
        if (!c) return json(req, { ok: false, reason: "invalid_or_expired" }, 404);
        if (c.type === "subscription") return json(req, { ok: true, type: c.type, uses_left: null, expires_at: c.expires_at });
        if (!c.uses_left || c.uses_left <= 0) return json(req, { ok: false, reason: "quota_exhausted" }, 409);
        const now = Math.floor(Date.now() / 1000);
        const up = await env.DB.prepare("UPDATE credentials SET uses_left = uses_left - 1, last_used_at = ? WHERE id = ? AND uses_left > 0")
          .bind(now, c.id).run();
        if (!up.meta.changes) return json(req, { ok: false, reason: "quota_exhausted" }, 409);
        return json(req, { ok: true, type: c.type, uses_left: c.uses_left - 1, expires_at: c.expires_at });
      } catch (e) { return json(req, { error: "consume_failed" }, 500); }
    }
    // API key 管理（x-admin-key）
    function genApiKey() {
      const r = crypto.getRandomValues(new Uint8Array(24));
      return "ppk_live_" + b64url(r);
    }
    if (path === "/api/admin/apikeys" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json();
        const name = String(b.name || "").trim().slice(0, 60) || "未命名";
        const scopes = String(b.scopes || "redeem,verify,consume").split(",").map(s => s.trim())
          .filter(s => ["redeem", "verify", "consume"].includes(s)).join(",") || "redeem";
        const key = genApiKey();
        const h = await sha256hex(key);
        const now = Math.floor(Date.now() / 1000);
        await env.DB.prepare("INSERT INTO api_keys(key_hash, key_prefix, name, scopes, created_at) VALUES(?, ?, ?, ?, ?)")
          .bind(h, key.slice(0, 14) + "…", name, scopes, now).run();
        return json(req, { ok: true, key, warning: "明碼只顯示一次，請立即複製給對方網站" });
      } catch (e) { return json(req, { error: "gen_failed" }, 500); }
    }
    if (path === "/api/admin/apikeys" && req.method === "GET") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      const rows = await env.DB.prepare("SELECT id, key_prefix, name, scopes, revoked, datetime(created_at,'unixepoch','+8 hours') t FROM api_keys ORDER BY id DESC LIMIT 100").all();
      return json(req, { keys: rows.results || [] });
    }
    if (path === "/api/admin/apikeys/revoke" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json();
        const id = parseInt(b.id) || 0;
        await env.DB.prepare("UPDATE api_keys SET revoked = 1 WHERE id = ?").bind(id).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "revoke_failed" }, 500); }
    }

    /* ===== 憑證狀態（前端顯示用） ===== */
    if (path === "/api/cred" && req.method === "GET") {
      const cred = await getCred(env, req);
      const iph = await ipHash(req);
      const m = monthStr();
      const aq = await env.DB.prepare("SELECT used FROM anon_quota WHERE ip_hash = ? AND month = ?").bind(iph, m).first();
      return json(req, {
        cred: cred ? { type: cred.type, uses_left: cred.uses_left, expires_at: cred.expires_at } : null,
        freeLeft: Math.max(0, 3 - (aq ? aq.used : 0)),
      });
    }

    /* ===== 換手機移轉（2026-10-11；擴及引薦進階/命書額度）：舊手機產生 6 位移轉碼，新手機輸入繼承 ===== */
    async function tfEnsureCol(env) {
      const info = await env.DB.prepare("PRAGMA table_info(transfer_codes)").all();
      if (!(info.results || []).some(r => r.name === "owner_cid"))
        await env.DB.prepare("ALTER TABLE transfer_codes ADD COLUMN owner_cid TEXT").run();
    }
    // 舊手機：產生移轉碼（有效憑證或引薦權益擇一即可；前端帶 client_id 才搬引薦權益；10 分鐘有效，一次性）
    if (path === "/api/transfer/generate" && req.method === "POST") {
      try {
        await tfEnsureCol(env);
        const b = await req.json().catch(() => ({}));
        const cred = await getCred(env, req);
        const now = Math.floor(Date.now() / 1000);
        const cidF = clientIdField(b && b.client_id);
        if (cidF.bad) return json(req, { error: "bad_client_id" }, 400);
        const cid = cidF.cid;
        let refRow = null;
        if (cid) {
          await refEnsureTables(env);
          refRow = await env.DB.prepare("SELECT * FROM referrals WHERE owner_cid = ?").bind(cid).first();
          const st = refRow ? refStatusPayload(refRow) : null;
          if (!st || !(st.is_pro || st.ln_left > 0 || st.valid_count > 0)) refRow = null;
        }
        if (!cred && !refRow) return json(req, { error: "no_cred", message: "這支手機目前沒有可移轉的權益（付費憑證或贈友進階／命書額度）。" }, 401);
        if (cred && cred.type === "subscription" && cred.expires_at && cred.expires_at < now && !refRow)
          return json(req, { error: "expired" }, 409);
        if (cred && cred.type === "one_time" && (!cred.uses_left || cred.uses_left <= 0) && !refRow)
          return json(req, { error: "quota_exhausted" }, 409);
        const usableCred = cred && !(cred.type === "subscription" && cred.expires_at && cred.expires_at < now)
          && !(cred.type === "one_time" && (!cred.uses_left || cred.uses_left <= 0)) ? cred : null;
        // 同一來源一次只有一組有效移轉碼：先作廢舊的
        if (usableCred) await env.DB.prepare("UPDATE transfer_codes SET used = 1 WHERE credential_id = ? AND used = 0").bind(usableCred.id).run();
        if (refRow) await env.DB.prepare("UPDATE transfer_codes SET used = 1 WHERE owner_cid = ? AND used = 0").bind(cid).run();
        const code = String(100000 + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
        const h = await sha256hex("transfer|" + code);
        await env.DB.prepare("INSERT INTO transfer_codes(code_hash, credential_id, owner_cid, expires_at, created_at) VALUES(?, ?, ?, ?, ?)")
          .bind(h, usableCred ? usableCred.id : 0, refRow ? cid : null, now + 600, now).run();
        return json(req, { ok: true, code, expires_in: 600, includes_referral: !!refRow, includes_cred: !!usableCred });
      } catch (e) { return json(req, { error: "gen_failed" }, 500); }
    }
    // 新手機：輸入移轉碼（帶 new_client_id 才搬引薦權益）→ 舊權益作廢/歸零 → 新手機繼承
    if (path === "/api/transfer/claim" && req.method === "POST") {
      try {
        await tfEnsureCol(env);
        const iph = await ipHash(req);
        const now = Math.floor(Date.now() / 1000);
        const att = await env.DB.prepare(
          "SELECT COUNT(*) c FROM redemption_events WHERE ip_hash = ? AND created_at > ? AND event_type = 'transfer_attempt'")
          .bind(iph, now - 600).first();
        if (att && att.c >= 30) return json(req, { error: "too_many" }, 429);
        const logTfFail = async (reason) => {
          try {
            await env.DB.prepare(
              "INSERT INTO redemption_events(code_id, event_type, result, ip_hash, created_at) VALUES(NULL, 'transfer_attempt', ?, ?, ?)")
              .bind(reason, iph, now).run();
          } catch {}
        };
        const b = await req.json().catch(() => ({}));
        const input = String(b.transfer_code || "").replace(/\D/g, "").slice(0, 6);
        if (input.length !== 6) { await logTfFail("bad_code"); return json(req, { error: "bad_code" }, 400); }
        const h = await sha256hex("transfer|" + input);
        const tc = await env.DB.prepare("SELECT * FROM transfer_codes WHERE code_hash = ?").bind(h).first();
        if (!tc || tc.used || tc.expires_at < now) { await logTfFail("invalid"); return json(req, { error: "invalid_or_expired" }, 400); }
        const newCidF = clientIdField(b.new_client_id != null && b.new_client_id !== "" ? b.new_client_id : b.client_id);
        if (newCidF.bad) { await logTfFail("bad_client_id"); return json(req, { error: "bad_client_id" }, 400); }
        const newCid = newCidF.cid;
        // 含引薦權益但沒帶新裝置 client_id：不消耗移轉碼，讓前端補帶後重送
        if (tc.owner_cid && !newCid)
          return json(req, { error: "need_new_client_id", message: "移轉贈友權益需要新手機的裝置識別，請更新頁面後再輸入一次移轉碼（移轉碼未被消耗）。" }, 400);
        let cred = null;
        if (tc.credential_id) {
          cred = await env.DB.prepare("SELECT * FROM credentials WHERE id = ?").bind(tc.credential_id).first();
          if (!cred || cred.revoked) cred = null;
          else if (cred.type === "subscription" && cred.expires_at && cred.expires_at < now) cred = null;
          else if (cred.type === "one_time" && (!cred.uses_left || cred.uses_left <= 0)) cred = null;
        }
        if (!cred && !tc.owner_cid) return json(req, { error: "invalid_or_expired" }, 400);
        // 原子消耗移轉碼：併發輸入只有一個成功
        const claimTc = await env.DB.prepare("UPDATE transfer_codes SET used = 1 WHERE id = ? AND used = 0 AND expires_at >= ?").bind(tc.id, now).run();
        if (!claimTc.meta.changes) { await logTfFail("race_used"); return json(req, { error: "invalid_or_expired" }, 400); }
        const out = { ok: true };
        if (cred) {
          const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
          const th = await sha256hex(token);
          await env.DB.batch([
            env.DB.prepare("INSERT INTO credentials(code_id, token_hash, type, uses_left, expires_at, created_at) VALUES(?, ?, ?, ?, ?, ?)")
              .bind(cred.code_id, th, cred.type, cred.uses_left, cred.expires_at, now),
            env.DB.prepare("UPDATE credentials SET revoked = 1 WHERE id = ?").bind(cred.id),
          ]);
          out.token = token; out.type = cred.type; out.uses_left = cred.uses_left; out.expires_at = cred.expires_at;
        }
        if (tc.owner_cid && newCid && newCid !== tc.owner_cid) {
          await refEnsureTables(env);
          const oldRow = await env.DB.prepare("SELECT * FROM referrals WHERE owner_cid = ?").bind(tc.owner_cid).first();
          const newRow = await refGetOrCreate(env, req, newCid);
          if (oldRow && newRow) {
            const day = twDay();
            // 合併取較優值（不相加，防雙裝置疊加）；命書已用量取較大值防重複花用
            const merged = {
              valid_count: Math.max(oldRow.valid_count || 0, newRow.valid_count || 0),
              pro_until: Math.max(oldRow.pro_until || 0, newRow.pro_until || 0),
              permanent: Math.max(oldRow.permanent || 0, newRow.permanent || 0),
              founder_seat: (newRow.founder_seat || 0) > 0 ? newRow.founder_seat : (oldRow.founder_seat || 0),
              ln_quota: Math.max(oldRow.ln_quota || 0, newRow.ln_quota || 0),
              ln_used: Math.max(oldRow.ln_used || 0, newRow.ln_used || 0),
              share_bonus_day: (oldRow.share_bonus_day === day || newRow.share_bonus_day === day) ? day : (newRow.share_bonus_day || ""),
              daily_day: day,
              daily_used: Math.max(oldRow.daily_day === day ? (oldRow.daily_used || 0) : 0, newRow.daily_day === day ? (newRow.daily_used || 0) : 0),
              email_hash: newRow.email_hash || oldRow.email_hash || "",
            };
            await env.DB.batch([
              // 舊裝置權益全歸零（含 valid_count：不清會再產生移轉碼、再邀人直接跳永久+創始席；
              // 歸零後舊裝置再邀人從 0 重新累計）。先歸零舊裝置再寫新裝置，
              // 避免 founder_seat 唯一索引在搬移瞬間同號衝突。保留 ref_code 與紀錄。
              env.DB.prepare("UPDATE referrals SET valid_count = 0, pro_until = 0, permanent = 0, founder_seat = 0, ln_quota = ln_used WHERE owner_cid = ?").bind(tc.owner_cid),
              env.DB.prepare("UPDATE referrals SET valid_count = ?, pro_until = ?, permanent = ?, founder_seat = ?, ln_quota = ?, ln_used = ?, share_bonus_day = ?, daily_day = ?, daily_used = ?, email_hash = ? WHERE owner_cid = ?")
                .bind(merged.valid_count, merged.pro_until, merged.permanent, merged.founder_seat, merged.ln_quota, merged.ln_used, merged.share_bonus_day, merged.daily_day, merged.daily_used, merged.email_hash, newCid),
            ]);
            out.referral_transferred = true;
            const fresh = await env.DB.prepare("SELECT * FROM referrals WHERE owner_cid = ?").bind(newCid).first();
            out.ref_status = refStatusPayload(fresh);
          }
        } else if (tc.owner_cid && newCid === tc.owner_cid) {
          out.referral_transferred = false; // 同裝置輸入，不搬也不歸零
        }
        if (out.token) {
          const headers = { ...cors(req),
            "Set-Cookie": `yiwen_cred=${encodeURIComponent(out.token)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=2592000` };
          return new Response(JSON.stringify(out), { headers });
        }
        return json(req, out);
      } catch (e) { return json(req, { error: "claim_failed" }, 500); }
    }

    /* ===== 發碼後台（x-admin-key，2026-10-11 Phase 0） ===== */
    const needAdmin = (path === "/api/admin/codes" || path === "/api/admin/codes/revoke" || path === "/api/admin/codes/update" || path === "/api/admin/orders/confirm" || path === "/api/admin/orders/reject" || path === "/api/admin/settings") && req.method === "POST";
    if (needAdmin && req.headers.get("x-admin-key") !== env.ADMIN_KEY) {
      return json(req, { error: "forbidden" }, 403);
    }
    if (path === "/api/admin/codes" && req.method === "POST") {
      try {
        const b = await req.json();
        const type = ["one_time", "subscription", "quarter", "halfyear", "liunian2027"].includes(b.type) ? b.type : "one_time";
        const count = Math.min(Math.max(parseInt(b.count) || 1, 1), 100);
        const days = parseInt(b.days) || 0;
        const note = String(b.note || "").slice(0, 100);
        const buyer_name = String(b.buyer_name || "").slice(0, 40);
        const contact = String(b.contact || "").slice(0, 60);
        const now = Math.floor(Date.now() / 1000);
        const out = [];
        const stmts = [];
        for (let i = 0; i < count; i++) {
          const c = genCode();
          const h = await sha256hex(normalizeCode(c));
          out.push(c);
          stmts.push(env.DB.prepare(
            "INSERT INTO codes(code_hash, code_prefix, type, expires_at, max_uses, note, buyer_name, contact, created_at) VALUES(?, ?, ?, ?, 1, ?, ?, ?, ?)")
            .bind(h, c.slice(0, 4), type, days ? now + days * 86400 : 0, note, buyer_name, contact, now));
        }
        await env.DB.batch(stmts);
        return json(req, { ok: true, type, codes: out, warning: "明碼只顯示一次，請立即複製保存" });
      } catch (e) { return json(req, { error: "gen_failed" }, 500); }
    }
    if (path === "/api/admin/codes" && req.method === "GET") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      const rows = await env.DB.prepare(
        "SELECT id, code_prefix, type, status, expires_at, max_uses, used_count, note, buyer_name, contact, created_at FROM codes ORDER BY id DESC LIMIT 200").all();
      return json(req, { codes: rows.results || [] });
    }
    // 更新買家資料（轉贈／補登）：只改未兌換過的密碼
    if (path === "/api/admin/codes/update" && req.method === "POST") {
      try {
        const b = await req.json();
        const id = parseInt(b.id) || 0;
        if (!id) return json(req, { error: "not_found" }, 404);
        const buyer_name = String(b.buyer_name || "").slice(0, 40);
        const contact = String(b.contact || "").slice(0, 60);
        const note = String(b.note || "").slice(0, 100);
        await env.DB.prepare("UPDATE codes SET buyer_name = ?, contact = ?, note = ? WHERE id = ? AND used_count = 0")
          .bind(buyer_name, contact, note, id).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "update_failed" }, 500); }
    }
    // 待確認訂單清單
    if (path === "/api/admin/orders" && req.method === "GET") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      const rows = await env.DB.prepare(
        "SELECT id, buyer_name, contact, type, pay_method, last5, pay_ref, status, code_id, datetime(created_at,'unixepoch','+8 hours') t FROM orders ORDER BY id DESC LIMIT 100").all();
      return json(req, { orders: rows.results || [] });
    }
    // 確認收款 → 自動產生密碼並綁定買家
    if (path === "/api/admin/orders/confirm" && req.method === "POST") {
      try {
        const b = await req.json();
        const id = parseInt(b.id) || 0;
        const o = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first();
        if (!o) return json(req, { error: "not_found" }, 404);
        if (o.status === "confirmed") return json(req, { error: "already_confirmed", message: "這筆訂單已確認過，不會再發第二組密碼（原密碼明碼無法重查，請查當時紀錄）。" }, 409);
        if (o.status !== "pending") return json(req, { error: "not_found" }, 404);
        // 原子搶確認：併發雙擊只有一個能把 pending→confirmed，另一個不會發第二組碼
        const claim = await env.DB.prepare("UPDATE orders SET status = 'confirmed' WHERE id = ? AND status = 'pending'").bind(id).run();
        if (!claim.meta.changes) return json(req, { error: "already_confirmed", message: "這筆訂單已確認過，不會再發第二組密碼。" }, 409);
        const now = Math.floor(Date.now() / 1000);
        const c = genCode();
        const h = await sha256hex(normalizeCode(c));
        let codeId;
        try {
          const cr = await env.DB.prepare(
            "INSERT INTO codes(code_hash, code_prefix, type, expires_at, max_uses, note, buyer_name, contact, created_at) VALUES(?, ?, ?, 0, 1, ?, ?, ?, ?)")
            .bind(h, c.slice(0, 4), o.type, "訂單#" + o.id, o.buyer_name, o.contact, now).run();
          codeId = cr.meta.last_row_id;
          await env.DB.prepare("UPDATE orders SET code_id = ? WHERE id = ? AND status = 'confirmed'").bind(codeId, id).run();
        } catch (e) {
          // 發碼失敗退回 pending，讓商家可重按（僅退自己搶到的那筆）
          try { await env.DB.prepare("UPDATE orders SET status = 'pending' WHERE id = ? AND status = 'confirmed' AND (code_id IS NULL OR code_id = 0)").bind(id).run(); } catch {}
          throw e;
        }
        const linkBase = o.type === "liunian2027" ? "https://yiwen64.com/liunian?code=" : "https://yiwen64.com/?code=";
        return json(req, { ok: true, code: c, link: linkBase + encodeURIComponent(c) });
      } catch (e) { return json(req, { error: "confirm_failed" }, 500); }
    }
    // 退回訂單（末五碼對不上等）
    if (path === "/api/admin/orders/reject" && req.method === "POST") {
      try {
        const b = await req.json();
        const id = parseInt(b.id) || 0;
        await env.DB.prepare("UPDATE orders SET status = 'rejected' WHERE id = ? AND status = 'pending'").bind(id).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "reject_failed" }, 500); }
    }
    // 即將到期清單：3 天內到期的月訂憑證（附買家資料，方便商家提醒續訂）
    if (path === "/api/admin/expiring" && req.method === "GET") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      const now = Math.floor(Date.now() / 1000);
      const rows = await env.DB.prepare(
        "SELECT c.code_prefix, c.buyer_name, c.contact, c.note, cr.expires_at FROM credentials cr JOIN codes c ON c.id = cr.code_id WHERE cr.type = 'subscription' AND cr.revoked = 0 AND cr.expires_at > 0 AND cr.expires_at < ? ORDER BY cr.expires_at ASC LIMIT 100")
        .bind(now + 3 * 86400).all();
      return json(req, { expiring: rows.results || [] });
    }
    if (path === "/api/admin/codes/revoke" && req.method === "POST") {
      try {
        const b = await req.json();
        // 支援 id 或密碼字串兩種撤銷方式
        let id = parseInt(b.id) || 0;
        if (!id && b.code) {
          const h = await sha256hex(normalizeCode(b.code));
          const row = await env.DB.prepare("SELECT id FROM codes WHERE code_hash = ?").bind(h).first();
          if (row) id = row.id;
        }
        if (!id) return json(req, { error: "not_found" }, 404);
        // 撤銷密碼本身＋所有由此密碼開通的憑證（已開通的立即失效）
        await env.DB.batch([
          env.DB.prepare("UPDATE codes SET status = 'revoked' WHERE id = ?").bind(id),
          env.DB.prepare("UPDATE credentials SET revoked = 1 WHERE code_id = ?").bind(id),
        ]);
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "revoke_failed" }, 500); }
    }

    /* ===== 收款設定（2026-10-11 LINE Pay Money）：公開給買家看的收款資訊 ===== */
    if (path === "/api/payinfo" && req.method === "GET") {
      const rows = await env.DB.prepare("SELECT k, v FROM settings").all();
      const s = {};
      for (const r of (rows.results || [])) s[r.k] = r.v;
      const trial = s.liunian_trial !== "0"; // 試用模式：不顯示收款資訊（收款設定本身不動）
      return json(req, {
        trial,
        bank: { enabled: !trial && s.pay_bank_enabled !== "0" && !!(s.bank_account || "").trim(), account: trial ? "" : (s.bank_account || "") },
        linepay: { enabled: !trial && s.pay_linepay_enabled === "1" && !!(s.linepay_code || "").trim(), code: trial ? "" : (s.linepay_code || ""), name: trial ? "" : (s.linepay_name || "") },
        // 2026-10-11 盲點1：人工審核預期管理文案，買家下單頁顯示，商家可在後台改
        verify_note: s.verify_note || "本服務採人工對帳，款項確認後約 30 分鐘內發送開通連結。每日審核時段 09:00–22:00，深夜付款將於隔日早晨依序處理，敬請見諒。"
      });
    }
    if (path === "/api/admin/settings" && req.method === "GET") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      const rows = await env.DB.prepare("SELECT k, v FROM settings").all();
      const s = {};
      for (const r of (rows.results || [])) s[r.k] = r.v;
      return json(req, { settings: s });
    }
    if (path === "/api/admin/settings" && req.method === "POST") {
      try {
        const b = await req.json();
        const allow = ["bank_account", "pay_bank_enabled", "pay_linepay_enabled", "linepay_code", "linepay_name", "verify_note", "liunian_trial"];
        const stmts = [];
        for (const k of allow) {
          if (b[k] === undefined) continue;
          const maxLen = k === "verify_note" ? 300 : 120;
          stmts.push(env.DB.prepare("INSERT INTO settings(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
            .bind(k, String(b[k]).slice(0, maxLen)));
        }
        if (stmts.length) await env.DB.batch(stmts);
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "save_failed" }, 500); }
    }

    /* ===== 轉帳下單（2026-10-11 驗證收款制）：買家填末五碼或 LINE 名稱，商家後台確認後發碼 ===== */
    if (path === "/api/order" && req.method === "POST") {
      try {
        const b = await req.json();
        const iph = await ipHash(req);
        const now = Math.floor(Date.now() / 1000);
        const cnt = await env.DB.prepare(
          "SELECT COUNT(*) c FROM orders WHERE ip_hash = ? AND created_at > ?").bind(iph, now - 600).first();
        if (cnt && cnt.c >= 5) return json(req, { error: "too_many" }, 429);
        const buyer_name = String(b.buyer_name || "").trim().slice(0, 40);
        const contact = String(b.contact || "").trim().slice(0, 60);
        const type = ["subscription", "liunian2027"].includes(b.type) ? b.type : "one_time";
        const pay_method = b.pay_method === "linepay" ? "linepay" : "bank";
        const last5 = String(b.last5 || "").replace(/\D/g, "").slice(0, 5);
        const pay_ref = String(b.pay_ref || "").trim().slice(0, 40);
        if (!buyer_name) return json(req, { error: "need_name" }, 400);
        if (!contact) return json(req, { error: "need_contact" }, 400);
        if (pay_method === "bank" && last5.length !== 5) return json(req, { error: "bad_last5" }, 400);
        if (pay_method === "linepay" && !pay_ref) return json(req, { error: "need_pay_ref" }, 400);
        const dup = await env.DB.prepare(
          "SELECT id FROM orders WHERE lower(contact) = lower(?) AND type = ? AND pay_method = ? AND last5 = ? AND pay_ref = ? AND status = 'pending' AND created_at > ? ORDER BY id DESC LIMIT 1")
          .bind(contact, type, pay_method, last5, pay_ref, now - 1800).first();
        if (dup) return json(req, { ok: true, order_no: dup.id, duplicate: true, message: "這筆訂單已收到，不用重複送出。" });
        const ins = await env.DB.prepare(
          "INSERT INTO orders(buyer_name, contact, type, pay_method, last5, pay_ref, status, ip_hash, created_at) VALUES(?, ?, ?, ?, ?, ?, 'pending', ?, ?)")
          .bind(buyer_name, contact, type, pay_method, last5, pay_ref, iph, now).run();
        if (type === "liunian2027") { try { await lnEnsureTables(env); await lnStat(env, "orders"); } catch {} }
        // 2026-10-11 盲點4：回傳訂單編號，買家轉帳備註填寫用，商家三重對帳（金額＋時間＋編號）
        return json(req, { ok: true, order_no: ins.meta.last_row_id });
      } catch (e) { return json(req, { error: "order_failed" }, 500); }
    }

/* ===== 2027 流年命書（2026-12-08） ===== */
async function lnEnsureTables(env) {
await env.DB.batch([
env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_reports(id TEXT PRIMARY KEY, cred_id INTEGER, birthday_hash TEXT, focus TEXT, content_json TEXT, created_at INTEGER)"),
env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_stats(day TEXT PRIMARY KEY, previews INTEGER DEFAULT 0, generates INTEGER DEFAULT 0, orders INTEGER DEFAULT 0)"),
env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_preview_ip(day TEXT, ip TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(day, ip))"),
env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_trial_ip(day TEXT, ip TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(day, ip))"),
]);
const sinfo = await env.DB.prepare("PRAGMA table_info(liunian_stats)").all();
if (!(sinfo.results || []).some(r => r.name === "trial_generates")) {
await env.DB.prepare("ALTER TABLE liunian_stats ADD COLUMN trial_generates INTEGER DEFAULT 0").run();
}
const rinfo = await env.DB.prepare("PRAGMA table_info(liunian_reports)").all();
if (!(rinfo.results || []).some(r => r.name === "idem_key")) {
await env.DB.prepare("ALTER TABLE liunian_reports ADD COLUMN idem_key TEXT").run();
}
await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_ln_reports_idem ON liunian_reports(idem_key) WHERE idem_key IS NOT NULL AND idem_key <> ''").run();
}
/* 免費試用模式（試用模式設定）：settings.liunian_trial 預設開啟；設 "0" 即恢復收費 */
async function lnTrialOn(env) {
try {
const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'liunian_trial'").first();
return !r || r.v !== "0";
} catch (e) { return true; }
}
/* 試用限流鍵：IPv6 完整展開 :: 後取 /64（同一戶隱私位址輪替不重置額度），IPv4 用完整位址 */
function normalizeIpv6Prefix64(ip) {
const clean = ip.split("%")[0].toLowerCase();
const [leftRaw, rightRaw] = clean.split("::");
const left = leftRaw ? leftRaw.split(":").filter(Boolean) : [];
const right = rightRaw ? rightRaw.split(":").filter(Boolean) : [];
const missing = Math.max(0, 8 - left.length - right.length);
const full = (clean.includes("::")
? [...left, ...Array(missing).fill("0"), ...right]
: left).slice(0, 8);
while (full.length < 4) full.push("0");
return full.slice(0, 4).map(h => parseInt(h || "0", 16).toString(16)).join(":") + "::/64";
}
async function trialIpKey(req) {
const fwd = req.headers.get("X-Forwarded-For") || "";
let ip = (req.headers.get("CF-Connecting-IP") || fwd.split(",")[0].trim() || "unknown").toLowerCase();
if (ip.includes(":")) ip = normalizeIpv6Prefix64(ip);
return (await sha256hex("yiwen-trial|" + ip)).slice(0, 32);
}
async function lnStat(env, col) {
const day = twDay();
await env.DB.prepare(`INSERT INTO liunian_stats(day, ${col}) VALUES(?, 1) ON CONFLICT(day) DO UPDATE SET ${col} = ${col} + 1`).bind(day).run();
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
const LN_FOCUS = { all: "整體", career: "事業", wealth: "財運", love: "感情", health: "健康"};
const LN_DOMAIN_LABEL = { career: "事業", wealth: "財運", love: "感情", health: "健康"};
async function lnAI(env, sys, user, maxTokens) {
const messages = [{ role: "system", content: sys}, { role: "user", content: user}];
let txt = await callAI(env, messages, null, maxTokens || 2000);
if (SIMP_RE.test(txt)) {
messages.push({ role: "user", content: "請將上述內容全部改寫為繁體中文（台灣用法），嚴禁簡體字，只輸出 JSON。"});
txt = await callAI(env, messages, null, maxTokens || 2000);
}
const parse = t => { const mm = t.match(/\{[\s\S]*\}/); return JSON.parse(mm? mm[0]: t);};
try { return parse(txt);} catch (e) {
messages.push({ role: "user", content: "上次輸出格式錯誤。請只輸出 JSON，不要有任何其他文字。"});
txt = await callAI(env, messages, null, maxTokens || 2000);
return parse(txt);
}
}
if (path === "/api/liunian/preview-log" && req.method === "POST") {
try {
await lnEnsureTables(env);
const iph = await ipHash(req); const day = twDay();
const row = await env.DB.prepare("SELECT n FROM liunian_preview_ip WHERE day =? AND ip =?").bind(day, iph).first();
if (!row || row.n < 20) {
await env.DB.prepare("INSERT INTO liunian_preview_ip(day, ip, n) VALUES(?,?, 1) ON CONFLICT(day, ip) DO UPDATE SET n = n + 1").bind(day, iph).run();
await lnStat(env, "previews");
}
return json(req, { ok: true});
} catch (e) { return json(req, { ok: true});}
}
if (path === "/api/liunian/waitlist" && req.method === "POST") {
try {
await lnEnsureTables(env);
await env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_waitlist(email TEXT PRIMARY KEY, created_at INTEGER)").run();
await env.DB.prepare("CREATE TABLE IF NOT EXISTS liunian_waitlist_ip(day TEXT, ip TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(day, ip))").run();
const body = await req.json().catch(() => ({}));
const email = String(body.email || "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return json(req, { error: "bad_email", message: "email 格式看起來不對，再檢查一下。" }, 400);
const iph = await ipHash(req); const day = twDay();
const row = await env.DB.prepare("SELECT n FROM liunian_waitlist_ip WHERE day = ? AND ip = ?").bind(day, iph).first();
if (row && row.n >= 5) return json(req, { error: "too_many", message: "今天登記次數太多了，明天再試。" }, 429);
await env.DB.prepare("INSERT INTO liunian_waitlist_ip(day, ip, n) VALUES(?, ?, 1) ON CONFLICT(day, ip) DO UPDATE SET n = n + 1").bind(day, iph).run();
const ins = await env.DB.prepare("INSERT OR IGNORE INTO liunian_waitlist(email, created_at) VALUES(?, ?)").bind(email, Date.now()).run();
return json(req, { ok: true, already: !ins.meta.changes });
} catch (e) { return json(req, { error: "waitlist_failed" }, 500); }
}
if (path === "/api/liunian/report" && req.method === "GET") {
try {
await lnEnsureTables(env);
const id = String(url.searchParams.get("id") || "").slice(0, 64);
if (!id) return json(req, { error: "not_found"}, 404);
const r = await env.DB.prepare("SELECT content_json FROM liunian_reports WHERE id =?").bind(id).first();
if (!r) return json(req, { error: "not_found"}, 404);
return json(req, { ok: true, report_id: id, content: JSON.parse(r.content_json)});
} catch (e) { return json(req, { error: "report_failed"}, 500);}
}
if (path === "/api/liunian/generate" && req.method === "POST") {
/* 原子預扣三路（付費憑證／贈友額度／試用 IP）＋冪等鍵（身分+生日 hash）：
   先查既有報告回同一份不重扣；預扣後 AI 失敗全回補。 */
let trialReserved = false, trialDay = "", trialKey = "";
let paidReserved = false, refLnReserved = false, guardReserved = false, guardIph = "";
let credRef = null, refCid = "";
const rollbackQuota = async () => {
if (trialReserved) { trialReserved = false; try { await env.DB.batch([
env.DB.prepare("UPDATE liunian_trial_ip SET n = MAX(0, n - 1) WHERE day = ? AND ip = ?").bind(trialDay, trialKey),
env.DB.prepare("UPDATE liunian_stats SET trial_generates = MAX(0, COALESCE(trial_generates, 0) - 1) WHERE day = ?").bind(trialDay),
]); } catch {} }
if (paidReserved && credRef) { paidReserved = false; try { await env.DB.prepare("UPDATE credentials SET uses_left = uses_left + 1 WHERE id = ?").bind(credRef.id).run(); } catch {} }
if (refLnReserved && refCid) { refLnReserved = false; try { await env.DB.prepare("UPDATE referrals SET ln_used = MAX(0, ln_used - 1) WHERE owner_cid = ?").bind(refCid).run(); } catch {} }
};
const rollbackTrial = async () => { // 相容舊呼叫點：額度＋aiGuard 一起回補
await rollbackQuota();
if (guardReserved) { guardReserved = false; await aiGuardRelease(env, guardIph, 4); }
};
try {
await lnEnsureTables(env);
const cred = await getCred(env, req); credRef = cred;
const paid = !!(cred && cred.type === "liunian2027");
let trialMode = false;
const b = await req.json();
const y = parseInt(b.y), m = parseInt(b.m), d = parseInt(b.d);
const focus = LN_FOCUS[b.focus]? b.focus: "all";
const titleName = String(b.name || "").trim().slice(0, 20);
const dt = new Date(Date.UTC(y, m - 1, d));
if (!(y >= 1900 && y <= 2026) || dt.getUTCFullYear()!== y || dt.getUTCMonth()!== m - 1 || dt.getUTCDate()!== d)
return json(req, { error: "bad_birthday"}, 400);
const C = lnCompute(y, m, d);
const T = b.texts || {};
const chk = (o, g) => o && o.n === g.n && o.name === g.name;
if (!chk(T.ming, C.ming) ||!chk(T.year, C.yearGua) ||!chk(T.zhi, C.zhiGua)) return json(req, { error: "gua_mismatch"}, 400);
const tMonths = Array.isArray(T.months)? T.months: [];
if (tMonths.length!== 12 || tMonths.some((t, i) =>!chk(t, C.months[i].g))) return json(req, { error: "gua_mismatch"}, 400);
const iph = await ipHash(req); guardIph = iph;
const cidF = clientIdField(b.client_id);
if (cidF.bad) return json(req, { error: "bad_client_id"}, 400);
refCid = cidF.cid || "";
trialKey = await trialIpKey(req);
const bhash = await sha256hex(`ln|${y}-${m}-${d}`);
const ownerKey = paid ? "cred:" + cred.code_id : refCid ? "cid:" + refCid : "ip:" + trialKey;
const idemKey = await sha256hex("ln-idem|" + ownerKey + "|" + bhash);
b._idemKey = idemKey; b._bhash = bhash;
// 冪等：同身分同生日已生成過 → 回同一份，不重扣任何額度
const idemExist = await env.DB.prepare("SELECT id, content_json FROM liunian_reports WHERE idem_key = ?").bind(idemKey).first();
if (idemExist) return json(req, { ok: true, report_id: idemExist.id, content: JSON.parse(idemExist.content_json), reused: true});
/* 併發同冪等鍵：先到者可能在預扣後才寫入報告，後到者預扣/額度失敗時
   先再查一次既有報告，有就回 reused 同份（並回補本次預扣），不要誤回 402/429 */
const quotaFail = async (payload, status) => {
let ex = null;
try { ex = await env.DB.prepare("SELECT id, content_json FROM liunian_reports WHERE idem_key = ?").bind(idemKey).first(); } catch {}
await rollbackTrial();
return ex ? json(req, { ok: true, report_id: ex.id, content: JSON.parse(ex.content_json), reused: true})
: json(req, payload, status);
};
if (paid) {
const exist = await env.DB.prepare(
"SELECT r.id, r.content_json FROM liunian_reports r JOIN credentials c ON c.id = r.cred_id WHERE c.code_id =? ORDER BY r.created_at ASC LIMIT 1")
.bind(cred.code_id).first();
if (exist) return json(req, { ok: true, report_id: exist.id, content: JSON.parse(exist.content_json), reused: true});
}
const devMode = await isDev(req);
guardReserved = await aiGuardReserve(env, iph, 4, devMode);
if (!guardReserved) return quotaFail({ error: "busy", message: "現在問的人比較多，請稍後再試。"}, 429);
const reserveRefLn = async () => {
if (!refCid) return false;
await refGetOrCreate(env, req, refCid);
const rr = await env.DB.prepare(
"UPDATE referrals SET ln_used = ln_used + 1 WHERE owner_cid = ? AND ln_used < CASE WHEN permanent = 1 THEN MAX(5, ln_quota) ELSE ln_quota END")
.bind(refCid).run();
if (rr.meta.changes) { refLnReserved = true; return true; }
return false;
};
if (devMode) {
// 開發者不限：不扣付費憑證/贈友額度/試用名額（aiGuard 全站天花板已預扣）
} else if (paid) {
const pr = await env.DB.prepare("UPDATE credentials SET uses_left = uses_left - 1, last_used_at = ? WHERE id = ? AND uses_left > 0")
.bind(Math.floor(Date.now() / 1000), cred.id).run();
if (!pr.meta.changes) { return quotaFail({ error: "quota_exhausted", message: "這組命書憑證已使用過，無法再生成一份。"}, 402); }
paidReserved = true;
} else if (!(await lnTrialOn(env))) {
if (!(await reserveRefLn())) { return quotaFail({ error: "need_liunian_cred", message: "命書需要付費憑證，或贈友一卦解鎖的命書額度。"}, 402); }
} else {
trialMode = true;
trialDay = twDay();
// 原子預扣：先佔額度再跑 AI，杜絕併發繞過；失敗時 rollbackTrial() 自動回補
await env.DB.batch([
env.DB.prepare("INSERT OR IGNORE INTO liunian_stats(day, trial_generates) VALUES(?, 0)").bind(trialDay),
env.DB.prepare("INSERT OR IGNORE INTO liunian_trial_ip(day, ip, n) VALUES(?, ?, 0)").bind(trialDay, trialKey),
]);
const gRes = await env.DB.prepare(
"UPDATE liunian_stats SET trial_generates = COALESCE(trial_generates, 0) + 1 WHERE day = ? AND COALESCE(trial_generates, 0) < 200")
.bind(trialDay).run();
if (!gRes.meta.changes) { return quotaFail({ error: "trial_global_limit", message: "今天的免費試用名額已滿，明天再來，或等正式開賣後購買。"}, 429); }
const ipRes = await env.DB.prepare(
"UPDATE liunian_trial_ip SET n = n + 1 WHERE day = ? AND ip = ? AND n < 3")
.bind(trialDay, trialKey).run();
if (!ipRes.meta.changes) {
await env.DB.prepare("UPDATE liunian_stats SET trial_generates = MAX(0, COALESCE(trial_generates, 0) - 1) WHERE day = ?").bind(trialDay).run();
// 試用同網路額度滿：有贈友命書額度就改用贈友額度，不擋人
if (await reserveRefLn()) { trialMode = false; }
else { return quotaFail({ error: "trial_limit", message: "今天的免費試用次數已用完（同網路每日限 3 份），明天再來，或等正式開賣後購買。"}, 429); }
} else {
trialReserved = true;
}
}
const bh = s => String(s || "").slice(0, 200);
const moving = (Array.isArray(T.moving)? T.moving: []).slice(0, 3)
.map(x => ({ label: String(x.label || "").slice(0, 6), text: String(x.text || "").slice(0, 120)}));
const SYS_LN = "你是「易問」的命書撰寫者，精通《周易》。你為讀者撰寫 2027 流年易經命書，用台灣繁體中文、白話但典雅的語氣。鐵律：只輸出 JSON；只能引用本次 user 訊息中以「」標示的經文原文（卦辭／爻辭／白話），引用必須一字不差，絕不杜撰經文或把 A 卦爻辭安到 B 卦；不可鐵口直斷吉凶禍福，不可給醫療、法律、投資買賣點等專業建議，語氣是參謀不是神明；分數是本站運勢指標，解讀時以「節奏與提醒」看待，不宣稱命定；全文繁體中文（台灣用法），嚴禁簡體字。";
const jw = (g, t) => `第${g.n}卦 ${g.name}，卦辭「${g.guaci}」，白話「${bh(t && t.baihua)}」`;
const mvTxt = moving.length? moving.map(x => `${x.label}：「${x.text}」`).join("；"): "無變爻";
const domTxt = C.domains.map(x => `${LN_DOMAIN_LABEL[x.key]} ${x.score} 分`).join("、");
const part1 = await lnAI(env, SYS_LN,
`\n命卦：${jw(C.ming, T.ming)}\n2027 流年卦：${jw(C.yearGua, T.year)}\n流年變爻：${mvTxt}\n之卦：${jw(C.zhiGua, T.zhi)}\n讀者 2027 年 ${C.age} 歲，最關心面向：${LN_FOCUS[focus]}。全年運勢指標 ${C.yearScore} 分；四面向指標：${domTxt}。\n字數是硬性要求：ming_text 必須寫滿 260–340 字（不得少於 260 字），year_text 必須寫滿 360–440 字（不得少於 360 字），每個面向必須寫滿 180–240 字（不得少於 180 字）。寫太短視為不合格，請展開來寫：多談具體處境、節奏轉折與可執行的提醒。\n請輸出 JSON：{"ming_text":"命卦人物 260-340 字：命卦格局、性格底色、處事傾向","year_text":"2027 總論 360-440 字：流年卦大勢、與命卦的互動、變爻與之卦的走向（無變爻則談守成節奏）","domains":{"career":"事業 180-240 字","wealth":"財運 180-240 字（只談節奏與習慣，不給投資建議）","love":"感情 180-240 字","health":"健康 180-240 字（只談作息與身心節奏，不做醫療判斷）"}}`, 3400);
const monthUser = list => list.map(i => {
const mo = C.months[i];
return `${mo.month} 月：第${mo.g.n}卦 ${mo.g.name}，卦辭「${mo.g.guaci}」，白話「${bh(tMonths[i].baihua)}」，運勢指標 ${mo.score} 分`;
}).join("\n");
const monthFmt = list => `字數是硬性要求：每個月的 text 必須寫滿 110–140 字（不得少於 110 字），請展開來寫這個月的處境、節奏與一個具體提醒，不要只寫一兩句。請輸出 JSON：{"months":[${list.map(i => `{"month":${C.months[i].month},"text":"110-140 字：這個月的處境與節奏","yi":"宜：一項具體小事（10 字內）","ji":"忌：一項具體小事（10 字內）"}`).join(",")}]}`;
const part2 = await lnAI(env, SYS_LN, `\n${monthUser([0,1,2,3])}\n${monthFmt([0,1,2,3])}`, 2400);
const part3 = await lnAI(env, SYS_LN, `\n${monthUser([4,5,6,7])}\n${monthFmt([4,5,6,7])}`, 2400);
const part3b = await lnAI(env, SYS_LN, `\n${monthUser([8,9,10,11])}\n${monthFmt([8,9,10,11])}`, 2400);
const sorted = [...C.months].sort((a, b) => b.score - a.score);
const keyMonths = [sorted[0], sorted[1], sorted[11]];
const part4 = await lnAI(env, SYS_LN,
`讀者 2027 年關鍵月份（依運勢指標）：高點 ${sorted[0].month} 月（${sorted[0].g.name}卦，${sorted[0].score} 分）、${sorted[1].month} 月（${sorted[1].g.name}卦，${sorted[1].score} 分）；低點 ${sorted[11].month} 月（${sorted[11].g.name}卦，${sorted[11].score} 分）。最關心面向：${LN_FOCUS[focus]}。\n請輸出 JSON：{"actions":[{"month":${sorted[0].month},"title":"行動標題 12 字內","text":"120-160 字：這個高點月具體怎麼做"},{"month":${sorted[1].month},"title":"行動標題 12 字內","text":"120-160 字"},{"month":${sorted[11].month},"title":"行動標題 12 字內","text":"120-160 字：低點月如何守、如何調整"}],"closing":"一句年度提醒（30 字內）"}`, 1800);
const mText = {};
for (const p of [part2, part3, part3b]) for (const x of (p.months || [])) mText[x.month] = x;
if (!part1.ming_text ||!part1.year_text || C.months.some(mo =>!mText[mo.month] ||!mText[mo.month].text)) {
return quotaFail({ error: "ai_incomplete"}, 502);
}
// 字數檢核：太短的段落定向重寫一次（只換更長的版本）
const shortMonths = C.months.filter(mo => String(mText[mo.month].text).length < 70).map(mo => mo.month - 1);
if (shortMonths.length) {
try {
const redo = await lnAI(env, SYS_LN, `\n${monthUser(shortMonths)}\n${monthFmt(shortMonths)}`, 2200);
for (const x of (redo.months || [])) if (x.text && String(x.text).length > String(mText[x.month].text).length) mText[x.month] = x;
} catch (e) {}
}
if (String(part1.ming_text).length < 180 || String(part1.year_text).length < 260) {
try {
const redo1 = await lnAI(env, SYS_LN,
`\n命卦：${jw(C.ming, T.ming)}\n2027 流年卦：${jw(C.yearGua, T.year)}\n流年變爻：${mvTxt}\n之卦：${jw(C.zhiGua, T.zhi)}\n讀者 2027 年 ${C.age} 歲，最關心面向：${LN_FOCUS[focus]}。全年運勢指標 ${C.yearScore} 分。\n字數是硬性要求：ming_text 必須寫滿 220–320 字，year_text 必須寫滿 320–420 字，請展開來寫、不要寫短。\n請輸出 JSON：{"ming_text":"命卦人物 220-320 字","year_text":"2027 總論 320-420 字"}`, 2400);
if (redo1.ming_text && String(redo1.ming_text).length > String(part1.ming_text).length) part1.ming_text = redo1.ming_text;
if (redo1.year_text && String(redo1.year_text).length > String(part1.year_text).length) part1.year_text = redo1.year_text;
} catch (e) {}
}
// 引文校正：AI 引用的「」段若與提供經文僅標點差異，換回逐字原文；對不上的引號拿掉，不冒充原文
const lnProvided = [C.ming.guaci, C.yearGua.guaci, C.zhiGua.guaci, bh(T.ming.baihua), bh(T.year.baihua), bh(T.zhi.baihua),
...C.months.map(mo => mo.g.guaci), ...tMonths.map(t => bh(t.baihua)), ...moving.map(x => x.text)].filter(Boolean);
const lnNorm = s => { let n = "", map = []; for (let i = 0; i < s.length; i++) { if (!/[，。：；、！？·\s「」『』（）()．.]/.test(s[i])) { n += s[i]; map.push(i); } } return { n, map }; };
const lnProvN = lnProvided.map(p => ({ p, ...lnNorm(p) }));
const fixQ = s => String(s || "").replace(/「([^」]{4,80})」/g, (m0, q) => {
const qn = lnNorm(q).n; if (qn.length < 4) return m0;
for (const pv of lnProvN) { const ix = pv.n.indexOf(qn); if (ix >= 0) return "「" + pv.p.slice(pv.map[ix], pv.map[ix + qn.length - 1] + 1) + "」"; }
return q;
});
const content = {
version: 1, year: 2027, title_name: titleName, focus, age: C.age,
ming: { n: C.ming.n, name: C.ming.name, guaci: C.ming.guaci, baihua: bh(T.ming.baihua), text: fixQ(String(part1.ming_text)).replace(/^命卦人物[：:]\s*/, "").slice(0, 1200)},
year_gua: { n: C.yearGua.n, name: C.yearGua.name, guaci: C.yearGua.guaci, baihua: bh(T.year.baihua), score: C.yearScore, text: fixQ(String(part1.year_text)).replace(/^2027\s*年?總論[：:]\s*/, "").slice(0, 1600)},
zhi_gua: { n: C.zhiGua.n, name: C.zhiGua.name, guaci: C.zhiGua.guaci},
moving,
domains: C.domains.map(x => ({ key: x.key, label: LN_DOMAIN_LABEL[x.key], score: x.score, text: fixQ(String((part1.domains || {})[x.key] || "")).slice(0, 900)})),
months: C.months.map((mo, i) => ({ month: mo.month, n: mo.g.n, name: mo.g.name, guaci: mo.g.guaci, baihua: bh(tMonths[i].baihua), score: mo.score, text: fixQ(String(mText[mo.month].text)).slice(0, 600), yi: fixQ(String(mText[mo.month].yi || "")).replace(/^宜[：:]?\s*/, "").slice(0, 40), ji: fixQ(String(mText[mo.month].ji || "")).replace(/^忌[：:]?\s*/, "").slice(0, 40)})),
actions: (part4.actions || []).slice(0, 3).map(a => ({ month: parseInt(a.month) || 0, title: fixQ(String(a.title || "")).slice(0, 40), text: fixQ(String(a.text || "")).slice(0, 700)})),
closing: fixQ(String(part4.closing || "")).slice(0, 120),
generated_at: Math.floor(Date.now() / 1000),
};
const reportId = crypto.randomUUID();
try {
await env.DB.prepare("INSERT INTO liunian_reports(id, cred_id, birthday_hash, focus, content_json, created_at, idem_key) VALUES(?,?,?,?,?,?,?)")
.bind(reportId, paid ? cred.id : 0, b._bhash, focus, JSON.stringify(content), Math.floor(Date.now() / 1000), b._idemKey).run();
} catch (e) {
// 併發同冪等鍵：另一份已先寫入 → 回補本次額度（AI 已跑，aiGuard 不回補），回既有那份
const exist2 = await env.DB.prepare("SELECT id, content_json FROM liunian_reports WHERE idem_key = ?").bind(b._idemKey).first();
if (!exist2) throw e;
await rollbackQuota();
return json(req, { ok: true, report_id: exist2.id, content: JSON.parse(exist2.content_json), reused: true});
}
trialReserved = false; paidReserved = false; refLnReserved = false; guardReserved = false;
await lnStat(env, "generates");
return json(req, { ok: true, report_id: reportId, content, trial: trialMode});
} catch (e) {
await rollbackTrial();
return json(req, { error: "generate_failed", detail: String(e && e.message || e).slice(0, 200)}, 500);
}
}

    /* ===== 綠界回調（server notify） ===== */
    if (path === "/api/ecpay/return" && req.method === "POST") {
      const form = await req.formData();
      const p = {};
      for (const [k, v] of form.entries()) p[k] = String(v);
      const mac = await ecpayCheckMac(p, env.ECPAY_HASH_KEY, env.ECPAY_HASH_IV);
      if (mac !== p.CheckMacValue) return new Response("0|CheckMacValue error");
      const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(p.MerchantTradeNo).first();
      if (!order) return new Response("0|order not found");
      if (p.RtnCode === "1" && order.status !== "paid") {
        const now = Math.floor(Date.now() / 1000);
        await env.DB.prepare("UPDATE orders SET status = 'paid', trade_no = ?, paid_at = ? WHERE id = ?")
          .bind(p.TradeNo || "", now, order.id).run();
        await getEntitlement(env, order.user_id);
        if (order.plan === "single") {
          await env.DB.prepare("UPDATE entitlements SET credits = credits + 10 WHERE user_id = ?").bind(order.user_id).run();
        } else {
          const e = await getEntitlement(env, order.user_id);
          const base = Math.max(e.expires_at || 0, now);
          await env.DB.prepare("UPDATE entitlements SET plan = 'monthly', expires_at = ? WHERE user_id = ?")
            .bind(base + 31 * 86400, order.user_id).run();
        }
      }
      return new Response("1|OK");
    }

    /* ===== AI 端點共用日限閘門：缺 client_id 以 IP hash 計（舊快取頁不繞過） ===== */
    async function dailyGate(env, req, rawCid, feature, iph) {
      // 有帶 client_id 但型別錯/超長/ip: 冒用 → 400（不截斷碰撞、不冒充系統身分）；
      // 完全沒帶（舊快取頁）才走 IP 身分
      if (clientIdField(rawCid).bad)
        return { ok: false, resp: json(req, { error: "bad_client_id", message: "裝置識別格式不對，請重新整理頁面再試。" }, 400) };
      const { cid, isIp } = effectiveCid(rawCid, iph);
      if (await isDev(req)) {
        // 開發者不限次：不預扣日額度；cid 加 dev: 前綴讓回補/引薦結算自然不作用在真帳上
        return { ok: true, cid: "dev:" + cid, isIp, dev: true,
          status: { dev: true, is_pro: true, permanent: false, daily_limit: 9999, daily_used: 0, daily_left: 9999, share_bonus_claimed: false, ln_left: 9999, valid_count: 0 } };
      }
      const rq = await refCheckDailyQuota(env, req, cid, feature);
      if (!rq.ok) return { ok: false, resp: json(req, { error: rq.error, message: rq.message, ref_status: rq.status }, 402) };
      if (!rq.status) return { ok: false, resp: json(req, { error: "busy", message: "系統忙碌，請稍後再試。" }, 429) };
      const reserved = await refReserveDaily(env, cid, rq.status.daily_limit);
      if (!reserved) return { ok: false, resp: json(req, { error: "daily_quota_exhausted", message: dailyMsg(rq.status), ref_status: rq.status }, 402) };
      return { ok: true, cid, isIp, status: rq.status };
    }
    const acc402 = (req, acc) => json(req, { error: acc.reason || "quota_exhausted", message: "你的解卦額度已用完。" }, 402);
    const busy429 = (req) => json(req, { error: "busy", message: "現在問的人比較多，請稍後再試。" }, 429);

    /* ===== 單爻求籤短解 ===== */
    if (path === "/divine/yao" && req.method === "POST") {
      let gate = null, guardReserved = false, acc = null;
      try {
        const b = await req.json();
        const guaN = parseInt(b.guaN) || 0;
        const guaName = sCap(b.guaName, 6), yaoLabel = sCap(b.yaoLabel, 10), yaoText = sCap(b.yaoText, 200);
        if (guaInvalid({ n: guaN, name: guaName }) || !yaoText.trim()) return json(req, { error: "gua_mismatch" }, 400);
        acc = await checkAccess(env, req);
        if (!acc.ok) return acc402(req, acc);
        gate = await dailyGate(env, req, b.client_id, "divine", acc.iph);
        if (!gate.ok) return gate.resp;
        guardReserved = await aiGuardReserve(env, acc.iph, 1, !!(acc && acc.dev));
        if (!guardReserved) { await refReleaseDaily(env, gate.cid); gate = null; return busy429(req); }
        const messages = [
          { role: "system", content: langSys("你是「易問」的解籤人，精通《周易》爻辭。你用台灣繁體中文、白話但典雅的語氣，針對抽到的爻給 2-4 句籤語短解：先點出這一爻在說什麼處境，再給一句今天可用的提醒；另外給一個 7 天內可以完成的小行動（微行動），具體、不用花大錢、一句話。引用爻辭時必須與 user 提供的原文一字不差，絕對不准杜撰或改寫爻辭。不可鐵口直斷吉凶禍福，不可給醫療、法律、投資買賣點等專業建議。只輸出 JSON：{\"answer\":\"籤語短解\",\"action\":\"7 天微行動一句話（20 字內）\"}，不要其他文字。全文一律繁體中文（台灣用法），嚴禁簡體字。", b.lang) },
          { role: "user", content: `第${guaN}卦${guaName}・${yaoLabel}：「${yaoText}」\n請給籤語短解與 7 天微行動。` },
        ];
        let txt = await callAI(env, messages);
        if (b.lang !== "en" && SIMP_RE.test(txt)) {
          messages.push({ role: "user", content: "請將上述內容全部改寫為繁體中文（台灣用法），嚴禁簡體字，只輸出 JSON。" });
          txt = await callAI(env, messages);
        }
        let answer = txt, action = "";
        const mm = txt.match(/\{[\s\S]*\}/);
        if (mm) { try { const j = JSON.parse(mm[0]); if (j.answer) { answer = String(j.answer); action = String(j.action || "").slice(0, 60); } } catch {} }
        await afterAI(env, acc);
        return json(req, { answer: answer.slice(0, 600), action });
      } catch (e) {
        if (gate) await refReleaseDaily(env, gate.cid);
        if (guardReserved && acc) await aiGuardRelease(env, acc.iph, 1);
        return json(req, { error: "divine_failed" }, 500);
      }
    }

    /* ===== 追問 ===== */
    if (path === "/divine/follow" && req.method === "POST") {
      let gate = null, guardReserved = false, acc = null, roundReserved = null;
      try {
        const b = await req.json();
        const benGua = capGua(b.benGua), zhiGua = capGua(b.zhiGua);
        if (guaInvalid(benGua) || guaInvalid(zhiGua)) return json(req, { error: "gua_mismatch" }, 400);
        const question = sCap(b.question, 500), followQ = sCap(b.follow, 500).trim();
        const prev = sCap(b.prev, 1000), topicTxt = sCap(b.topic, 20);
        if (!followQ) return json(req, { error: "bad_request", message: "追問內容是空的。" }, 400);
        /* 追問輪次後端驗證：history 須 user/assistant 交替、每則長度合理；
           前端另帶 hist_id 時改以伺服器計數為準（不信 history.length） */
        const rawHist = Array.isArray(b.history) ? b.history : [];
        if (rawHist.length > 40) return json(req, { error: "bad_history" }, 400);
        const histArr = [];
        for (let i = 0; i < rawHist.length; i++) {
          const h = rawHist[i] || {};
          const role = h.role === "user" ? "user" : h.role === "assistant" ? "assistant" : null;
          const text = String(h.text || "");
          if (!role || role !== (i % 2 === 0 ? "user" : "assistant") || !text.trim() || text.length > 2000)
            return json(req, { error: "bad_history", message: "追問紀錄格式不對，請重新整理頁面再試。" }, 400);
          histArr.push({ role, text: text.slice(0, 800) });
        }
        const priorRounds = histArr.filter(h => h.role === "user").length;
        acc = await checkAccess(env, req);
        if (!acc.ok) return acc402(req, acc);
        gate = await dailyGate(env, req, b.client_id, "follow", acc.iph);
        if (!gate.ok) return gate.resp;
        const isPro = !!(gate.status && gate.status.is_pro);
        const histId = sCap(b.hist_id, 64).trim();
        if (histId) {
          await env.DB.prepare("CREATE TABLE IF NOT EXISTS follow_rounds(cid TEXT, hist_id TEXT, rounds INTEGER DEFAULT 0, updated_at INTEGER, PRIMARY KEY(cid, hist_id))").run();
          await env.DB.prepare("INSERT OR IGNORE INTO follow_rounds(cid, hist_id, rounds, updated_at) VALUES(?, ?, 0, ?)").bind(gate.cid, histId, Math.floor(Date.now() / 1000)).run();
          const limit = gate.dev ? 9999 : (isPro ? 20 : 1);
          const rr = await env.DB.prepare("UPDATE follow_rounds SET rounds = rounds + 1, updated_at = ? WHERE cid = ? AND hist_id = ? AND rounds < ?")
            .bind(Math.floor(Date.now() / 1000), gate.cid, histId, limit).run();
          if (!rr.meta.changes) {
            await refReleaseDaily(env, gate.cid);
            return isPro
              ? json(req, { error: "follow_limit", message: "這一卦追問已達 20 輪，建議重新起一卦看新局。" }, 402)
              : json(req, { error: "need_pro_follow", message: "基本版每卦可追問 1 輪。贈友一卦邀 1 位朋友完成首卦，雙方立刻解鎖無限追問 7 天！", ref_status: gate.status }, 402);
          }
          roundReserved = { cid: gate.cid, histId };
        } else if (!isPro) {
          // 基本版必須帶 hist_id 以伺服器計數放行 1 輪；不帶 hist_id 竄改 history
          // 就能無限繞過，一律視為已用輪次擋下（前端正常流程有帶 hist_id）
          await refReleaseDaily(env, gate.cid);
          return json(req, { error: "need_pro_follow", message: "基本版每卦可追問 1 輪。贈友一卦邀 1 位朋友完成首卦，雙方立刻解鎖無限追問 7 天！", ref_status: gate.status }, 402);
        } else if (!gate.dev && priorRounds >= 20) {
          await refReleaseDaily(env, gate.cid);
          return json(req, { error: "follow_limit", message: "這一卦追問已達 20 輪，建議重新起一卦看新局。" }, 402);
        }
        guardReserved = await aiGuardReserve(env, acc.iph, 1, !!(acc && acc.dev));
        if (!guardReserved) {
          await refReleaseDaily(env, gate.cid); gate = null;
          if (roundReserved) { try { await env.DB.prepare("UPDATE follow_rounds SET rounds = MAX(0, rounds - 1) WHERE cid = ? AND hist_id = ?").bind(roundReserved.cid, roundReserved.histId).run(); } catch {} roundReserved = null; }
          return busy429(req);
        }
        const hist = histArr.slice(-6).map(h => (h.role === "user" ? "問" : "答") + "：" + h.text).join("\n");
        const topic = topicTxt ? `\n問事領域：${topicTxt}` : "";
        // 追問接地：把本次經文原文注入 prompt，模型只能引用這些原文
        const jw = (g) => `第${g.n}卦 ${g.name}，卦辭「${g.guaci || ""}」，白話「${g.baihua || ""}」`;
        const mvTxt = capMoving(b.moving).map(m =>
          `變爻${m.label}：本卦「${m.ben}」→之卦${m.zhiLabel}「${m.zhi}」`).join("；") || "無變爻";
        const jingwen = `【本次經文（只能引用以下原文）】\n本卦：${jw(benGua)}\n${mvTxt}\n之卦：${jw(zhiGua)}`;
        const messages = [
          { role: "system", content: langSys("你是「易問」的解卦師，精通《周易》。針對使用者的追問，用台灣繁體中文、白話但典雅的語氣回答（2-5句），緊扣原本的卦象與先前的解卦，不要重複整段解卦內容。回答只能引用【本次經文】中提供的經文原文；未提供的爻辭一律不引用、不杜撰、不編造出處；引用爻辭時必須與原文一字不差。不可鐵口直斷吉凶禍福，不可給醫療、法律、投資買賣點等專業建議。只輸出回答文字，不要輸出 JSON。全文一律繁體中文（台灣用法），嚴禁簡體字。", b.lang) },
          { role: "user", content: `${jingwen}\n原問事：${question}${topic}\n先前建議：${prev}${hist ? "\n先前追問：\n" + hist : ""}\n本次追問：${followQ}` },
        ];
        let txt = await callAI(env, messages, null, null, false);
        if (b.lang !== "en" && SIMP_RE.test(txt)) {
          messages.push({ role: "user", content: "請將上述內容全部改寫為繁體中文（台灣用法），嚴禁簡體字。" });
          txt = await callAI(env, messages, null, null, false);
        }
        await afterAI(env, acc);
        return json(req, { answer: txt.slice(0, 1500) });
      } catch (e) {
        if (gate) await refReleaseDaily(env, gate.cid);
        if (guardReserved && acc) await aiGuardRelease(env, acc.iph, 1);
        if (roundReserved) { try { await env.DB.prepare("UPDATE follow_rounds SET rounds = MAX(0, rounds - 1) WHERE cid = ? AND hist_id = ?").bind(roundReserved.cid, roundReserved.histId).run(); } catch {} }
        return json(req, { error: "divine_failed" }, 500);
      }
    }

    /* ===== 釐清式解卦：AI 先問關鍵問題（aiGuard 預扣計次；被擋回 clarify_unavailable，前端直接解卦） ===== */
    if (path === "/divine/clarify" && req.method === "POST") {
      let guardReserved = false, iph = null;
      try {
        const b = await req.json();
        const question = sCap(b.question, 500);
        // 明顯具體的問題（夠長）直接跳過，不浪費一次 AI 判斷
        if (question.trim().length >= 15) return json(req, { questions: [] });
        const benGua = capGua(b.benGua), zhiGua = capGua(b.zhiGua);
        if (guaInvalid(benGua) || guaInvalid(zhiGua))
          return json(req, { questions: [], error: "clarify_unavailable" }, 400);
        iph = await ipHash(req);
        guardReserved = await aiGuardReserve(env, iph, 1, await isDev(req));
        if (!guardReserved) return json(req, { questions: [], error: "clarify_unavailable", message: "現在問的人比較多，先直接為你解卦。" }, 429);
        const messages = [
          { role: "system", content: langSys("你是「易問」的解卦師。用戶剛起了一卦，準備請你解卦。你先判斷他的問題是否具體到可以準確解卦。\n- 若問題含糊籠統（如「幫我看看」「最近怎麼樣」「問事業」但沒說情境），回傳 1-2 個最關鍵的釐清問題（繁體中文、口語、每個不超過 30 字），幫你解得更準。\n- 若問題已有明確的人、事或抉擇點（例如已說出選項、數字、時間），一律回傳空陣列，直接解卦，不要多問。寧可少問，不可擾民。\n只輸出 JSON：{\"questions\": [\"問題1\", \"問題2\"]}，不要其他文字。全文繁體中文（台灣用法），嚴禁簡體字。", b.lang) },
          { role: "user", content: `問事：${question}${b.topic ? "\n領域：" + sCap(b.topic, 20) : ""}\n本卦：第${benGua.n}卦 ${benGua.name}；之卦：第${zhiGua.n}卦 ${zhiGua.name}` },
        ];
        let txt = await callAI(env, messages, null, 300);
        const m = txt.match(/\{[\s\S]*\}/);
        let out = { questions: [] };
        if (m) { try { const j = JSON.parse(m[0]); if (Array.isArray(j.questions)) out.questions = j.questions.slice(0, 2).map(q => sCap(q, 60)); } catch {} }
        return json(req, out);
      } catch (e) {
        if (guardReserved && iph) await aiGuardRelease(env, iph, 1);
        return json(req, { questions: [], error: "clarify_unavailable" }, 502);
      }
    }

    /* ===== AI 解卦 ===== */
    if (path === "/divine" && req.method === "POST") {
      let gate = null, guardReserved = false, acc = null;
      try {
        const b = await req.json();
        const benGua = capGua(b.benGua), zhiGua = capGua(b.zhiGua);
        if (guaInvalid(benGua) || guaInvalid(zhiGua)) return json(req, { error: "gua_mismatch" }, 400);
        const question = sCap(b.question, 500), topicTxt = sCap(b.topic, 20);
        acc = await checkAccess(env, req);
        if (!acc.ok) return acc402(req, acc);
        gate = await dailyGate(env, req, b.client_id, "divine", acc.iph);
        if (!gate.ok) return gate.resp;
        guardReserved = await aiGuardReserve(env, acc.iph, 1, !!(acc && acc.dev));
        if (!guardReserved) { await refReleaseDaily(env, gate.cid); gate = null; return busy429(req); }
        const moving = capMoving(b.moving).map(m =>
          `變爻${m.label}：本卦「${m.ben}」→之卦${m.zhiLabel}「${m.zhi}」`).join("；") || "無變爻";
        const topic = topicTxt ? `\n問事領域：${topicTxt}（請多從該領域角度切入）` : "";
        const clarifyTxt = (Array.isArray(b.clarify) ? b.clarify : []).slice(0, 2)
          .filter(c => c && c.a && String(c.a).trim())
          .map(c => `問：${sCap(c.q, 100)}\n答：${sCap(c.a, 300)}`).join("\n");
        // 卦象複現雷達：前端挑 1 筆最相關歷史摘要（同卦優先），只帶摘要進 prompt
        let radarTxt = "";
        const hs = b.histSummary;
        if (hs && typeof hs === "object" && hs.ben) {
          const days = Math.max(0, Math.min(3650, parseInt(hs.daysAgo) || 0));
          radarTxt = `\n【卦史對照】${days} 天前，他問「${String(hs.q || "").slice(0, 60)}」${hs.topic ? `（領域：${String(hs.topic).slice(0, 12)}）` : ""}，得第${parseInt(hs.benN) || ""}卦 ${String(hs.ben).slice(0, 6)}${hs.zhi ? `→${String(hs.zhi).slice(0, 6)}` : ""}。${hs.outcome ? `後來他回報：${String(hs.outcome).slice(0, 20)}${hs.note ? `，心得「${String(hs.note).slice(0, 60)}」` : ""}。` : "尚未回報後續。"}`;
        }
        const user = `問事：${question}${topic}\n本卦：第${benGua.n}卦 ${benGua.name}，卦辭「${benGua.guaci}」，白話「${benGua.baihua}」\n${moving}\n之卦：第${zhiGua.n}卦 ${zhiGua.name}，卦辭「${zhiGua.guaci}」，白話「${zhiGua.baihua}」${clarifyTxt ? "\n解卦師先釐清：\n" + clarifyTxt + "\n（請將以上問答納入解卦，解得更貼近他的真實處境）" : ""}${radarTxt}\n請依以上起卦結果解卦，只輸出 JSON。`;
        const messages = [
          { role: "system", content: langSys(SYS, b.lang) },
          { role: "user", content: user },
        ];
        let txt = await callAI(env, messages);
        if (b.lang !== "en" && SIMP_RE.test(txt)) {
          messages.push({ role: "user", content: "請將上述內容全部改寫為繁體中文（台灣用法），嚴禁簡體字，只輸出 JSON。" });
          txt = await callAI(env, messages);
        }
        const m = txt.match(/\{[\s\S]*\}/);
        if (m) txt = m[0];
        const norm = (o) => {
          for (const k of ["xiankuang", "bianhua", "jianyi", "tixing"])
            if (typeof o[k] !== "string") o[k] = "";
          return o;
        };
        let out = norm(JSON.parse(txt));
        if (!out.xiankuang) {
          // AI 回了畸形 JSON，重試一次並強制格式
          messages.push({ role: "user", content: "上次輸出格式錯誤。請只輸出 JSON，不要有任何其他文字，格式：{\"xiankuang\":\"...\",\"bianhua\":\"...\",\"jianyi\":\"...\",\"tixing\":\"...\"}，有問事領域時再加 \"sanzhi\" 物件。" });
          txt = await callAI(env, messages);
          const m2 = txt.match(/\{[\s\S]*\}/);
          if (m2) txt = m2[0];
          out = norm(JSON.parse(txt));
          if (!out.xiankuang) throw new Error("ai_empty_response");
        }
        await afterAI(env, acc);
        let refReward = null;
        if (!gate.isIp) {
          try { refReward = await refCompleteIfPending(env, req, gate.cid, sCap(b.ref_code, 16)); } catch {}
        }
        if (refReward && refReward.ok) out._ref_reward = refReward;
        return json(req, out);
      } catch (e) {
        if (gate) await refReleaseDaily(env, gate.cid);
        if (guardReserved && acc) await aiGuardRelease(env, acc.iph, 1);
        return json(req, { error: "divine_failed", detail: String(e && e.message || e).slice(0, 200) }, 500);
      }
    }


    /* ===== 占問雲端同步＋統計 ===== */
    if ((path === "/api/history/sync" || path === "/api/history/add") && req.method === "POST") {
      const uid = await verifySession(env, getCookie(req, "yiwen_sess"));
      if (!uid) return json(req, { error: "auth" }, 401);
      try {
        const b = await req.json();
        const items = path.endsWith("/sync") ? (b.items || []).slice(0, 100) : [b.item || b];
        for (const it of items) {
          if (!it || !it.at) continue;
          await env.DB.prepare("INSERT OR IGNORE INTO divinations (user_id, question, topic, ben, zhi, ai, created_at) VALUES (?,?,?,?,?,?,?)")
            .bind(uid, String(it.q || "").slice(0, 500), String(it.topic || "").slice(0, 20),
              String(it.ben || "").slice(0, 4), String(it.zhi || "").slice(0, 4),
              it.ai ? JSON.stringify(it.ai).slice(0, 4000) : null, it.at | 0).run();
        }
        return json(req, { ok: true, n: items.length });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/stats" && req.method === "GET") {
      const uid = await verifySession(env, getCookie(req, "yiwen_sess"));
      if (!uid) return json(req, { error: "auth" }, 401);
      const total = await env.DB.prepare("SELECT COUNT(*) c FROM divinations WHERE user_id = ?").bind(uid).first();
      const topGua = await env.DB.prepare("SELECT ben AS name, COUNT(*) c FROM divinations WHERE user_id = ? AND ben <> '' GROUP BY ben ORDER BY c DESC LIMIT 3").bind(uid).all();
      const topics = await env.DB.prepare("SELECT topic AS name, COUNT(*) c FROM divinations WHERE user_id = ? AND topic <> '' GROUP BY topic ORDER BY c DESC").bind(uid).all();
      return json(req, { total: total.c, topGua: topGua.results || [], topics: topics.results || [] });
    }

    /* ===== 推播訂閱 ===== */
    if (path === "/api/push/subscribe" && req.method === "POST") {
      try {
        const b = await req.json();
        if (!b.endpoint || !b.p256dh || !b.auth) return json(req, { error: "bad" }, 400);
        await lnEnsurePushCol(env);
        const rid = b.report_id ? String(b.report_id).slice(0, 64) : null;
        const cid = b.client_id ? String(b.client_id).slice(0, 64) : null;
        const birth = (typeof b.birth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.birth)) ? b.birth : null;
        await env.DB.prepare("INSERT INTO push_subs (endpoint, p256dh, auth, created_at, report_id, client_id, birth) VALUES (?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, report_id=COALESCE(excluded.report_id, push_subs.report_id), client_id=COALESCE(excluded.client_id, push_subs.client_id), birth=COALESCE(excluded.birth, push_subs.birth)")
          .bind(String(b.endpoint).slice(0, 500), String(b.p256dh).slice(0, 200), String(b.auth).slice(0, 100), Math.floor(Date.now() / 1000), rid, cid, birth).run();
        return json(req, { ok: true, report_id: rid });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/liunian/push-test" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json().catch(() => ({}));
        if (!b.report_id) return json(req, { error: "bad" }, 400);
        const r = await sendLiunianMonthly(env, { onlyReportId: String(b.report_id), month: b.month ? parseInt(b.month) : undefined });
        return json(req, { ok: true, ...r });
      } catch (e) { return json(req, { error: "push_failed" }, 500); }
    }
    if (path === "/api/push/test" && req.method === "GET") {
      const key = new URL(req.url).searchParams.get("key") || "";
      if (!env.PUSH_TEST_KEY || key !== env.PUSH_TEST_KEY) return json(req, { error: "forbidden" }, 403);
      const r = await sendDailyPush(env, "測試推播：如果你看到這則，推播就是通的。");
      return json(req, { ok: true, ...r });
    }
    if (path === "/api/push/unsubscribe" && req.method === "POST") {
      try {
        const b = await req.json();
        await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(b.endpoint || "").run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }

    /* ===== 驗卦回訪（Wave 3）：7/30 天回訪＋匿名聚合 ===== */
    async function rvEnsureTables(env) {
      await env.DB.batch([
        env.DB.prepare("CREATE TABLE IF NOT EXISTS yiwen_reviews(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, hist_id TEXT, q TEXT, topic TEXT, ben TEXT, zhi TEXT, at INTEGER, action TEXT, rv7_r TEXT, rv7_note TEXT, rv7_at INTEGER, rv7_closed INTEGER DEFAULT 0, rv30_r TEXT, rv30_note TEXT, rv30_at INTEGER, action_done INTEGER, pushed7 INTEGER DEFAULT 0, pushed30 INTEGER DEFAULT 0, created_at INTEGER, UNIQUE(client_id, hist_id))"),
        env.DB.prepare("CREATE TABLE IF NOT EXISTS yiwen_agg(ben TEXT, topic TEXT, result TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(ben, topic, result))"),
      ]);
    }
    const RV_RESULTS = ["smooth", "stuck", "pending"];
    function rvDueStage(r, nowSec) {
      const age = nowSec - (r.at || 0);
      if (age >= 30 * 86400 && !r.rv30_r && !r.rv7_closed) return 30;
      if (age >= 7 * 86400 && !r.rv7_r && !r.rv30_r) return 7;
      return 0;
    }
    if (path === "/api/review/register" && req.method === "POST") {
      try {
        await rvEnsureTables(env);
        const b = await req.json();
        const cid = String(b.client_id || "").slice(0, 64);
        const hid = String(b.hist_id || "").slice(0, 64);
        if (!cid || !hid) return json(req, { error: "bad" }, 400);
        const at = Math.min(Math.floor(Date.now() / 1000), parseInt(b.at) || Math.floor(Date.now() / 1000));
        await env.DB.prepare("INSERT INTO yiwen_reviews(client_id, hist_id, q, topic, ben, zhi, at, action, created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(client_id, hist_id) DO UPDATE SET q=excluded.q, topic=excluded.topic, ben=excluded.ben, zhi=excluded.zhi, at=excluded.at, action=COALESCE(excluded.action, yiwen_reviews.action)")
          .bind(cid, hid, String(b.q || "").slice(0, 120), String(b.topic || "").slice(0, 20), String(b.ben || "").slice(0, 6), String(b.zhi || "").slice(0, 6), at, b.action ? String(b.action).slice(0, 60) : null, Math.floor(Date.now() / 1000)).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/review/pending" && req.method === "GET") {
      try {
        await rvEnsureTables(env);
        const cid = String(url.searchParams.get("client_id") || "").slice(0, 64);
        if (!cid) return json(req, { error: "bad" }, 400);
        const now = Math.floor(Date.now() / 1000);
        const rows = await env.DB.prepare("SELECT * FROM yiwen_reviews WHERE client_id = ? ORDER BY at ASC LIMIT 50").bind(cid).all();
        const pending = [];
        for (const r of (rows.results || [])) {
          const stage = rvDueStage(r, now);
          if (stage) pending.push({ hist_id: r.hist_id, stage, q: r.q, topic: r.topic, ben: r.ben, zhi: r.zhi, at: r.at, action: r.action || "", days: Math.floor((now - r.at) / 86400) });
        }
        return json(req, { ok: true, pending });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/review/answer" && req.method === "POST") {
      try {
        await rvEnsureTables(env);
        const b = await req.json();
        const cid = String(b.client_id || "").slice(0, 64);
        const hid = String(b.hist_id || "").slice(0, 64);
        const stage = parseInt(b.stage) === 30 ? 30 : 7;
        const result = RV_RESULTS.includes(b.result) ? b.result : null;
        if (!cid || !hid || !result) return json(req, { error: "bad" }, 400);
        const r = await env.DB.prepare("SELECT * FROM yiwen_reviews WHERE client_id = ? AND hist_id = ?").bind(cid, hid).first();
        if (!r) return json(req, { error: "not_found" }, 404);
        const now = Math.floor(Date.now() / 1000);
        const note = String(b.note || "").slice(0, 100);
        const ad = (b.action_done === 0 || b.action_done === 1) ? b.action_done : null;
        if (stage === 7) {
          const closed = result === "smooth" ? 1 : 0; // 7 天已順利結案 → 30 天不再打擾
          await env.DB.prepare("UPDATE yiwen_reviews SET rv7_r = ?, rv7_note = ?, rv7_at = ?, rv7_closed = ?, action_done = COALESCE(?, action_done) WHERE id = ?")
            .bind(result, note, now, closed, ad, r.id).run();
        } else {
          await env.DB.prepare("UPDATE yiwen_reviews SET rv30_r = ?, rv30_note = ?, rv30_at = ?, action_done = COALESCE(?, action_done) WHERE id = ?")
            .bind(result, note, now, ad, r.id).run();
        }
        // 匿名聚合：僅在使用者勾選同意時計入（只計卦象×領域×結果，不含問題文字）
        if (b.optin === true && r.ben) {
          await env.DB.prepare("INSERT INTO yiwen_agg(ben, topic, result, n) VALUES(?,?,?,1) ON CONFLICT(ben, topic, result) DO UPDATE SET n = n + 1")
            .bind(r.ben, r.topic || "", result).run();
        }
        return json(req, { ok: true, stage });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/review/agg" && req.method === "GET") {
      try {
        await rvEnsureTables(env);
        const ben = String(url.searchParams.get("ben") || "").slice(0, 6);
        const topic = String(url.searchParams.get("topic") || "").slice(0, 20);
        if (!ben) return json(req, { ok: true, n: 0 });
        const rows = await env.DB.prepare("SELECT result, n FROM yiwen_agg WHERE ben = ? AND topic = ?").bind(ben, topic).all();
        const dist = { smooth: 0, stuck: 0, pending: 0 };
        let total = 0;
        for (const x of (rows.results || [])) { dist[x.result] = x.n; total += x.n; }
        if (total < 30) return json(req, { ok: true, n: 0 }); // 最小樣本門檻：未達 30 不引用
        return json(req, { ok: true, n: total, ...dist });
      } catch (e) { return json(req, { ok: true, n: 0 }); }
    }
    /* ===== 決策卦陣（Wave 4）：A/B 雙卦對照＋待決策清單 ===== */
    async function dcEnsureTables(env) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS yiwen_decisions(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, hist_id TEXT, q TEXT, a_label TEXT, b_label TEXT, a_ben TEXT, b_ben TEXT, deadline INTEGER, choice TEXT, reminded INTEGER DEFAULT 0, created_at INTEGER, UNIQUE(client_id, hist_id))").run();
    }
    if (path === "/divine/decision" && req.method === "POST") {
      let gate = null, guardReserved = false, acc = null;
      try {
        const b = await req.json();
        const capOpt = o => o && typeof o === "object" ? { label: sCap(o.label, 40), benGua: capGua(o.benGua), zhiGua: capGua(o.zhiGua), moving: capMoving(o.moving), tiyong: sCap(o.tiyong, 60), score: Math.max(0, Math.min(100, parseInt(o.score) || 0)) } : null;
        const optA = capOpt(b.a), optB = capOpt(b.b);
        const opt = o => o && !guaInvalid(o.benGua) && !guaInvalid(o.zhiGua);
        if (!opt(optA) || !opt(optB)) return json(req, { error: "gua_mismatch" }, 400);
        acc = await checkAccess(env, req);
        if (!acc.ok) return acc402(req, acc);
        gate = await dailyGate(env, req, b.client_id, "decision", acc.iph);
        if (!gate.ok) return gate.resp;
        guardReserved = await aiGuardReserve(env, acc.iph, 1, !!(acc && acc.dev));
        if (!guardReserved) { await refReleaseDaily(env, gate.cid); gate = null; return busy429(req); }
        const fmtOpt = (o, tag) => {
          const mv = o.moving.map(m => `變爻${m.label}：本卦「${m.ben}」→之卦${m.zhiLabel}「${m.zhi}」`).join("；") || "無變爻";
          return `【選項${tag}：${o.label}】\n本卦：第${o.benGua.n}卦 ${o.benGua.name}，卦辭「${o.benGua.guaci}」，白話「${o.benGua.baihua}」\n${mv}\n之卦：第${o.zhiGua.n}卦 ${o.zhiGua.name}，卦辭「${o.zhiGua.guaci}」，白話「${o.zhiGua.baihua}」\n體用：${o.tiyong}；卦象指標 ${o.score} 分（本站算法：陽爻比例＋體用生剋加權）`;
        };
        const SYS_DC = `你是「易問」的決策參謀，精通《周易》。使用者在兩個選項之間抉擇，你用兩卦對照幫他把局看清楚。
規則：
1. 只輸出 JSON：{"a":{"xiankuang":"選項A的處境（2-3句）","risk":"選項A的主要風險（1-2句）"},"b":{"xiankuang":"選項B的處境（2-3句）","risk":"選項B的主要風險（1-2句）"},"verdict":"對照結論：兩邊的節奏差異與建議傾向（3-4句），說明傾向的理由與前提","check":"做決定前先確認的一件事（1句）"}
2. 【經文鐵律】只能引用本次 user 訊息中以「」標示的經文原文，引用必須一字不差，絕不杜撰爻辭、絕不把 A 卦爻辭安到 B 卦。
3. 體用生剋只說明主導力量與阻力方向，不宣稱吉凶定數；卦象指標是本站算法的節奏參考，不是勝率。
4. 不可鐵口直斷，不可給醫療、法律、投資買賣點建議；涉及金錢時提醒數字面以試算為準（本站會附試算連結），你只談時機與節奏。
5. 語氣是參謀，不是神明；最後把決定權留給使用者。全文繁體中文（台灣用法），嚴禁簡體字。`;
        const messages = [
          { role: "system", content: langSys(SYS_DC, b.lang) },
          { role: "user", content: `抉擇問題：${String(b.question || "").slice(0, 200)}\n${fmtOpt(optA, "A")}\n${fmtOpt(optB, "B")}\n請輸出對照 JSON。` },
        ];
        let txt = await callAI(env, messages, null, 1800);
        if (b.lang !== "en" && SIMP_RE.test(txt)) {
          messages.push({ role: "user", content: "請將上述內容全部改寫為繁體中文（台灣用法），嚴禁簡體字，只輸出 JSON。" });
          txt = await callAI(env, messages, null, 1800);
        }
        const m = txt.match(/\{[\s\S]*\}/);
        if (m) txt = m[0];
        let out = JSON.parse(txt);
        if (!out.a || !out.b || !out.verdict) {
          messages.push({ role: "user", content: "上次輸出格式錯誤。請只輸出 JSON，格式：{\"a\":{\"xiankuang\":\"...\",\"risk\":\"...\"},\"b\":{\"xiankuang\":\"...\",\"risk\":\"...\"},\"verdict\":\"...\",\"check\":\"...\"}" });
          txt = await callAI(env, messages, null, 1800);
          const m2 = txt.match(/\{[\s\S]*\}/);
          if (m2) txt = m2[0];
          out = JSON.parse(txt);
          if (!out.a || !out.verdict) throw new Error("ai_empty_response");
        }
        await afterAI(env, acc);
        let refReward = null;
        if (!gate.isIp) {
          try { refReward = await refCompleteIfPending(env, req, gate.cid, sCap(b.ref_code, 16)); } catch {}
        }
        if (refReward && refReward.ok) out._ref_reward = refReward;
        return json(req, out);
      } catch (e) {
        if (gate) await refReleaseDaily(env, gate.cid);
        if (guardReserved && acc) await aiGuardRelease(env, acc.iph, 1);
        return json(req, { error: "decision_failed", detail: String(e && e.message || e).slice(0, 200) }, 500);
      }
    }
    if (path === "/api/decision/register" && req.method === "POST") {
      try {
        await dcEnsureTables(env);
        const b = await req.json();
        const cid = String(b.client_id || "").slice(0, 64);
        const hid = String(b.hist_id || "").slice(0, 64);
        if (!cid || !hid) return json(req, { error: "bad" }, 400);
        await env.DB.prepare("INSERT INTO yiwen_decisions(client_id, hist_id, q, a_label, b_label, a_ben, b_ben, deadline, created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(client_id, hist_id) DO UPDATE SET q=excluded.q, a_label=excluded.a_label, b_label=excluded.b_label, a_ben=excluded.a_ben, b_ben=excluded.b_ben, deadline=excluded.deadline")
          .bind(cid, hid, String(b.q || "").slice(0, 120), String(b.a_label || "").slice(0, 40), String(b.b_label || "").slice(0, 40), String(b.a_ben || "").slice(0, 6), String(b.b_ben || "").slice(0, 6), parseInt(b.deadline) || 0, Math.floor(Date.now() / 1000)).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/decision/list" && req.method === "GET") {
      try {
        await dcEnsureTables(env);
        const cid = String(url.searchParams.get("client_id") || "").slice(0, 64);
        if (!cid) return json(req, { error: "bad" }, 400);
        const rows = await env.DB.prepare("SELECT hist_id, q, a_label, b_label, a_ben, b_ben, deadline, choice FROM yiwen_decisions WHERE client_id = ? ORDER BY created_at DESC LIMIT 50").bind(cid).all();
        return json(req, { ok: true, decisions: rows.results || [] });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    if (path === "/api/decision/done" && req.method === "POST") {
      try {
        await dcEnsureTables(env);
        const b = await req.json();
        const cid = String(b.client_id || "").slice(0, 64);
        const hid = String(b.hist_id || "").slice(0, 64);
        const choice = ["A", "B", "none"].includes(b.choice) ? b.choice : null;
        if (!cid || !hid || !choice) return json(req, { error: "bad" }, 400);
        await env.DB.prepare("UPDATE yiwen_decisions SET choice = ? WHERE client_id = ? AND hist_id = ?").bind(choice, cid, hid).run();
        return json(req, { ok: true });
      } catch (e) { return json(req, { error: "db" }, 500); }
    }
    /* ===== 贈友一卦・引薦增長飛輪（0→1→3→5，免註冊雙邊獎勵＋三道防自刷） ===== */
    async function refEnsureTables(env) {
      await env.DB.batch([
        env.DB.prepare("CREATE TABLE IF NOT EXISTS referrals(ref_code TEXT PRIMARY KEY, owner_cid TEXT UNIQUE, owner_ip64 TEXT, valid_count INTEGER DEFAULT 0, pro_until INTEGER DEFAULT 0, permanent INTEGER DEFAULT 0, founder_seat INTEGER DEFAULT 0, ln_quota INTEGER DEFAULT 0, ln_used INTEGER DEFAULT 0, share_bonus_day TEXT DEFAULT '', daily_day TEXT DEFAULT '', daily_used INTEGER DEFAULT 0, email_hash TEXT DEFAULT '', created_at INTEGER)"),
        env.DB.prepare("CREATE TABLE IF NOT EXISTS referral_hits(id INTEGER PRIMARY KEY AUTOINCREMENT, ref_code TEXT, invitee_cid TEXT UNIQUE, invitee_ip64 TEXT, status TEXT DEFAULT 'pending', created_at INTEGER, completed_at INTEGER DEFAULT 0)"),
        env.DB.prepare("CREATE TABLE IF NOT EXISTS referral_ip_daily(day TEXT, ip64 TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(day, ip64))"),
      ]);
      // 創始席唯一：部分索引只管 >0 的席次，0/NULL（未得席）不衝突。
      // 既有資料若已有重號，建索引會失敗——吞掉不讓引薦全站掛掉，
      // 席次分配本身已改單句原子 UPDATE，重號清掉後下次呼叫會自動建上。
      try {
        await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_referrals_founder_seat ON referrals(founder_seat) WHERE founder_seat > 0").run();
      } catch {}
    }
    function genRefCode() {
      const r = crypto.getRandomValues(new Uint8Array(6));
      let s = "";
      for (let i = 0; i < 6; i++) s += CODE_CHARS[r[i] % CODE_CHARS.length];
      return s;
    }
    async function refGetOrCreate(env, req, cid) {
      await refEnsureTables(env);
      const cleanCid = String(cid || "").trim().slice(0, 64);
      if (!cleanCid) return null;
      let row = await env.DB.prepare("SELECT * FROM referrals WHERE owner_cid = ?").bind(cleanCid).first();
      if (row) return row;
      const ip64 = await trialIpKey(req);
      const now = Math.floor(Date.now() / 1000);
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = genRefCode();
        try {
          await env.DB.prepare(
            "INSERT OR IGNORE INTO referrals(ref_code, owner_cid, owner_ip64, created_at) VALUES(?, ?, ?, ?)")
            .bind(code, cleanCid, ip64, now).run();
          row = await env.DB.prepare("SELECT * FROM referrals WHERE owner_cid = ?").bind(cleanCid).first();
          if (row) return row;
        } catch {}
      }
      return null;
    }
    function refStatusPayload(row) {
      if (!row) return null;
      const now = Math.floor(Date.now() / 1000);
      const day = twDay();
      const isPro = !!(row.permanent === 1 || (row.pro_until || 0) > now);
      const shareClaimed = row.share_bonus_day === day;
      const dailyLimit = isPro ? 8 : (3 + (shareClaimed ? 1 : 0));
      const dailyUsed = row.daily_day === day ? (row.daily_used || 0) : 0;
      const lnQuota = row.permanent === 1 ? Math.max(5, row.ln_quota || 0) : (row.ln_quota || 0);
      const lnUsed = row.ln_used || 0;
      const vc = row.valid_count || 0;
      const tier = row.permanent === 1 ? 3 : (vc >= 3 ? 2 : (isPro ? 1 : 0));
      const nextGoal = vc < 1 ? 1 : vc < 3 ? 3 : vc < 5 ? 5 : 5;
      return {
        ref_code: row.ref_code,
        valid_count: vc,
        tier,
        is_pro: isPro,
        pro_until: row.pro_until || 0,
        permanent: row.permanent === 1,
        founder_seat: row.founder_seat || 0,
        daily_limit: dailyLimit,
        daily_used: dailyUsed,
        daily_left: Math.max(0, dailyLimit - dailyUsed),
        share_bonus_claimed: shareClaimed,
        ln_quota: lnQuota,
        ln_used: lnUsed,
        ln_left: Math.max(0, lnQuota - lnUsed),
        next_goal: nextGoal,
        has_email: !!(row.email_hash),
      };
    }
    async function refCheckDailyQuota(env, req, cid, feature) {
      if (!cid) return { ok: true, row: null };
      const row = await refGetOrCreate(env, req, cid);
      if (!row) return { ok: true, row: null };
      const st = refStatusPayload(row);
      if (feature === "decision" && !st.is_pro) {
        return { ok: false, error: "need_pro_decision", message: "決策卦陣 AI 對照為觀變進階功能：贈友一卦（邀 1 位朋友完成首卦）雙方立刻免費解鎖 7 天！", status: st };
      }
      if (st.daily_left <= 0) {
        return { ok: false, error: "daily_quota_exhausted", message: st.is_pro
          ? "今天的進階額度（8 次）已用完，明天再來。"
          : (st.share_bonus_claimed
            ? "今天免費額度（4 次）已用完。贈友一卦邀 1 位朋友完成首卦，立刻升級每日 8 次＋免費解鎖 2027 命書！"
            : "今天免費額度（3 次）已用完。分享圖卡立刻＋1 次，或邀 1 位朋友升級每日 8 次！"),
          status: st };
      }
      return { ok: true, row, status: st };
    }
    async function refConsumeDaily(env, cid) {
      if (!cid) return;
      const day = twDay();
      await env.DB.prepare(
        "UPDATE referrals SET daily_used = CASE WHEN daily_day = ? THEN daily_used + 1 ELSE 1 END, daily_day = ? WHERE owner_cid = ?")
        .bind(day, day, String(cid).slice(0, 64)).run();
    }
    // 原子預扣：AI 呼叫前先佔額度，併發不超賣；AI 失敗由 refReleaseDaily 回補
    async function refReserveDaily(env, cid, limit) {
      if (!cid) return true;
      const day = twDay();
      const r = await env.DB.prepare(
        "UPDATE referrals SET daily_used = CASE WHEN daily_day = ? THEN daily_used + 1 ELSE 1 END, daily_day = ? WHERE owner_cid = ? AND (daily_day <> ? OR daily_used < ?)")
        .bind(day, day, String(cid).slice(0, 64), day, limit).run();
      return !!(r.meta && r.meta.changes);
    }
    async function refReleaseDaily(env, cid) {
      if (!cid) return;
      try {
        await env.DB.prepare(
          "UPDATE referrals SET daily_used = MAX(0, daily_used - 1) WHERE owner_cid = ? AND daily_day = ?")
          .bind(String(cid).slice(0, 64), twDay()).run();
      } catch {}
    }
    async function refCompleteIfPending(env, req, inviteeCid, explicitCode) {
      if (!inviteeCid) return null;
      await refEnsureTables(env);
      const cid = String(inviteeCid).trim().slice(0, 64);
      const ip64 = await trialIpKey(req);
      const now = Math.floor(Date.now() / 1000);
      let hit = await env.DB.prepare("SELECT * FROM referral_hits WHERE invitee_cid = ?").bind(cid).first();
      if (hit && hit.status === "completed") return null;
      // 正規化後必須恰 6 碼：CODE+後綴（>6）直接拒絕，不截斷成別人的碼
      const refCode = normalizeCode((hit && hit.status === "pending" && hit.ref_code) || explicitCode || (hit && hit.ref_code) || "");
      if (!refCode || refCode.length !== 6) return null;
      const inviter = await env.DB.prepare("SELECT * FROM referrals WHERE ref_code = ?").bind(refCode).first();
      if (!inviter || inviter.owner_cid === cid) return null;
      // 防刷（同戶放寬）：家人同戶同網路可結算，不再以同 /64 擋。
      // 保留三道：真實首卦才結算（本函式僅由 divine 成功路徑呼叫）、
      // 單一 client_id 終生一次（referral_hits UNIQUE＋completed 不重計）、
      // 自邀（owner_cid===cid 上行擋）與假碼（inviter 查無擋）。ip64 僅記錄供稽核。
      /* 同 IP（/64）每日結算上限 2 人：家人同戶仍可結算，但自刷永久席至少要跨 3 天。
         超限不結算也不作廢 pending，明天完成首卦時自動再試。原子預扣防併發超額。 */
      const settleDay = twDay();
      await env.DB.prepare("INSERT OR IGNORE INTO referral_ip_daily(day, ip64, n) VALUES(?, ?, 0)").bind(settleDay, ip64).run();
      const settleClaim = await env.DB.prepare(
        "UPDATE referral_ip_daily SET n = n + 1 WHERE day = ? AND ip64 = ? AND n < 2").bind(settleDay, ip64).run();
      if (!settleClaim.meta.changes) return null;
      const releaseSettle = async () => {
        try { await env.DB.prepare("UPDATE referral_ip_daily SET n = MAX(0, n - 1) WHERE day = ? AND ip64 = ?").bind(settleDay, ip64).run(); } catch {}
      };
      // 確保受邀人也有 referrals 記錄
      const inviteeRow = await refGetOrCreate(env, req, cid);
      if (!inviteeRow) { await releaseSettle(); return null; }
      const markHit = await env.DB.prepare(
        "INSERT INTO referral_hits(ref_code, invitee_cid, invitee_ip64, status, created_at, completed_at) VALUES(?,?,?,'completed',?,?) ON CONFLICT(invitee_cid) DO UPDATE SET ref_code=excluded.ref_code, status='completed', completed_at=excluded.completed_at WHERE referral_hits.status != 'completed'")
        .bind(refCode, cid, ip64, now, now).run();
      if (!markHit.meta.changes) { await releaseSettle(); return null; }
      // 1. 受邀人獎勵：7 天進階版＋1 份 2027 命書
      const invProUntil = Math.max(inviteeRow.pro_until || 0, now) + 7 * 86400;
      await env.DB.prepare("UPDATE referrals SET pro_until = ?, ln_quota = MAX(ln_quota, 1) WHERE owner_cid = ?")
        .bind(invProUntil, cid).run();
      // 2. 邀請人階梯獎勵（1 人 7 天＋1 份、3 人 30 天＋3 份、5 人永久＋創始席次）
      await env.DB.prepare("UPDATE referrals SET valid_count = valid_count + 1 WHERE ref_code = ?").bind(refCode).run();
      const inviterFresh = await env.DB.prepare("SELECT * FROM referrals WHERE ref_code = ?").bind(refCode).first();
      const newCount = (inviterFresh && inviterFresh.valid_count) || ((inviter.valid_count || 0) + 1);
      if (inviterFresh) Object.assign(inviter, inviterFresh);
      let newProUntil = inviter.pro_until || 0;
      let newPerm = inviter.permanent || 0;
      let newLnQ = inviter.ln_quota || 0;
      let newSeat = inviter.founder_seat || 0;
      if (newCount === 1) {
        newProUntil = Math.max(newProUntil, now) + 7 * 86400;
        newLnQ = Math.max(newLnQ, 1);
      } else if (newCount === 3) {
        newProUntil = Math.max(newProUntil, now) + 30 * 86400;
        newLnQ = Math.max(newLnQ, 3);
      } else if (newCount >= 5) {
        newPerm = 1;
        newLnQ = Math.max(newLnQ, 5);
      }
      await env.DB.prepare(
        "UPDATE referrals SET pro_until = MAX(pro_until, ?), permanent = MAX(permanent, ?), ln_quota = MAX(ln_quota, ?) WHERE ref_code = ?")
        .bind(newProUntil, newPerm, newLnQ, refCode).run();
      // 創始席原子分配：單句 UPDATE 內算 MAX+1 且只在未得席時寫入，
      // 併發結算不會讀到同一個 MAX 重號；唯一索引衝突時重試一次。
      // 兩次都失敗不擋永久權益（已寫入），下次結算 newCount>=5 且無席會再補分配。
      if (newCount >= 5 && !newSeat) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            await env.DB.prepare(
              "UPDATE referrals SET founder_seat = (SELECT COALESCE(MAX(founder_seat), 0) + 1 FROM referrals) WHERE ref_code = ? AND COALESCE(founder_seat, 0) = 0")
              .bind(refCode).run();
            break;
          } catch (e) { if (attempt === 1) break; }
        }
      }
      return { ok: true, ref_code: refCode, invitee_pro_days: 7, inviter_count: newCount };
    }
    if (path === "/api/ref/init" && req.method === "POST") {
      try {
        const b = await req.json().catch(() => ({}));
        const cidF = clientIdField(b.client_id);
        if (cidF.bad || !cidF.cid) return json(req, { error: "bad_client_id" }, 400);
        const cid = cidF.cid;
        const row = await refGetOrCreate(env, req, cid);
        const st = refStatusPayload(row);
        if (st && await isDev(req)) { st.dev = true; st.is_pro = true; st.daily_limit = 9999; st.daily_left = 9999; st.ln_left = 9999; }
        return json(req, { ok: true, status: st });
      } catch (e) { return json(req, { error: "ref_init_failed" }, 500); }
    }
    if (path === "/api/ref/share-bonus" && req.method === "POST") {
      try {
        const b = await req.json().catch(() => ({}));
        const cidF = clientIdField(b.client_id);
        if (cidF.bad || !cidF.cid) return json(req, { error: "bad_client_id" }, 400);
        const cid = cidF.cid;
        const row = await refGetOrCreate(env, req, cid);
        const day = twDay();
        const upd = await env.DB.prepare(
          "UPDATE referrals SET share_bonus_day = ? WHERE owner_cid = ? AND share_bonus_day <> ?")
          .bind(day, cid, day).run();
        const granted = !!(upd.meta && upd.meta.changes);
        if (granted) row.share_bonus_day = day;
        return json(req, { ok: true, granted, status: refStatusPayload(row) });
      } catch (e) { return json(req, { error: "share_bonus_failed" }, 500); }
    }
    if (path === "/api/ref/visit" && req.method === "POST") {
      try {
        await refEnsureTables(env);
        const b = await req.json().catch(() => ({}));
        const cidF = clientIdField(b.client_id);
        // ref 碼正規化後必須恰 6 碼：CODE+後綴拒絕，不截斷
        const code = normalizeCode(typeof b.ref_code === "string" ? b.ref_code : "");
        if (cidF.bad || !cidF.cid || code.length !== 6) return json(req, { ok: false, error: "bad_request" }, 400);
        const cid = cidF.cid;
        // 已有歸因就回實際那筆，不假裝新碼生效：completed 明確拒絕，pending 回既有碼
        const existing = await env.DB.prepare("SELECT ref_code, status FROM referral_hits WHERE invitee_cid = ?").bind(cid).first();
        if (existing && existing.status === "completed")
          return json(req, { ok: false, reason: "already_completed", ref_code: existing.ref_code });
        if (existing)
          return json(req, { ok: true, ref_code: existing.ref_code, pending: true });
        const inviter = await env.DB.prepare("SELECT owner_cid FROM referrals WHERE ref_code = ?").bind(code).first();
        if (!inviter || inviter.owner_cid === cid) return json(req, { ok: false, reason: "invalid_or_self" });
        const ip64 = await trialIpKey(req);
        const now = Math.floor(Date.now() / 1000);
        await env.DB.prepare(
          "INSERT OR IGNORE INTO referral_hits(ref_code, invitee_cid, invitee_ip64, status, created_at) VALUES(?,?,?,'pending',?)")
          .bind(code, cid, ip64, now).run();
        // 併發二次異碼：以實際落庫那筆為準回報
        const hit = await env.DB.prepare("SELECT ref_code, status FROM referral_hits WHERE invitee_cid = ?").bind(cid).first();
        if (hit && hit.status === "completed")
          return json(req, { ok: false, reason: "already_completed", ref_code: hit.ref_code });
        return json(req, { ok: true, ref_code: hit ? hit.ref_code : code, pending: true });
      } catch (e) { return json(req, { ok: false }, 500); }
    }
    if (path === "/api/ref/bind-email" && req.method === "POST") {
      try {
        const b = await req.json().catch(() => ({}));
        const cidF = clientIdField(b.client_id);
        if (cidF.bad || !cidF.cid) return json(req, { error: "bad_client_id" }, 400);
        const cid = cidF.cid;
        const email = String(b.email || "").trim().toLowerCase();
        if (!cid || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
          return json(req, { error: "bad_email" }, 400);
        const row = await refGetOrCreate(env, req, cid);
        const eh = await sha256hex("ref-email|" + email);
        await env.DB.prepare("UPDATE referrals SET email_hash = ? WHERE owner_cid = ?").bind(eh, cid).run();
        row.email_hash = eh;
        // 誠實化：目前無信箱找回流程，不可暗示綁了就能找回
        return json(req, { ok: true, bound: true, recoverable: false,
          message: "已記錄信箱（只存雜湊）。目前還沒有用信箱找回進階／命書額度的流程，換手機請先用移轉碼搬權益；信箱是日後找回功能上線時核對用。",
          status: refStatusPayload(row) });
      } catch (e) { return json(req, { error: "bind_failed" }, 500); }
    }

    if (path === "/api/decision/push-test" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json().catch(() => ({}));
        const r = await sendDecisionPushes(env, { onlyClientId: b.client_id ? String(b.client_id) : null });
        return json(req, { ok: true, ...r });
      } catch (e) { return json(req, { error: "push_failed" }, 500); }
    }
    if (path === "/api/review/push-test" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json().catch(() => ({}));
        const r = await sendReviewPushes(env, { onlyClientId: b.client_id ? String(b.client_id) : null });
        return json(req, { ok: true, ...r });
      } catch (e) { return json(req, { error: "push_failed" }, 500); }
    }
    if (path === "/api/guali/push-test" && req.method === "POST") {
      if (req.headers.get("x-admin-key") !== env.ADMIN_KEY) return json(req, { error: "forbidden" }, 403);
      try {
        const b = await req.json().catch(() => ({}));
        const r = await sendGualiPushes(env, { onlyClientId: b.client_id ? String(b.client_id) : null, date: b.date ? String(b.date) : null });
        return json(req, { ok: true, ...r });
      } catch (e) { return json(req, { error: "push_failed" }, 500); }
    }

    return json(req, { error: "not_found" }, 404);
  }
  ,
  async scheduled(event, env, ctx) {
    // 每段獨立 try/catch：一段失敗不拖死其他推播
    try { await sendDailyPush(env, null); } catch (e) { console.log("[scheduled] daily failed", String(e && e.message || e).slice(0, 120)); }
    try {
      const tw = new Date(Date.now() + 8 * 3600 * 1000);
      if (lnMonthlyDue(tw).due) await sendLiunianMonthly(env, {});
    } catch (e) { console.log("[scheduled] liunian failed", String(e && e.message || e).slice(0, 120)); }
    try { await sendReviewPushes(env, {}); } catch (e) { console.log("[scheduled] review failed", String(e && e.message || e).slice(0, 120)); }
    try { await sendDecisionPushes(env, {}); } catch (e) { console.log("[scheduled] decision failed", String(e && e.message || e).slice(0, 120)); }
    try { await sendGualiPushes(env, {}); } catch (e) { console.log("[scheduled] guali failed", String(e && e.message || e).slice(0, 120)); }
  }
};

/* ===== 驗卦回訪推播（Wave 3）：到期才推、每階段只推一次 ===== */
async function sendReviewPushes(env, opts = {}) {
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yiwen_reviews(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, hist_id TEXT, q TEXT, topic TEXT, ben TEXT, zhi TEXT, at INTEGER, action TEXT, rv7_r TEXT, rv7_note TEXT, rv7_at INTEGER, rv7_closed INTEGER DEFAULT 0, rv30_r TEXT, rv30_note TEXT, rv30_at INTEGER, action_done INTEGER, pushed7 INTEGER DEFAULT 0, pushed30 INTEGER DEFAULT 0, created_at INTEGER, UNIQUE(client_id, hist_id))"),
  ]);
  await lnEnsurePushCol(env);
  const now = Math.floor(Date.now() / 1000);
  let q = "SELECT * FROM yiwen_reviews WHERE (rv30_r IS NULL) AND (rv7_closed IS NULL OR rv7_closed = 0) AND at <= ?";
  const binds = [now - 7 * 86400];
  if (opts.onlyClientId) { q += " AND client_id = ?"; binds.push(opts.onlyClientId); }
  const rows = await env.DB.prepare(q + " LIMIT 200").bind(...binds).all();
  let sent = 0, gone = 0, failed = 0, due = 0;
  for (const r of (rows.results || [])) {
    const age = now - (r.at || 0);
    let stage = 0;
    if (age >= 30 * 86400 && !r.pushed30) stage = 30;
    else if (age >= 7 * 86400 && !r.rv7_r && !r.pushed7) stage = 7;
    if (!stage) continue;
    due++;
    const days = Math.floor(age / 86400);
    const payload = {
      title: "易問・驗卦回訪",
      body: `${days} 天前你問「${String(r.q || "").slice(0, 24)}」得${r.ben}卦，後來如何？回來跟卦對個答案。`,
      url: `https://yiwen64.com/?review=${encodeURIComponent(r.hist_id)}`,
      tag: "yiwen-review",
    };
    const subs = await env.DB.prepare("SELECT endpoint, p256dh, auth FROM push_subs WHERE client_id = ?").bind(r.client_id).all();
    for (const s of (subs.results || [])) {
      try {
        const resp = await sendPush(env, s, payload);
        if (resp.status === 404 || resp.status === 410) {
          await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
          gone++;
        } else if (resp.ok || resp.status === 201) sent++;
        else failed++;
      } catch (e) { failed++; }
    }
    if (stage === 30) await env.DB.prepare("UPDATE yiwen_reviews SET pushed30 = 1, pushed7 = 1 WHERE id = ?").bind(r.id).run();
    else await env.DB.prepare("UPDATE yiwen_reviews SET pushed7 = 1 WHERE id = ?").bind(r.id).run();
  }
  return { sent, gone, failed, due };
}

/* ===== 待決策提醒（Wave 4）：期限前 24 小時提醒一次 ===== */
async function sendDecisionPushes(env, opts = {}) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS yiwen_decisions(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, hist_id TEXT, q TEXT, a_label TEXT, b_label TEXT, a_ben TEXT, b_ben TEXT, deadline INTEGER, choice TEXT, reminded INTEGER DEFAULT 0, created_at INTEGER, UNIQUE(client_id, hist_id))").run();
  await lnEnsurePushCol(env);
  const now = Math.floor(Date.now() / 1000);
  let q = "SELECT * FROM yiwen_decisions WHERE deadline > 0 AND deadline <= ? AND deadline > ? AND reminded = 0 AND (choice IS NULL OR choice = '')";
  const binds = [now + 86400, now - 86400];
  if (opts.onlyClientId) { q += " AND client_id = ?"; binds.push(opts.onlyClientId); }
  const rows = await env.DB.prepare(q + " LIMIT 200").bind(...binds).all();
  let sent = 0, gone = 0, failed = 0, due = 0;
  for (const r of (rows.results || [])) {
    due++;
    const payload = {
      title: "易問・待決策提醒",
      body: `「${String(r.q || "").slice(0, 24)}」快到決定期限了。當時卦陣：${r.a_label}得${r.a_ben}卦、${r.b_label}得${r.b_ben}卦，點開回顧對照。`,
      url: `https://yiwen64.com/?decision=${encodeURIComponent(r.hist_id)}`,
      tag: "yiwen-decision",
    };
    const subs = await env.DB.prepare("SELECT endpoint, p256dh, auth FROM push_subs WHERE client_id = ?").bind(r.client_id).all();
    for (const s of (subs.results || [])) {
      try {
        const resp = await sendPush(env, s, payload);
        if (resp.status === 404 || resp.status === 410) {
          await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
          gone++;
        } else if (resp.ok || resp.status === 201) sent++;
        else failed++;
      } catch (e) { failed++; }
    }
    await env.DB.prepare("UPDATE yiwen_decisions SET reminded = 1 WHERE id = ?").bind(r.id).run();
  }
  return { sent, gone, failed, due };
}
/* ===== 卦歷轉折日推播（Wave 5）：只在轉折日推、每裝置每日一次 ===== */
/* 64 卦下/上卦先天數對照（依卦序，來源 data/gua.json）：1乾 2兌 3離 4震 5巽 6坎 7艮 8坤 */
const GL_TRI = "11884667166168861521188131137884425728854337874841174752663372547114833835237664274512518258625632534477752434735522652625743663";
const GL_XIAN = { 1: "乾", 2: "兌", 3: "離", 4: "震", 5: "巽", 6: "坎", 7: "艮", 8: "坤" };
const GL_WX = { "乾": "金", "兌": "金", "震": "木", "巽": "木", "坎": "水", "離": "火", "坤": "土", "艮": "土" };
const GL_SHENG = { "木": "火", "火": "土", "土": "金", "金": "水", "水": "木" };
const GL_KE = { "木": "土", "土": "水", "水": "火", "火": "金", "金": "木" };
const GL_BITS = { "乾": [1,1,1], "兌": [1,1,0], "離": [1,0,1], "震": [1,0,0], "巽": [0,1,1], "坎": [0,1,0], "艮": [0,0,1], "坤": [0,0,0] };
function glTriOf(n) { return { lo: GL_XIAN[+GL_TRI[(n - 1) * 2]], up: GL_XIAN[+GL_TRI[(n - 1) * 2 + 1]] }; }
function glYangOf(n) { const t = glTriOf(n); return GL_BITS[t.lo].concat(GL_BITS[t.up]).reduce((s, b) => s + b, 0); }
function glRelKey(meW, otherW) {
  if (meW === otherW) return "bihe";
  if (GL_SHENG[otherW] === meW) return "shengwo";
  if (GL_KE[meW] === otherW) return "woke";
  if (GL_SHENG[meW] === otherW) return "wosheng";
  return "kewo";
}
function glGuaForDate(y, m, d) {
  const seed = y * 10000 + m * 100 + d;
  const r = mulberry32(seed * 7919);
  return DAILY_GUA[Math.floor(r() * 64)];
}
function glIndexFor(birthStr, y, m, d, lastBenName) {
  const g = glGuaForDate(y, m, d);
  const yang = glYangOf(g.n);
  let score = 50 + (yang - 3) * 5;
  const dayW = GL_WX[glTriOf(g.n).lo];
  let relKey = "";
  const bm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthStr || "");
  if (bm) {
    const bseed = (+bm[1]) * 10000 + (+bm[2]) * 100 + (+bm[3]);
    const ming = DAILY_GUA[Math.floor(mulberry32(bseed)() * 64)];
    const meW = GL_WX[glTriOf(ming.n).lo];
    relKey = glRelKey(meW, dayW);
    score += { shengwo: 18, woke: 12, bihe: 8, wosheng: -10, kewo: -18 }[relKey];
    const mg = DAILY_GUA[Math.floor(mulberry32(bseed * 1009 + y * 12 + m)() * 64)];
    const mrel = glRelKey(meW, GL_WX[glTriOf(mg.n).lo]);
    score += mrel === "shengwo" ? 5 : mrel === "kewo" ? -5 : 0;
  }
  if (lastBenName) {
    const lb = DAILY_GUA.find(x => x.name === lastBenName);
    if (lb) {
      const askW = GL_WX[glTriOf(lb.n).lo];
      if (GL_SHENG[dayW] === askW) score += 8;
      else if (GL_KE[dayW] === askW) score -= 8;
    }
  }
  return { score: Math.max(5, Math.min(95, Math.round(score))), gua: g.name, relKey };
}
async function sendGualiPushes(env, opts = {}) {
  await lnEnsurePushCol(env);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS guali_sent(endpoint TEXT, day TEXT, PRIMARY KEY(endpoint, day))").run();
  let y, m, d;
  if (opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date)) { y = +opts.date.slice(0, 4); m = +opts.date.slice(5, 7); d = +opts.date.slice(8, 10); }
  else { const tw = new Date(Date.now() + 8 * 3600 * 1000); y = tw.getUTCFullYear(); m = tw.getUTCMonth() + 1; d = tw.getUTCDate(); }
  const dayKey = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const prevDate = new Date(Date.UTC(y, m - 1, d) - 86400000);
  const py = prevDate.getUTCFullYear(), pm = prevDate.getUTCMonth() + 1, pd = prevDate.getUTCDate();
  let q = "SELECT endpoint, p256dh, auth, client_id, birth FROM push_subs WHERE birth IS NOT NULL AND birth != ''";
  const binds = [];
  if (opts.onlyClientId) { q += " AND client_id = ?"; binds.push(opts.onlyClientId); }
  const subs = await env.DB.prepare(q + " LIMIT 500").bind(...binds).all();
  let sent = 0, gone = 0, failed = 0, due = 0;
  let detail = null;
  for (const s of (subs.results || [])) {
    let lastBen = null;
    if (s.client_id) {
      try {
        const lr = await env.DB.prepare("SELECT ben FROM yiwen_reviews WHERE client_id = ? ORDER BY at DESC LIMIT 1").bind(s.client_id).first();
        if (lr) lastBen = lr.ben;
      } catch (e) {}
    }
    const today = glIndexFor(s.birth, y, m, d, lastBen);
    const yest = glIndexFor(s.birth, py, pm, pd, lastBen);
    const delta = today.score - yest.score;
    const turning = Math.abs(delta) >= 20 || (yest.relKey && today.relKey && ((yest.relKey === "kewo") !== (today.relKey === "kewo") || (yest.relKey === "shengwo") !== (today.relKey === "shengwo")));
    detail = { score: today.score, prevScore: yest.score, delta, gua: today.gua, turning, day: dayKey };
    if (!turning) continue;
    const already = await env.DB.prepare("SELECT endpoint FROM guali_sent WHERE endpoint = ? AND day = ?").bind(s.endpoint, dayKey).first();
    if (already) continue;
    due++;
    const payload = {
      title: "易問・卦歷轉折提醒",
      body: `今日指數 ${today.score}（流日${today.gua}卦），較昨日${delta >= 0 ? "上升" : "下降"} ${Math.abs(delta)} 點，是節奏轉折日。點開看今日卦歷。`,
      url: "https://yiwen64.com/?guali=1",
      tag: "yiwen-guali",
    };
    let okSend = false;
    try {
      const resp = await sendPush(env, s, payload);
      if (resp.status === 404 || resp.status === 410) {
        await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
        gone++; okSend = true;
      } else if (resp.ok || resp.status === 201) { sent++; okSend = true; }
      else failed++;
    } catch (e) { failed++; }
    if (okSend) await env.DB.prepare("INSERT OR IGNORE INTO guali_sent(endpoint, day) VALUES(?,?)").bind(s.endpoint, dayKey).run();
  }
  return { sent, gone, failed, due, ...(detail || {}) };
}
