/* DMRead – Estado, configurações e aparência (cores da barra do sistema incluídas) */
const $=s=>document.querySelector(s);
const cleanTitle=t=>String(t||'').replace(/\.pdf$/i,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
let S={dw:1,known:[],vocab:[],max:10,al:'justify',mode:'scroll',theme:'auto',ff:'Georgia,serif',sz:19,lh:1.7,mr:20,bg:''},cur=null;
try{Object.assign(S,JSON.parse(localStorage.getItem('S')||'{}'))}catch(e){}
function saveS(){S.st=Date.now();try{localStorage.setItem('S',JSON.stringify(S))}catch(e){}try{Cloud.queueSettings()}catch(e){}}
const isDark=c=>{const m=/#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c||'');return m?(.299*parseInt(m[1],16)+.587*parseInt(m[2],16)+.114*parseInt(m[3],16))/255<.5:false};
/* a barra de estado acompanha a cor do cabeçalho: meta theme-color (navegador) + ícones claros/escuros (Android) */
function paintBars(){const bar=getComputedStyle(document.documentElement).getPropertyValue('--bar').trim(),m=document.querySelector('meta[name=theme-color]');
  if(m&&bar)m.content=bar;try{window.Capacitor.Plugins.SystemBars.setStyle({style:isDark(bar)?'DARK':'LIGHT'})}catch(e){}}
function apply(){const r=document.documentElement;
  r.classList.toggle('pg',S.mode==='pages');S.theme==='auto'?r.removeAttribute('data-theme'):r.dataset.theme=S.theme;
  [['--bg',S.bg],['--bar',S.bg],['--ff',S.ff],['--fs',S.sz+'px'],['--lh',S.lh],['--mar',S.mr+'px'],['--al',S.al]].forEach(([k,v])=>r.style.setProperty(k,v));
  document.querySelectorAll('#al button').forEach(b=>b.classList.toggle('on',b.dataset.a===S.al));
  document.querySelectorAll('#md button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.mode));
  document.querySelectorAll('#th button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
  $('#ff').value=S.ff;$('#sz').value=S.sz;$('#lh').value=S.lh;$('#mr').value=S.mr;if(S.bg)$('#bgc').value=S.bg;
  paintBars()}
