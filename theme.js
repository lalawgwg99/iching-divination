/* 易問日夜雙主題：自動（跟隨系統，預設）/深色/淺色，localStorage yw-theme 存模式 */
(function(){
  var mq=window.matchMedia('(prefers-color-scheme: light)');
  function mode(){try{var m=localStorage.getItem('yw-theme');return (m==='dark'||m==='light'||m==='auto')?m:'auto';}catch(e){return 'auto';}}
  function resolved(m){return m==='auto'?(mq.matches?'light':'dark'):m;}
  function paint(m){
    var r=resolved(m);
    if(r==='light')document.documentElement.setAttribute('data-theme','light');
    else document.documentElement.removeAttribute('data-theme');
    document.querySelectorAll('.theme-seg button').forEach(function(b){
      b.classList.toggle('on',b.dataset.theme===m);});
    var fab=document.getElementById('themeFab');
    if(fab)fab.textContent='外觀：'+(m==='auto'?'自動':m==='light'?'淺色':'深色');
  }
  function apply(m){try{localStorage.setItem('yw-theme',m);}catch(e){}paint(m);}
  window.ywSetTheme=apply;
  if(mq.addEventListener)mq.addEventListener('change',function(){if(mode()==='auto')paint('auto');});
  document.addEventListener('DOMContentLoaded',function(){
    var gp=document.getElementById('gearPanel');
    if(gp){
      var row=document.createElement('div');row.className='gp-row';
      row.innerHTML='<span>外觀</span><span class="theme-seg"><button type="button" data-theme="auto">自動</button><button type="button" data-theme="dark">深色</button><button type="button" data-theme="light">淺色</button></span>';
      var rows=gp.querySelectorAll('.gp-row');
      if(rows.length)rows[0].after(row);else gp.appendChild(row);
      row.querySelectorAll('button').forEach(function(b){
        b.addEventListener('click',function(){apply(b.dataset.theme);});});
    }else{
      var fab=document.createElement('button');fab.id='themeFab';fab.type='button';
      fab.setAttribute('aria-label','切換外觀：自動、深色、淺色');
      fab.addEventListener('click',function(){
        var m=mode();apply(m==='auto'?'dark':m==='dark'?'light':'auto');});
      document.body.appendChild(fab);
    }
    paint(mode());
  });
})();
