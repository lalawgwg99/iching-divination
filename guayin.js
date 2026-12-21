/* 易問「卦音」共用模組（2026-12-17，音樂優化版：固定 80 BPM 拍格＋和弦進行）
   每一卦，都有自己的聲音：六爻變成旋律，陽爻高音、陰爻低音。
   音階：宮調五聲音階（宮=D），由下爻到上爻依序宮・商・角・徵・羽・宮′；
   陽爻升一階（高一音、音量大、金色高波），陰爻守本位（低一音、音量小、松綠低波）。
   作曲（2026-12-17 音樂優化）：固定 80 BPM（一拍 0.75 秒、全曲 40 拍），
   所有音符對齊拍格（半拍為最小單位），不再有任意延遲的音效拼湊感。
   和弦進行 I–V–vi–IV（D–A–Bm–G，宮調）逐爻推進：低音根音＋分解和弦＋
   根五度鋪底，樂句有呼吸與終止式；第一輪尾停在 V（半終止、懸著），
   第二輪加花後回 I，收尾主爻音歸宮。旋律音色＝柔和撥弦＋持續歌唱體
   （慢起音、顫音、樂句力度弧線：漸強至五爻再收），陽爻升一階較亮、
   陰爻守本位較柔，變爻在正拍上回聲。64 卦音高序列互不相同。
   結構：0 拍主爻亮相→1–6 拍六爻動機→7 拍換氣→8–19 拍第一輪（每爻
   2 拍）→20–31 拍第二輪加花→32–39 拍歸宮收尾。
   分享帶聲音：renderWav() 用 OfflineAudioContext 離線渲染同一份樂章成
   WAV（16-bit mono 22050Hz，30 秒約 1.3MB；瀏覽器無內建 MP3 編碼器，
   WAV 免編碼器、LINE／相簿都收得下，代價是檔案較大）。
   合成：柔和撥弦（低通、慢起音、弱指甲噪聲）＋持續體顫音＋卷積殘響
   （濕聲收斂）＋半拍同步延遲，全部 WebAudio、無音檔。
   音效開關沿用站上設定（localStorage yw-sound / window.__ywMuted）：
   關閉時按播放走「靜音波形」——波形照樣逐爻亮起走完，並提示可一鍵開啟音效。 */
(function () {
  "use strict";
  var DEG_SEMI = [0, 2, 4, 7, 9, 12, 14, 16, 19];           /* 宮商角徵羽宮′商′角′徵′ */
  var DEG_NAME = ["宮", "商", "角", "徵", "羽", "宮′", "商′", "角′", "徵′"];
  var DEG_NAME_EN = ["Gong", "Shang", "Jue", "Zhi", "Yu", "Gong′", "Shang′", "Jue′", "Zhi′"];
  var BASE = 293.66;                                        /* 宮 = D4 */
  var TOTAL = 30;
  var LINE_LBL = ["初", "二", "三", "四", "五", "上"];
  var LINE_LBL_EN = ["1st", "2nd", "3rd", "4th", "5th", "Top"];

  function notesOf(bits) {
    return bits.map(function (b, i) {
      var idx = i + (b ? 1 : 0);
      return { i: i, yang: !!b, idx: idx, name: (window.LANG === "en" ? DEG_NAME_EN : DEG_NAME)[idx],
               freq: BASE * Math.pow(2, DEG_SEMI[idx] / 12),
               amp: b ? 0.42 : 0.3 };
    });
  }
  /* 時間軸：固定 80 BPM，一拍 0.75 秒、全曲 40 拍＝30 秒。
     0 拍主爻亮相、1–6 拍動機、7 拍換氣、8–19 第一輪、20–31 第二輪、32–39 收尾。 */
  var BEAT = 0.75;
  var HOOK_MOTIF_AT = 1 * BEAT, HOOK_SLOT = BEAT;
  var R1_AT = 8 * BEAT, R1_SLOT = 2 * BEAT, R2_AT = 20 * BEAT, R2_SLOT = 2 * BEAT,
      OUT_AT = 32 * BEAT;
  /* 主爻：變爻優先（這一卦正在變的那一爻最有代表性），否則五爻君位，
     再否則最高陽爻，全陰取二爻（坤卦主爻在二）。 */
  function mainLineOf(bits, moving) {
    if (moving) for (var i = 0; i < 6; i++) if (moving[i]) return i;
    if (bits[4]) return 4;
    for (var j = 5; j >= 0; j--) if (bits[j]) return j;
    return 1;
  }
  /* 動機表：音高輪廓＋拍格位置（每爻正拍落點，陽爻 accent、變爻回聲）。
     schedule() 照這張表演奏，驗證腳本也讀這張表——聽到的就是表上的。 */
  function motifOf(bits, moving) {
    var notes = notesOf(bits), ml = mainLineOf(bits, moving);
    function row(at, slot) {
      return notes.map(function (n, i) {
        return { line: i, idx: n.idx, name: n.name, yang: n.yang,
                 moving: !!(moving && moving[i]),
                 at: +(at + i * slot).toFixed(3),
                 accent: n.yang, echo: !!(moving && moving[i]) };
      });
    }
    return { mainLine: ml, mainIdx: notes[ml].idx, mainName: notes[ml].name,
             hook: row(HOOK_MOTIF_AT, HOOK_SLOT),
             round1: row(R1_AT, R1_SLOT),
             round2: row(R2_AT, R2_SLOT) };
  }
  /* 和弦進行 I–V–vi–IV（D–A–Bm–G）：每爻一個和弦，半音數相對 D3。
     root＝低音根音、pad＝根＋五度鋪底（開放音程不跟五聲旋律打架）、
     arp＝分解和弦音（根・三・五・八度）。第一輪尾停 V 半終止，
     第二輪尾回 I 完全終止。 */
  var CHORDS = {
    D:  { root: 0,  pad: [0, 7],  arp: [0, 4, 7, 12] },
    A:  { root: -5, pad: [-5, 2], arp: [-5, -1, 2, 7] },
    Bm: { root: -3, pad: [-3, 4], arp: [-3, 0, 4, 9] },
    G:  { root: -7, pad: [-7, 0], arp: [-7, -3, 0, 5] }
  };
  var PROG1 = ["D", "A", "Bm", "G", "D", "A"];
  var PROG2 = ["D", "A", "Bm", "G", "D", "D"];
  function semiFreq(semi) { return (BASE / 2) * Math.pow(2, semi / 12); }
  /* 樂句力度弧線：由初爻漸強、五爻最亮、上爻收束 */
  var ARC = [0.86, 0.93, 1.0, 1.05, 1.1, 0.96];
  function langOf(el, opts) {
    if (opts && opts.lang) return opts.lang;
    if (el && el.dataset && el.dataset.lang) return el.dataset.lang;
    try { if (localStorage.getItem("yw-lang") === "en") return "en"; } catch (e) {}
    return (document.documentElement.lang || "").indexOf("en") === 0 ? "en" : "zh";
  }
  var T = {
    zh: { title: "卦音", sub: "約 30 秒・六爻成歌",
      story: "陽爻高音、陰爻低音，由下往上唱給你聽。",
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
    var master = ctx.createGain(); master.gain.value = 0.85;   /* 留 headroom，WAV 不削波 */
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    var verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 3.2, 2.2);
    var verbGain = ctx.createGain(); verbGain.gain.value = 0.22;
    verb.connect(verbGain); verbGain.connect(master);
    /* 延遲同步半拍（80 BPM 的八分音符），回授過低通、越回越暗，不搶旋律 */
    var delay = ctx.createDelay(1); delay.delayTime.value = BEAT / 2;
    var fb = ctx.createGain(); fb.gain.value = 0.16;
    var fbF = ctx.createBiquadFilter(); fbF.type = "lowpass"; fbF.frequency.value = 1600;
    var dGain = ctx.createGain(); dGain.gain.value = 0.06;
    delay.connect(fbF); fbF.connect(fb); fb.connect(delay);
    delay.connect(dGain); dGain.connect(master);
    return { master: master, verb: verb, delay: delay };
  }
  /* 柔和撥弦：泛音列收斂＋整體低通＋慢起音，指甲噪聲只留一點觸弦感 */
  function pluck(ctx, g, freq, t, amp, decay) {
    var out = ctx.createGain(); out.gain.value = 1;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = Math.min(2600, freq * 4.5); lp.Q.value = 0.4;
    lp.connect(g.master); lp.connect(g.verb); lp.connect(g.delay);
    out.connect(lp);
    var parts = [[1, 1], [2, 0.38], [3, 0.14], [4, 0.05]];
    parts.forEach(function (p, pi) {
      var o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.value = freq * p[0];
      var a = amp * p[1], dec = decay / (1 + pi * 0.55);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(Math.max(a, 0.0002), t + 0.018);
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
    ng.gain.setValueAtTime(amp * 0.05, t);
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
  /* 旋律歌唱體：撥弦起音後接持續三角波，慢起、顫音漸入、句尾自然收——
     音符之間連得起來，是樂句不是一顆顆音效。dur＝這一爻佔的拍長（秒）。 */
  function sing(ctx, g, freq, t, amp, dur, yang) {
    pluck(ctx, g, freq, t, amp, Math.max(1.6, dur * 1.15));
    var o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = freq;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.value = Math.min(1800, freq * 3);
    var gn = ctx.createGain(), peak = amp * (yang ? 0.34 : 0.3);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(peak, t + 0.14);
    gn.gain.setValueAtTime(peak, t + Math.max(0.16, dur - 0.34));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.28);
    var lfo = ctx.createOscillator(); lfo.frequency.value = 4.6;
    var lfoG = ctx.createGain();
    lfoG.gain.setValueAtTime(0, t);
    lfoG.gain.linearRampToValueAtTime(2.6, t + Math.min(0.9, dur));
    lfo.connect(lfoG); lfoG.connect(o.detune);
    o.connect(lp); lp.connect(gn); gn.connect(g.master); gn.connect(g.verb);
    o.start(t); o.stop(t + dur + 0.4); lfo.start(t); lfo.stop(t + dur + 0.4);
  }
  /* 低音根音：正弦＋三角波，慢起慢落，墊在樂句下面 */
  function bass(ctx, g, freq, t, amp, dur) {
    [[freq, "sine", 1], [freq * 2, "triangle", 0.22]].forEach(function (p) {
      var o = ctx.createOscillator(); o.type = p[1]; o.frequency.value = p[0];
      var gn = ctx.createGain(), a = amp * p[2];
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(a, t + 0.05);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn); gn.connect(g.master); gn.connect(g.verb);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function pad(ctx, g, freqs, t0, t1, peak) {        /* 鋪底和弦：慢起慢落，過低通 */
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 640;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.9, (t1 - t0) / 2));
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
  /* 伴奏一格：低音根音（正拍）＋分解和弦（半拍交錯）＋根五度鋪底。
     beats＝這一格佔幾拍；音量壓在旋律之下。 */
  function accompany(ctx, g, chordName, t, beats, level) {
    var c = CHORDS[chordName], dur = beats * BEAT;
    bass(ctx, g, semiFreq(c.root), t, 0.3 * level, dur + BEAT * 0.6);
    pad(ctx, g, c.pad.map(semiFreq), t, t + dur + BEAT * 0.5, 0.032 * level);
    var steps = Math.round(beats * 2);
    for (var k = 1; k < steps; k++) {
      var tone = c.arp[[2, 1, 3, 2][k % 4]];
      pluck(ctx, g, semiFreq(tone + 12), t + k * BEAT / 2,
            0.055 * level, 1.1);
    }
  }
  function schedule(ctx, g, bits, moving, startAt) {
    var t0 = (startAt != null ? startAt : ctx.currentTime + 0.08);
    var notes = notesOf(bits), motif = motifOf(bits, moving);
    var main = notes[motif.mainLine];
    /* 0 拍主爻亮相：主音歌唱＋主和弦墊底，先讓人記住這一卦的聲音 */
    accompany(ctx, g, "D", t0, 1, 0.9);
    sing(ctx, g, main.freq, t0, 0.44, BEAT, main.yang);
    if (main.yang) harmonic(ctx, g, main.freq * 2, t0, 0.04, 1.6);
    /* 1–6 拍六爻動機：每爻一拍，和弦逐爻走 I–V–vi–IV–I–V，
       陽爻亮、陰爻柔，變爻半拍後輕回聲 */
    motif.hook.forEach(function (m, i) {
      var n = notes[i], t = t0 + m.at;
      accompany(ctx, g, PROG1[i], t, 1, 0.75);
      sing(ctx, g, n.freq, t, n.amp * ARC[i], BEAT, n.yang);
      if (m.moving) pluck(ctx, g, n.freq, t + BEAT / 2, n.amp * 0.32, 1.0);
    });
    /* 7 拍換氣：分解和弦上行，把動機送進第一輪 */
    [0, 4, 7, 12].forEach(function (semi, k) {
      pluck(ctx, g, semiFreq(semi + 12), t0 + 7 * BEAT + k * BEAT / 4, 0.06, 1.2);
    });
    bass(ctx, g, semiFreq(0), t0 + 7 * BEAT, 0.22, BEAT * 1.4);
    /* 8–19 拍第一輪：每爻 2 拍完整唱，和弦 I–V–vi–IV–I–V，
       句尾停在屬和弦懸著；變爻在第二拍正拍回聲 */
    motif.round1.forEach(function (m, i) {
      var n = notes[i], t = t0 + m.at;
      accompany(ctx, g, PROG1[i], t, 2, 1);
      sing(ctx, g, n.freq, t, n.amp * ARC[i], 2 * BEAT, n.yang);
      if (n.yang) harmonic(ctx, g, n.freq * 2, t, 0.032, 1.8);
      if (m.moving) pluck(ctx, g, n.freq, t + BEAT, n.amp * 0.38, 1.4);
    });
    /* 20–31 拍第二輪加花：半拍倚音滑入主音、第二拍鄰音應答，
       輪廓不變；和弦尾回 I，樂句落定。變爻回聲優先於鄰音。 */
    motif.round2.forEach(function (m, i) {
      var n = notes[i], t = t0 + m.at;
      accompany(ctx, g, PROG2[i], t, 2, 1);
      var grace = BASE * Math.pow(2, DEG_SEMI[Math.min(n.idx + 1, 8)] / 12);
      pluck(ctx, g, grace, t - BEAT / 2, n.amp * 0.26, 0.9);
      sing(ctx, g, n.freq, t, n.amp * 1.06 * ARC[i], 2 * BEAT, n.yang);
      if (m.moving) pluck(ctx, g, n.freq, t + BEAT, n.amp * 0.38, 1.4);
      else if (n.yang) pluck(ctx, g, n.freq * 1.5, t + BEAT, 0.09, 1.2);
      else pluck(ctx, g,
        BASE * Math.pow(2, DEG_SEMI[Math.max(n.idx - 1, 0)] / 12),
        t + BEAT, 0.08, 1.2);
    });
    /* 32–39 拍收尾：主爻音歸位、和弦歸 I，泛音在拍點上慢慢散開 */
    accompany(ctx, g, "D", t0 + OUT_AT, 4, 0.95);
    sing(ctx, g, main.freq, t0 + OUT_AT, 0.42, 4 * BEAT, main.yang);
    bass(ctx, g, semiFreq(-12), t0 + OUT_AT, 0.26, 6 * BEAT);
    /* 36 拍落回宮音：最後一聲是「家」，餘韻托到曲終不提早消失 */
    sing(ctx, g, BASE, t0 + OUT_AT + 4 * BEAT, 0.36, 3.4 * BEAT, false);
    accompany(ctx, g, "D", t0 + OUT_AT + 4 * BEAT, 4, 0.8);
    [2, 3, 4].forEach(function (mult, k) {
      harmonic(ctx, g, BASE * mult / 2,
               t0 + OUT_AT + (4.5 + k * 1.2) * BEAT, 0.045 - k * 0.008, 2.6 - k * 0.4);
    });
    return t0;
  }
  function segAt(elapsed, mainLine) {   /* 回傳 {round, line}；round 0=動機、3=收尾 */
    if (elapsed < HOOK_MOTIF_AT) return { round: 0, line: mainLine };
    if (elapsed < R1_AT) return { round: 0,
      line: Math.min(5, Math.floor((elapsed - HOOK_MOTIF_AT) / HOOK_SLOT)) };
    if (elapsed < R2_AT) return { round: 1, line: Math.floor((elapsed - R1_AT) / R1_SLOT) };
    if (elapsed < OUT_AT) return { round: 2, line: Math.floor((elapsed - R2_AT) / R2_SLOT) };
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
    var player = { el: el, bits: bits, mainLine: mainLineOf(bits, moving),
                   state: "idle", ctx: null, graph: null,
                   startCtx: 0, raf: 0, silent: false, silentStart: 0, silentAcc: 0, elapsed: 0 };

    function paint(elapsed) {
      var s = segAt(elapsed, player.mainLine);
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

  /* 離線渲染同一份樂章成 WAV：16-bit mono 22050Hz，30 秒約 1.3MB。
     不做 MP3——瀏覽器沒有內建 MP3 編碼器，硬塞編碼器要多載上百 KB；
     WAV 免編碼、LINE 與相簿都收，分享時檔案大一點是可接受的取捨。
     單槽快取：同一卦重複分享不重渲染。 */
  var wavCache = { key: "", promise: null };
  function encodeWav(buf) {
    var ch = buf.getChannelData(0), rate = buf.sampleRate, n = ch.length;
    var ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
    function wstr(off, str) { for (var i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i)); }
    wstr(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); wstr(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    wstr(36, "data"); v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var x = Math.max(-1, Math.min(1, ch[i]));
      v.setInt16(44 + i * 2, x < 0 ? x * 32768 : x * 32767, true);
    }
    return new Blob([ab], { type: "audio/wav" });
  }
  function renderWav(bits, moving) {
    var key = bits.join("") + "|" + (moving || []).map(function (m) { return m ? 1 : 0; }).join("");
    if (wavCache.key === key && wavCache.promise) return wavCache.promise;
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OC) return Promise.reject(new Error("no OfflineAudioContext"));
    var rate = 22050, ctx = new OC(1, rate * TOTAL, rate);
    var g = buildGraph(ctx);
    schedule(ctx, g, bits, moving, 0.05);
    var promise = ctx.startRendering().then(function (buf) {
      var blob = encodeWav(buf);
      return { blob: blob, bytes: blob.size, duration: buf.duration,
               sampleRate: rate, type: "audio/wav" };
    });
    wavCache = { key: key, promise: promise };
    promise.catch(function () { if (wavCache.promise === promise) wavCache = { key: "", promise: null }; });
    return promise;
  }

  window.GuaYin = { mount: mount, drawWave: drawWave, notes: notesOf, TOTAL: TOTAL,
    motif: motifOf, renderWav: renderWav,
    _state: function () {
      var p = activePlayer;
      return p ? { state: p.state, elapsed: p.elapsed, silent: p.silent,
                   ctxState: p.ctx ? p.ctx.state : null } : { state: "none" };
    } };
})();
