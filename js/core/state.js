/* LPRead – Estado, configurações e aparência */
const $=s=>document.querySelector(s);
let S={dw:1,known:[],vocab:[],max:10,al:'justify',mode:'scroll',theme:'auto',ff:'Georgia,serif',sz:19,lh:1.7,mr:20,bg:''},cur=null,idb=null;
try{Object.assign(S,JSON.parse(localStorage.getItem('S')||'{}'))}catch(e){}
function saveS(){try{localStorage.setItem('S',JSON.stringify(S))}catch(e){}}
function apply(){const r=document.documentElement;r.classList.toggle('pg',S.mode==='pages');r.style.setProperty('--al',S.al);document.querySelectorAll('#al button').forEach(b=>b.classList.toggle('on',b.dataset.a===S.al));document.querySelectorAll('#md button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.mode));
  S.theme==='auto'?r.removeAttribute('data-theme'):r.dataset.theme=S.theme;
  r.style.setProperty('--bg',S.bg);r.style.setProperty('--ff',S.ff);
  r.style.setProperty('--fs',S.sz+'px');r.style.setProperty('--lh',S.lh);r.style.setProperty('--mar',S.mr+'px');
  document.querySelectorAll('#th button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
  $('#ff').value=S.ff;$('#sz').value=S.sz;$('#lh').value=S.lh;$('#mr').value=S.mr;if(S.bg)$('#bgc').value=S.bg}
