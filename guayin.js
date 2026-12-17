/* 易問「卦音」共用模組（2026-12-17）
   每一卦，都有自己的聲音：六爻變成旋律，陽爻高音、陰爻低音。
   音階：宮調五聲音階（宮=D），由下爻到上爻依序宮・商・角・徵・羽・宮′；
   陽爻升一階（高一音、音量大、金色高波），陰爻守本位（低一音、音量小、松綠低波）。
   樂章約 30 秒：0–4 低音鋪底和弦 → 4–16 六爻旋律第一輪（每爻 2 秒）
   → 16–25 第二輪加花（倚音＋八度泛音，每爻 1.5 秒）→ 25–30 收尾泛音。
   古琴感合成：泛音列撥弦包絡＋指甲噪聲＋卷積殘響＋回聲延遲，全部 WebAudio、無音檔。
   音效開關沿用站上設定（localStorage yw-sound / window.__ywMuted）：
   關閉時按播放走「靜音波形」——波形照樣逐爻亮起走完，並提示可一鍵開啟音效。 */
(function () {
  "use strict";
  var DEG_SEMI = [0, 2, 4, 7, 9, 12, 14, 16, 19];           /* 宮商角徵羽宮′商′角′徵′ */
  var DEG_NAME = ["宮", "商", "角", "徵", "羽", "宮′", "商′", "角′", "徵′"];
  var BASE = 293.66;                                        /* 宮 = D4 */
  var TOTAL = 30;
  var LINE_LBL = ["初", "二", "三", "四", "五", "上"];
  var LINE_LBL_EN = ["1st", "2nd", "3rd", "4th", "5th", "Top"];

  function notesOf(bits) {
    return bits.map(function (b, i) {
      var idx = i + (b ? 1 : 0);
      return { i: i, yang: !!b, idx: idx, name: DEG_NAME[idx],
               freq: BASE * Math.pow(2, DEG_SEMI[idx] / 12),
               amp: b ? 0.5 : 0.26 };
    });
  }
  function langOf(el, opts) {
    if (opts && opts.lang) return opts.lang;
    if (el && el.dataset && el.dataset.lang) return el.dataset.lang;
    try { if (localStorage.getItem("yw-lang") === "en") return "en"; } catch (e) {}
    return (document.documentElement.lang || "").indexOf("en") === 0 ? "en" : "zh";
  }
  var T = {
    zh: { title: "卦音", sub: "約 30 秒・六爻成歌",
      story: "每一卦，都有自己的聲音。三千年來卦是用看的——這次陽爻唱高音、陰爻唱低音，由下爻到上爻，卦象自己唱給你聽。",
      slogan: "不用等老師，現在就問；卦象會自己開口。先聽，再讀下面的解讀。",
      play: "▶ 聽這一卦", pause: "❚❚ 暫停", resume: "▶ 繼續", stop: "■ 停止", replay: "↻ 再聽一次",
      legend: "金色高波是陽爻、松綠低波是陰爻；紅點是變爻，聲音裡會多一聲回響。",
      muted: "音效目前關閉——先看波形走完這一卦；想聽見聲音，",
      unmute: "開啟音效", iphone: "iPhone 側邊靜音開關開著時不會出聲。",
      aria: function (nm) { return "卦音波形" + (nm ? "：" + nm + "卦" : "") + "，六爻由下到上"; } },
    en: { title: "Gua Sound", sub: "≈30 seconds · six lines, one song",
      story: "Every hexagram has its own voice. For three thousand years hexagrams were read with the eyes — now yang lines sing high, yin lines sing low, from the bottom line to the top.",
      slogan: "No need to wait for a teacher — ask now, and let the hexagram speak first. Listen, then read.",
      play: "▶ Listen to this hexagram", pause: "❚❚ Pause", resume: "▶ Resume", stop: "■ Stop", replay: "↻ Play again",
      legend: "Tall gold waves are yang lines; low pine-green waves are yin lines. A red dot marks a changing line — listen for its echo.",
      muted: "Sound is off — watch the waveform play through, or ",
      unmute: "turn sound on", iphone: "On iPhone, the side silent switch mutes this too.",
      aria: function (nm) { return "Gua Sound waveform" + (nm ? " for hexagram " + nm : "") + ", six lines bottom to top"; } }
  };

  var CSS = "" +
  ".gy{--gy-yang:#dfc082;--gy-yin:#7fb08e;--gy-ink:inherit;margin:18px auto 6px;max-width:760px;text-align:left}" +
  "html[data-theme=light] .gy{--gy-yang:#8a5a14;--gy-yin:#2e5c46}" +
  ".gy-head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}" +
  ".gy-title{font-size:1.35rem;font-weight:700;letter-spacing:.34em}" +
  ".gy-sub{font-size:.82rem;letter-spacing:.14em;opacity:.72}" +
  ".gy-story{margin:6px 0 2px;font-size:.95rem;line-height:1.85;max-width:62ch}" +
  ".gy-slogan{margin:2px 0 0;font-size:.95rem;font-weight:700;letter-spacing:.04em}" +
  ".gy-wave{display:block;width:100%;height:104px;margin-top:8px}" +
  ".gy-wave rect{opacity:.42;transition:opacity .35s ease}" +
  ".gy-wave g.done rect{opacity:.8}" +
  ".gy-wave g.on rect{opacity:1}" +
  ".gy-wave g.on{filter:drop-shadow(0 0 5px rgba(223,192,130,.55))}" +
  "html[data-theme=light] .gy-wave g.on{filter:drop-shadow(0 0 4px rgba(138,90,20,.45))}" +
  ".gy-lbls{display:flex;margin-top:2px}" +
  ".gy-lbls span{flex:1;text-align:center;font-size:12px;letter-spacing:.06em;opacity:.66;transition:opacity .3s}" +
  ".gy-lbls span.on{opacity:1;font-weight:700}" +
  ".gy-bar{height:2px;background:rgba(150,140,110,.28);margin:12px 0 10px;position:relative}" +
  ".gy-bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--gy-yang)}" +
  ".gy-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}" +
  ".gy-btn{min-height:48px;padding:10px 22px;border-radius:6px;cursor:pointer;font-family:inherit;" +
  "font-size:.98rem;letter-spacing:.14em;background:#22362e;color:#e8d5a8;border:1px solid rgba(217,201,163,.75);" +
  "box-shadow:inset 0 0 0 3px #22362e,inset 0 0 0 4px rgba(217,201,163,.4)}" +
  "html[data-theme=light] .gy-btn{background:#1e3a2f;color:#f4efe6;box-shadow:inset 0 0 0 3px #1e3a2f,inset 0 0 0 4px rgba(244,239,230,.4)}" +
  ".gy-btn:active{transform:scale(.97)}" +
  ".gy-stop{min-height:48px;padding:10px 16px;border-radius:6px;cursor:pointer;font-family:inherit;" +
  "font-size:.9rem;letter-spacing:.1em;background:transparent;color:inherit;border:1px solid rgba(150,140,110,.55)}" +
  ".gy-time{font-size:.85rem;letter-spacing:.1em;opacity:.75;font-variant-numeric:tabular-nums}" +
  ".gy-note{margin-top:8px;font-size:.82rem;line-height:1.7;opacity:.78}" +
  ".gy-note button{min-height:44px;padding:4px 12px;margin-left:2px;border-radius:6px;cursor:pointer;" +
  "font-family:inherit;font-size:.85rem;background:transparent;color:inherit;border:1px solid rgba(150,140,110,.6)}" +
  ".gy-en .gy-title{letter-spacing:.06em}.gy-en .gy-btn{letter-spacing:.03em}" +
  "@media (prefers-reduced-motion:reduce){.gy-wave rect,.gy-lbls span{transition:none}.gy-wave g.on{filter:none}}";
  function injectCSS() {
    if (document.getElementById("guayin-css")) return;
    var s = document.createElement("style"); s.id = "guayin-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* 波形幾何：每爻一段，段內 9 根柱，包絡像撥弦後的振幅 */
  function barHeights(yang) {
    var max = yang ? 46 : 17, hs = [];
    for (var k = 0; k < 9; k++) {
      var env = Math.sin(Math.PI * (k + 0.5) / 9);
      var wob = 0.72 + 0.28 * Math.sin(k * 2.3 + (yang ? 0 : 1.4));
      hs.push(Math.max(3, max * env * wob));
    }
    return hs;
  }
  function waveSVG(bits, moving, aria) {
    var W = 600, H = 120, mid = 56, seg = W / 6, out = "";
    bits.forEach(function (b, i) {
      var hs = barHeights(b), x0 = i * seg + 10, bw = (seg - 20) / 9;
      out += '<g data-gy-seg="' + i + '">';
      hs.forEach(function (h, k) {
        out += '<rect x="' + (x0 + k * bw + 1).toFixed(1) + '" y="' + (mid - h).toFixed(1) +
               '" width="' + (bw - 2).toFixed(1) + '" height="' + (h * 2).toFixed(1) +
               '" rx="2" fill="var(' + (b ? "--gy-yang" : "--gy-yin") + ')"/>';
      });
      if (moving && moving[i])
        out += '<circle cx="' + (i * seg + seg / 2) + '" cy="108" r="4" fill="#de6652"/>';
      out += "</g>";
    });
    out += '<line x1="0" y1="' + mid + '" x2="' + W + '" y2="' + mid +
           '" stroke="rgba(150,140,110,.35)" stroke-width="1"/>';
    return '<svg class="gy-wave" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="' +
           aria.replace(/"/g, "") + '">' + out + "</svg>";
  }
  /* 分享圖卡用：在 canvas 上畫同一組六爻波形（深色底，金／松綠） */
  function drawWave(x, cx, topY, w, h, bits, moving) {
    var seg = w / 6, mid = topY + h / 2;
    x.save();
    x.strokeStyle = "rgba(217,201,163,.35)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx - w / 2, mid); x.lineTo(cx + w / 2, mid); x.stroke();
    bits.forEach(function (b, i) {
      var hs = barHeights(b), scale = (h / 2 - 6) / 46;
      var x0 = cx - w / 2 + i * seg + seg * 0.12, bw = (seg * 0.76) / 9;
      x.fillStyle = b ? "#dfc082" : "#7fb08e";
      hs.forEach(function (hh, k) {
        var bh = Math.max(4, hh * scale);
        x.beginPath();
        if (x.roundRect) x.roundRect(x0 + k * bw + 1, mid - bh, bw - 2, bh * 2, 3);
        else x.rect(x0 + k * bw + 1, mid - bh, bw - 2, bh * 2);
        x.fill();
      });
      if (moving && moving[i]) {
        x.fillStyle = "#de6652";
        x.beginPath(); x.arc(cx - w / 2 + i * seg + seg / 2, topY + h + 14, 6, 0, 7); x.fill();
      }
    });
    x.restore();
    return topY + h + (moving && moving.some(Boolean) ? 26 : 8);
  }

  /* ---------- WebAudio 樂章 ---------- */
  var activePlayer = null;
  function impulse(ctx, dur, decay) {
    var rate = ctx.sampleRate, len = rate * dur;
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function buildGraph(ctx) {
    var master = ctx.createGain(); master.gain.value = 0.9;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    var verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 2.8, 2.6);
    var verbGain = ctx.createGain(); verbGain.gain.value = 0.34;
    verb.connect(verbGain); verbGain.connect(master);
    var delay = ctx.createDelay(1); delay.delayTime.value = 0.29;
    var fb = ctx.createGain(); fb.gain.value = 0.26;
    var dGain = ctx.createGain(); dGain.gain.value = 0.13;
    delay.connect(fb); fb.connect(delay); delay.connect(dGain); dGain.connect(master);
    return { master: master, verb: verb, delay: delay };
  }
  /* 古琴撥弦：泛音列＋快速起音＋指甲噪聲，低音衰減慢、高音衰減快 */
  function pluck(ctx, g, freq, t, amp, decay) {
    var out = ctx.createGain(); out.gain.value = 1;
    out.connect(g.master); out.connect(g.verb); out.connect(g.delay);
    var parts = [[1, 1], [2, 0.55], [3, 0.3], [4, 0.15], [5, 0.07]];
    parts.forEach(function (p, pi) {
      var o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.value = freq * p[0];
      var a = amp * p[1], dec = decay / (1 + pi * 0.55);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(Math.max(a, 0.0002), t + 0.008);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(gn); gn.connect(out);
      o.start(t); o.stop(t + dec + 0.1);
    });
    /* 指甲觸弦的短噪聲 */
    var nb = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    var nd = nb.getChannelData(0);
    for (var i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    var ns = ctx.createBufferSource(); ns.buffer = nb;
    var nf = ctx.createBiquadFilter(); nf.type = "bandpass";
    nf.frequency.value = Math.min(4200, freq * 6); nf.Q.value = 0.9;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.16, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(t);
  }
  function harmonic(ctx, g, freq, t, amp, decay) {   /* 泛音：純正弦、高八度以上、長尾 */
    var o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(amp, t + 0.03);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(gn); gn.connect(g.master); gn.connect(g.verb);
    o.start(t); o.stop(t + decay + 0.1);
  }
  function pad(ctx, g, freqs, t0, t1, peak) {        /* 鋪底和弦：慢起慢落，過低通 */
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 820;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(2.2, (t1 - t0) / 2));
    gn.gain.setValueAtTime(peak, Math.max(t0, t1 - 1.6));
    gn.gain.exponentialRampToValueAtTime(0.0001, t1);
    f.connect(gn); gn.connect(g.master); gn.connect(g.verb);
    freqs.forEach(function (fr) {
      [-4, 3].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = "triangle";
        o.frequency.value = fr; o.detune.value = det;
        o.connect(f); o.start(t0); o.stop(t1 + 0.1);
      });
    });
  }
  function schedule(ctx, g, bits, moving) {
    var t0 = ctx.currentTime + 0.08, notes = notesOf(bits);
    var D2 = BASE / 4, D3 = BASE / 2, A3 = BASE * 0.75, B3 = BASE * Math.pow(2, 9 / 12) / 2;
    /* 0–4 前奏：低音＋鋪底，宮、徵先探頭 */
    pluck(ctx, g, D2, t0, 0.42, 4.5);
    pad(ctx, g, [D3, A3, BASE], t0, t0 + 10, 0.045);
    pluck(ctx, g, BASE, t0 + 1.3, 0.16, 2.4);
    pluck(ctx, g, BASE * 1.5, t0 + 2.7, 0.14, 2.4);
    /* 4–16 第一輪：每爻 2 秒，下卦／上卦換鋪底 */
    pad(ctx, g, [A3, BASE * 1.5], t0 + 10, t0 + 16, 0.04);
    notes.forEach(function (n, i) {
      var t = t0 + 4 + i * 2;
      if (i === 0 || i === 3) pluck(ctx, g, i === 0 ? D2 : D3 * 0.75, t, 0.3, 3.6);
      pluck(ctx, g, n.freq, t, n.amp, 2.6);
      pluck(ctx, g, n.freq / 2, t, n.amp * 0.28, 2.2);
      if (moving && moving[i]) harmonic(ctx, g, n.freq * 3, t + 0.5, 0.05, 1.8);
    });
    /* 16–25 第二輪加花：倚音＋主音＋八度泛音，變爻回聲 */
    pad(ctx, g, [B3, D3, BASE * Math.pow(2, 4 / 12)], t0 + 16, t0 + 25, 0.038);
    notes.forEach(function (n, i) {
      var t = t0 + 16 + i * 1.5;
      var grace = BASE * Math.pow(2, DEG_SEMI[Math.min(n.idx + 1, 8)] / 12);
      pluck(ctx, g, grace, t - 0.22, n.amp * 0.32, 0.9);
      pluck(ctx, g, n.freq, t, n.amp * 1.08, 2.2);
      harmonic(ctx, g, n.freq * 2, t + 0.06, 0.055, 1.6);
      if (moving && moving[i]) pluck(ctx, g, n.freq, t + 0.75, n.amp * 0.4, 1.6);
    });
    /* 25–30 收尾：低音歸宮＋泛音琶音，餘韻散盡 */
    pluck(ctx, g, D2, t0 + 25, 0.4, 5);
    pad(ctx, g, [D3, A3, BASE], t0 + 25, t0 + 30, 0.042);
    [2, 3, 4, 6].forEach(function (mult, k) {
      harmonic(ctx, g, BASE * mult / 2 * 2, t0 + 25.4 + k * 1.05, 0.075 - k * 0.012, 3.4 - k * 0.4);
    });
    return t0;
  }
  function segAt(elapsed) {   /* 回傳 {round, line}；line=-1 前奏/收尾 */
    if (elapsed < 4) return { round: 0, line: -1 };
    if (elapsed < 16) return { round: 1, line: Math.floor((elapsed - 4) / 2) };
    if (elapsed < 25) return { round: 2, line: Math.floor((elapsed - 16) / 1.5) };
    return { round: 3, line: -1 };
  }
  function fmt(s) { s = Math.max(0, Math.min(TOTAL, Math.floor(s)));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function isMuted() {
    if (typeof window.__ywMuted === "boolean") return window.__ywMuted;
    try { return localStorage.getItem("yw-sound") === "off"; } catch (e) { return false; }
  }

  function mount(el, opts) {
    if (!el) return null;
    injectCSS();
    opts = opts || {};
    var bits = (opts.bits || (el.dataset.bits || "").split("").map(Number)).slice(0, 6);
    while (bits.length < 6) bits.push(0);
    var moving = opts.moving || bits.map(function () { return false; });
    var lang = langOf(el, opts), t = T[lang] || T.zh;
    var notes = notesOf(bits);
    var lbls = (lang === "en" ? LINE_LBL_EN : LINE_LBL).map(function (L, i) {
      return "<span data-gy-lbl=\"" + i + "\">" + L + "・" + notes[i].name + "</span>";
    }).join("");
    el.classList.add("gy"); if (lang === "en") el.classList.add("gy-en");
    el.innerHTML =
      '<div class="gy-head"><span class="gy-title">' + t.title + '</span>' +
      '<span class="gy-sub">' + t.sub + (opts.name ? "・" + opts.name + (lang === "en" ? "" : "卦") : "") + "</span></div>" +
      '<p class="gy-story">' + t.story + "</p>" +
      (opts.variant === "result" ? '<p class="gy-slogan">' + t.slogan + "</p>" : "") +
      waveSVG(bits, moving, t.aria(opts.name || "")) +
      '<div class="gy-lbls">' + lbls + "</div>" +
      '<div class="gy-bar"><i></i></div>' +
      '<div class="gy-row"><button type="button" class="gy-btn">' + t.play + "</button>" +
      '<button type="button" class="gy-stop" style="display:none">' + t.stop + "</button>" +
      '<span class="gy-time">0:00 / 0:30</span></div>' +
      '<div class="gy-note gy-legend">' + t.legend + " " + t.iphone + "</div>" +
      '<div class="gy-note gy-muted" style="display:none">' + t.muted +
      '<button type="button" class="gy-unmute">' + t.unmute + "</button></div>";

    var btn = el.querySelector(".gy-btn"), stopBtn = el.querySelector(".gy-stop");
    var timeEl = el.querySelector(".gy-time"), barEl = el.querySelector(".gy-bar i");
    var mutedEl = el.querySelector(".gy-muted");
    var segs = el.querySelectorAll("[data-gy-seg]"), lblEls = el.querySelectorAll("[data-gy-lbl]");
    var player = { el: el, bits: bits, state: "idle", ctx: null, graph: null,
                   startCtx: 0, raf: 0, silent: false, silentStart: 0, silentAcc: 0, elapsed: 0 };

    function paint(elapsed) {
      var s = segAt(elapsed);
      segs.forEach(function (gEl, i) {
        gEl.classList.toggle("on", i === s.line || s.round === 3);
        gEl.classList.toggle("done", s.round === 2 || (s.round === 1 && i < s.line));
      });
      lblEls.forEach(function (l, i) { l.classList.toggle("on", i === s.line); });
      barEl.style.width = (Math.min(elapsed, TOTAL) / TOTAL * 100) + "%";
      timeEl.textContent = fmt(elapsed) + " / 0:30";
    }
    function resetUI(label) {
      player.state = "idle"; player.elapsed = 0;
      btn.textContent = label || t.play;
      stopBtn.style.display = "none";
      segs.forEach(function (gEl) { gEl.classList.remove("on", "done"); });
      lblEls.forEach(function (l) { l.classList.remove("on"); });
      barEl.style.width = "0"; timeEl.textContent = "0:00 / 0:30";
    }
    function teardown(fade) {
      cancelAnimationFrame(player.raf);
      if (player.ctx) {
        var ctx = player.ctx, g = player.graph;
        player.ctx = null; player.graph = null;
        try {
          if (fade && g) g.master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
          setTimeout(function () { try { ctx.close(); } catch (e) {} }, fade ? 220 : 0);
        } catch (e) { try { ctx.close(); } catch (e2) {} }
      }
      if (activePlayer === player) activePlayer = null;
    }
    player.stop = function () { teardown(true); resetUI(); };
    function tick() {
      if (player.state !== "playing") return;
      var elapsed = player.silent
        ? player.silentAcc + (performance.now() - player.silentStart) / 1000
        : player.ctx.currentTime - player.startCtx;
      player.elapsed = elapsed;
      if (elapsed >= TOTAL) {
        teardown(false);
        player.state = "ended";
        btn.textContent = t.replay; stopBtn.style.display = "none";
        paint(TOTAL);
        return;
      }
      paint(elapsed);
      player.raf = requestAnimationFrame(tick);
    }
    function start() {
      if (activePlayer && activePlayer !== player) activePlayer.stop();
      activePlayer = player;
      player.silent = isMuted();
      mutedEl.style.display = player.silent ? "" : "none";
      if (player.silent) {
        player.silentAcc = 0; player.silentStart = performance.now();
      } else {
        try {
          player.ctx = new (window.AudioContext || window.webkitAudioContext)();
          if (player.ctx.state === "suspended") player.ctx.resume();
          player.graph = buildGraph(player.ctx);
          player.startCtx = schedule(player.ctx, player.graph, bits, moving);
        } catch (e) {   /* 無 WebAudio：退回靜音波形，不卡住 */
          player.silent = true; player.silentAcc = 0; player.silentStart = performance.now();
        }
      }
      player.state = "playing";
      btn.textContent = t.pause; stopBtn.style.display = "";
      try { if (window.gtag) gtag("event", "guayin_play",
        { source: opts.variant || "gua", gua_n: opts.n || 0, silent: player.silent }); } catch (e) {}
      tick();
    }
    btn.addEventListener("click", function () {
      if (player.state === "playing") {
        player.state = "paused";
        cancelAnimationFrame(player.raf);
        if (player.silent) player.silentAcc = player.elapsed;
        else if (player.ctx) player.ctx.suspend();
        btn.textContent = t.resume;
      } else if (player.state === "paused") {
        player.state = "playing";
        if (player.silent) player.silentStart = performance.now();
        else if (player.ctx) player.ctx.resume();
        btn.textContent = t.pause;
        tick();
      } else start();
    });
    stopBtn.addEventListener("click", function () { player.stop(); });
    var un = el.querySelector(".gy-unmute");
    if (un) un.addEventListener("click", function () {
      window.__ywMuted = false;
      try { localStorage.setItem("yw-sound", "on"); } catch (e) {}
      var tg = document.getElementById("soundToggle");
      if (tg) tg.classList.add("on");
      player.stop(); start();
    });
    el._guayin = player;
    return player;
  }

  function autoMount() {
    document.querySelectorAll("[data-guayin]").forEach(function (el) {
      if (el._guayin) return;
      mount(el, { name: el.dataset.name || "", n: +(el.dataset.n || 0),
                  variant: el.dataset.variant || "gua" });
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();

  window.GuaYin = { mount: mount, drawWave: drawWave, notes: notesOf, TOTAL: TOTAL,
    _state: function () {
      var p = activePlayer;
      return p ? { state: p.state, elapsed: p.elapsed, silent: p.silent,
                   ctxState: p.ctx ? p.ctx.state : null } : { state: "none" };
    } };
})();
