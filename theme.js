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
    wrap.setAttribute('role','group'); wrap.setAttribute('aria-label','選擇日期（年、月、日）');
    function sel(label,from,to,unit,desc){
      var s=document.createElement('select'); s.className='yw-date3-sel'; s.setAttribute('aria-label',label);
      var o=document.createElement('option'); o.value=''; o.textContent=label; s.appendChild(o);
      var step=desc?-1:1;
      for(var v=desc?to:from; desc?v>=from:v<=to; v+=step){
        var op=document.createElement('option'); op.value=String(v); op.textContent=v+unit; s.appendChild(op);
      }
      return s;
    }
    var ys=sel('年',minY,maxY,'年',true), ms=sel('月',1,12,'月',false), ds=sel('日',1,31,'日',false);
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
/* 手機折疊：次要段落收起，結論與CTA先看；桌機全開 */
(function(){
  var FOLD_IDS={ 'sec-guide':1,'sec-tuan':1,'sec-yao':1,'sec-sit':1,'sec-faq':1,'sec-guas':1,'sec-how':1,'sec-months':1,'sec-domains':1 };
  function shouldFold(h){
    if(FOLD_IDS[h.id])return true;
    var t=(h.textContent||'').trim();
    return t==='大象傳'||t.indexOf('命卦是')===0;
  }
  function run(){
    var mobile=window.matchMedia('(max-width:760px)').matches;
    document.querySelectorAll('h2').forEach(function(h){
      if(!shouldFold(h)||h.closest('details'))return;
      var nodes=[],n=h.nextSibling;
      while(n&&!(n.nodeType===1&&(n.tagName==='H2'||n.tagName==='FOOTER'||n.tagName==='NAV'))){var nx=n.nextSibling;nodes.push(n);n=nx;}
      if(!nodes.length)return;
      var d=document.createElement('details');d.className='yw-fold';
      if(!mobile)d.open=true;
      var s=document.createElement('summary');
      s.innerHTML='<span>'+h.innerHTML+'</span><span class="yw-fold-hint" aria-hidden="true"></span>';
      if(h.id){s.id=h.id;d.dataset.sec=h.id;}
      d.appendChild(s);
      h.parentNode.insertBefore(d,h);
      nodes.forEach(function(x){d.appendChild(x);});
      h.remove();
    });
    if(location.hash){
      var t=document.querySelector(location.hash);
      if(t){var d=t.closest('details');if(d)d.open=true;}
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
