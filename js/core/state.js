/* DMRead – Estado, configurações e aparência (cores da barra do sistema incluídas) */
const $=s=>document.querySelector(s);
const cleanTitle=t=>String(t||'').replace(/\.pdf$/i,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
const toast=(t,ms=2200)=>{const e=$('#toast');if(!e)return;e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,ms)};
let S={dw:1,known:[],vocab:[],max:10,al:'justify',mode:'scroll',theme:'auto',ff:'Georgia,serif',sz:19,lh:1.7,mr:20,bg:''},cur=null;
try{Object.assign(S,JSON.parse(localStorage.getItem('S')||'{}'))}catch(e){}
function saveS(){S.st=Date.now();try{localStorage.setItem('S',JSON.stringify(S))}catch(e){}try{Cloud.queueSettings()}catch(e){}}
const lum=c=>{const m=/#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c||'');if(!m)return 0;const f=v=>{v=parseInt(v,16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[1])+.7152*f(m[2])+.0722*f(m[3])};
const isDark=c=>lum(c)<.18;
/* cor de fundo escolhida pelo leitor: o texto passa a ter sempre o melhor contraste (preto ou claro) */
const pickText=bg=>{const L=lum(bg),d='#1c1a17',l='#f2ece0';return (L+.05)/(lum(d)+.05)>=(lum(l)+.05)/(L+.05)?d:l};
/* no APK com edge-to-edge usa as margens do sistema; no resto (navegador, Android antigo) o sistema já reserva a barra */
function insets(){if(!innerHeight)return;const edge=Math.abs(screen.height-innerHeight)<12,r=document.documentElement.style;
  r.setProperty('--sat',edge?'var(--safe-area-inset-top,env(safe-area-inset-top,0px))':'0px');
  r.setProperty('--sab',edge?'var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))':'0px')}
/* a barra de estado acompanha a cor do cabeçalho */
function paintBars(){const bar=getComputedStyle(document.documentElement).getPropertyValue('--bar').trim(),m=document.querySelector('meta[name=theme-color]'),dk=isDark(bar);
  if(m&&bar)m.content=bar;
  try{const P=window.Capacitor.Plugins,run=(n,f,a)=>{try{P[n]&&P[n][f](a).catch(()=>{})}catch(e){}};
    run('StatusBar','setBackgroundColor',{color:bar});run('StatusBar','setStyle',{style:dk?'DARK':'LIGHT'});run('SystemBars','setStyle',{style:dk?'DARK':'LIGHT'})}catch(e){}}
function apply(){const r=document.documentElement;insets();
  r.classList.toggle('pg',S.mode==='pages');S.theme==='auto'?r.removeAttribute('data-theme'):r.dataset.theme=S.theme;
  [['--rbg',S.bg],['--rfg',S.bg?pickText(S.bg):''],['--ff',S.ff],['--fs',S.sz+'px'],['--lh',S.lh],['--mar',S.mr+'px'],['--al',S.al]].forEach(([k,v])=>r.style.setProperty(k,v));
  document.querySelectorAll('#al button').forEach(b=>b.classList.toggle('on',b.dataset.a===S.al));
  document.querySelectorAll('#md button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.mode));
  document.querySelectorAll('#th button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
  $('#ff').value=S.ff;$('#sz').value=S.sz;$('#lh').value=S.lh;$('#mr').value=S.mr;if(S.bg)$('#bgc').value=S.bg;
  paintBars()}
