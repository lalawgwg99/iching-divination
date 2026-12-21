/* 易問日夜雙主題：深色（預設）/淺色/自動（跟隨系統），localStorage yw-theme 存模式；已選過尊重原選擇 */
(function(){
  var mq=window.matchMedia('(prefers-color-scheme: light)');
  function mode(){try{var m=localStorage.getItem('yw-theme');return (m==='dark'||m==='light'||m==='auto')?m:'dark';}catch(e){return 'dark';}}
  function resolved(m){return m==='auto'?(mq.matches?'light':'dark'):m;}
  function paint(m){
    var r=resolved(m);
    if(r==='light')document.documentElement.setAttribute('data-theme','light');
    else document.documentElement.removeAttribute('data-theme');
    document.querySelectorAll('.theme-seg button').forEach(function(b){
      b.classList.toggle('on',b.dataset.theme===m);});
    var fab=document.getElementById('themeFab');
    if(fab){fab.textContent='◐';fab.title=(window.LANG==='en'?'Appearance: ':'外觀：')+(m==='auto'?(window.LANG==='en'?'Auto':'自動'):m==='light'?(window.LANG==='en'?'Light':'淺色'):(window.LANG==='en'?'Dark':'深色'));}
  }
  function apply(m){try{localStorage.setItem('yw-theme',m);}catch(e){}paint(m);}
  window.ywSetTheme=apply;
  if(mq.addEventListener)mq.addEventListener('change',function(){if(mode()==='auto')paint('auto');});
  document.addEventListener('DOMContentLoaded',function(){
    var gp=document.getElementById('gearPanel');
    if(gp){
      var row=document.createElement('div');row.className='gp-row';
      var en=window.LANG==='en';row.innerHTML='<span>'+(en?'Appearance':'外觀')+'</span><span class="theme-seg"><button type="button" data-theme="dark">'+(en?'Dark':'深色')+'</button><button type="button" data-theme="light">'+(en?'Light':'淺色')+'</button><button type="button" data-theme="auto">'+(en?'Auto':'自動')+'</button></span>';
      var rows=gp.querySelectorAll('.gp-row');
      if(rows.length)rows[0].after(row);else gp.appendChild(row);
      row.querySelectorAll('button').forEach(function(b){
        b.addEventListener('click',function(){apply(b.dataset.theme);});});
    }else{
      var fab=document.createElement('button');fab.id='themeFab';fab.type='button';
      fab.setAttribute('aria-label',window.LANG==='en'?'Switch appearance: Dark, Light, Auto':'切換外觀：深色、淺色、自動');fab.textContent='◐';
      fab.addEventListener('click',function(){
        var m=mode();apply(m==='dark'?'light':m==='light'?'auto':'dark');});
      document.body.appendChild(fab);
    }
    paint(mode());
  });
})();

/* 日期三格輸入：把 input[type=date] 換成年/月/日三格下拉，底層 value 仍是 yyyy-mm-dd，讀值邏輯不變 */
(function(){
  function enhance(inp){
    if(!inp||inp.dataset.ywDate)return; inp.dataset.ywDate='1';
    var now=new Date();
    var minY=inp.min?parseInt(inp.min.slice(0,4),10):1900;
    var maxY=inp.max?parseInt(inp.max.slice(0,4),10):now.getFullYear()+5;
    if(!(minY>1800))minY=1900; if(!(maxY>=minY))maxY=minY+5;
    var wrap=document.createElement('span'); wrap.className='yw-date3';
    var enD=window.LANG==='en';
    wrap.setAttribute('role','group'); wrap.setAttribute('aria-label',enD?'Choose a date (year, month, day)':'選擇日期（年、月、日）');
    function sel(label,from,to,unit,desc){
      var s=document.createElement('select'); s.className='yw-date3-sel'; s.setAttribute('aria-label',label);
      var o=document.createElement('option'); o.value=''; o.textContent=label; s.appendChild(o);
      var step=desc?-1:1;
      for(var v=desc?to:from; desc?v>=from:v<=to; v+=step){
        var op=document.createElement('option'); op.value=String(v); op.textContent=v+unit; s.appendChild(op);
      }
      return s;
    }
    var ys=sel(enD?'Year':'年',minY,maxY,enD?'':'年',true), ms=sel(enD?'Month':'月',1,12,enD?'':'月',false), ds=sel(enD?'Day':'日',1,31,enD?'':'日',false);
    wrap.appendChild(ys); wrap.appendChild(ms); wrap.appendChild(ds);
    inp.parentNode.insertBefore(wrap,inp);
    inp.style.display='none'; inp.setAttribute('aria-hidden','true'); inp.tabIndex=-1;
    var desc=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value');
    function syncFromInput(){
      var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(desc.get.call(inp)||'');
      ys.value=m?String(parseInt(m[1],10)):''; ms.value=m?String(parseInt(m[2],10)):''; ds.value=m?String(parseInt(m[3],10)):'';
    }
    function syncToInput(){
      if(ys.value&&ms.value&&ds.value){
        var v=ys.value+'-'+String(ms.value).padStart(2,'0')+'-'+String(ds.value).padStart(2,'0');
        desc.set.call(inp,v);
      }else desc.set.call(inp,'');
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      inp.dispatchEvent(new Event('change',{bubbles:true}));
    }
    [ys,ms,ds].forEach(function(s){s.addEventListener('change',syncToInput);});
    try{
      Object.defineProperty(inp,'value',{
        configurable:true,
        get:function(){return desc.get.call(inp);},
        set:function(v){desc.set.call(inp,v); syncFromInput();}
      });
    }catch(e){}
    syncFromInput();
  }
  function scan(root){
    if(root&&root.querySelectorAll)root.querySelectorAll('input[type="date"]').forEach(enhance);
  }
  document.addEventListener('DOMContentLoaded',function(){
    scan(document);
    if(window.MutationObserver){
      new MutationObserver(function(muts){
        muts.forEach(function(mu){mu.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.matches&&n.matches('input[type="date"]'))enhance(n); scan(n);}});});
      }).observe(document.body,{childList:true,subtree:true});
    }
  });
})();
/* 手機折疊：次要段落收起，結論與CTA先看；桌機全開。
   第一波：卦頁/入口頁 h2 段落。第二波：首頁分頁卡片與命書頁次要段落。
   互動流程（問事、決策輸入、命書預覽/生成表單）不折，只折說明/範例/FAQ/次要入口。 */
(function(){
  var FOLD_IDS={ 'sec-guide':1,'sec-tuan':1,'sec-yao':1,'sec-sit':1,'sec-faq':1,'sec-guas':1,'sec-how':1,'sec-months':1,'sec-domains':1 };
  /* 整卡折疊：標題列保留，內容收起（首頁品牌/原理/FAQ/卦歷指數/棋局、命書FAQ） */
  var CARD_FOLDS=['brand64Card','theoryCard','faqCard','gualiCard','qijuCard','lnFaq'];
  /* 局部折疊：只收說明/範例，核心互動與CTA留在外面 */
  var PART_FOLDS=[
    {sel:'#decisionCard > .hint, #decisionCard > .tc-row', zh:'說明與試算連結', en:'About & calculators'},
    {sel:'#guayinVideoCard .gyv-copy', zh:'卦音是什麼', en:'What is GuaYin'},
    {sel:'#gualiTimeline', zh:'你的卦歷・近 14 天', en:'Your 14-day hexagram calendar', wrap:true},
    {sel:'#sampleBox', zh:'範例節錄', en:'Sample excerpt', inner:true},
    {sel:'#trustSale', zh:'買之前，先知道你買到什麼', en:'What you get', inner:true},
    {sel:'#waitlistBox', zh:'開賣時通知我', en:'Notify me at launch', inner:true},
    {sel:'.price-line .price-d', zh:'包含什麼', en:"What's included"}
  ];
  function isEn(){
    if(document.documentElement.lang==='en')return true;
    try{var l=localStorage.getItem('yw-lang');if(l)return l==='en';}catch(e){}
    return !((navigator.language||'zh').toLowerCase().indexOf('zh')===0);
  }
  function shouldFold(h){
    if(FOLD_IDS[h.id])return true;
    var t=(h.textContent||'').trim();
    return t==='大象傳'||t.indexOf('命卦是')===0;
  }
  function makeFold(mobile,cls){
    var d=document.createElement('details');
    d.className='yw-fold'+(cls?' '+cls:'');
    if(!mobile)d.open=true;
    return d;
  }
  function makeSummary(titleHTML){
    var s=document.createElement('summary');
    s.innerHTML=titleHTML+'<span class="yw-fold-hint" aria-hidden="true"></span>';
    return s;
  }
  function run(){
    var mobile=window.matchMedia('(max-width:760px)').matches;
    /* 第一波：h2 段落 */
    document.querySelectorAll('h2').forEach(function(h){
      if(!shouldFold(h)||h.closest('details'))return;
      var nodes=[],n=h.nextSibling;
      while(n&&!(n.nodeType===1&&(n.tagName==='H2'||n.tagName==='FOOTER'||n.tagName==='NAV'))){var nx=n.nextSibling;nodes.push(n);n=nx;}
      if(!nodes.length)return;
      var d=makeFold(mobile);
      var s=makeSummary('<span>'+h.innerHTML+'</span>');
      if(h.id){s.id=h.id;d.dataset.sec=h.id;}
      d.appendChild(s);
      h.parentNode.insertBefore(d,h);
      nodes.forEach(function(x){d.appendChild(x);});
      h.remove();
    });
    /* 第二波：整卡折疊，h2 進 summary 保留原標題樣式 */
    CARD_FOLDS.forEach(function(id){
      var card=document.getElementById(id);
      if(!card||card.querySelector(':scope > details.yw-fold'))return;
      var h=card.querySelector(':scope > h2');
      if(!h)return;
      var d=makeFold(mobile,'yw-fold-card');
      var s=makeSummary('');
      s.insertBefore(h,s.firstChild);
      d.appendChild(s);
      card.insertBefore(d,card.firstChild);
      Array.prototype.slice.call(card.childNodes).forEach(function(x){if(x!==d)d.appendChild(x);});
    });
    /* 第二波：局部折疊 */
    PART_FOLDS.forEach(function(cfg){
      var nodes=Array.prototype.slice.call(document.querySelectorAll(cfg.sel));
      if(!nodes.length)return;
      var title=isEn()?cfg.en:cfg.zh;
      if(cfg.inner){
        var box=nodes[0];
        if(box.querySelector(':scope > details.yw-fold'))return;
        var d1=makeFold(mobile,'yw-fold-part');
        d1.appendChild(makeSummary('<span class="yw-fold-title">'+title+'</span>'));
        box.insertBefore(d1,box.firstChild);
        Array.prototype.slice.call(box.childNodes).forEach(function(x){if(x!==d1)d1.appendChild(x);});
      }else if(cfg.wrap){
        var el=nodes[0];
        if(el.closest('details.yw-fold'))return;
        var d2=makeFold(mobile,'yw-fold-part');
        d2.appendChild(makeSummary('<span class="yw-fold-title">'+title+'</span>'));
        el.parentNode.insertBefore(d2,el);
        d2.appendChild(el);
      }else{
        if(nodes[0].closest('details.yw-fold'))return;
        var d3=makeFold(mobile,'yw-fold-part');
        d3.appendChild(makeSummary('<span class="yw-fold-title">'+title+'</span>'));
        nodes[0].parentNode.insertBefore(d3,nodes[0]);
        nodes.forEach(function(x){d3.appendChild(x);});
      }
    });
    openHashTarget();
  }
  function openHashTarget(){
    if(!location.hash)return;
    var t=null;
    try{t=document.querySelector(location.hash);}catch(e){}
    if(!t)return;
    var d=t.closest('details');
    if(d)d.open=true;
    t.querySelectorAll('details.yw-fold').forEach(function(x){x.open=true;});
  }
  window.addEventListener('hashchange',openHashTarget);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
