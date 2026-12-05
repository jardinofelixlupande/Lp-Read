/* LPRead – Destaques, seleção e busca */
/* destaques, favoritos de trecho e busca */
let hq=null,lastSel=null;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const nz=s=>s.toLowerCase().split('').map(c=>c.normalize('NFD')[0]).join('');
function paint(e,k,i){const R=[];
  cur.fav.forEach(f=>{if(f.i===i){const a=f.a!=null?f.a:k.t.indexOf(f.s);if(a>=0)R.push([a,f.a!=null?f.b:a+f.s.length,''])}});
  if(hq&&hq.s.has(i)){const t=nz(k.t),q=hq.q;let a=t.indexOf(q);while(a>=0){R.push([a,a+q.length,'q']);a=t.indexOf(q,a+q.length)}}
  if(k.k==='p')R.push(...dictRanges(k.t,R));R.sort((x,y)=>x[0]-y[0]);let h='',p=0;
  for(const [a,b,c,w] of R){if(a<p)continue;h+=esc(k.t.slice(p,a))+(c==='d'?'<span class="dw" data-w="'+w+'">'+esc(k.t.slice(a,b))+'</span>':'<mark'+(c?' class="q"':'')+'>'+esc(k.t.slice(a,b))+'</mark>');p=b}
  e.innerHTML=h+esc(k.t.slice(p))}
const repaint=i=>{const e=$('#txt').children[i];if(e&&cur.blocks[i].k!=='f')paint(e,cur.blocks[i],i)};
document.addEventListener('selectionchange',()=>{const s=getSelection(),t=s.toString().trim();
  if(!cur||!t||!s.anchorNode){$('#sf').hidden=true;return}
  const n=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,b=n&&n.closest('[data-i]');
  if(!b||!$('#txt').contains(b)){$('#sf').hidden=true;return}
  lastSel=selParts(s);$('#sf').hidden=!lastSel.length;if(!lastSel.length)return;
  $('#sf2').hidden=!(lastSel.length===1&&/^\p{L}{3,}$/u.test(lastSel[0].s));
  const up=s.getRangeAt(0).getBoundingClientRect().top>innerHeight*.5;$('#sf').style.top=up?'calc(env(safe-area-inset-top,0px) + 66px)':'auto';$('#sf').style.bottom=up?'auto':'calc(env(safe-area-inset-bottom,0px) + 72px)'});
$('#sf').onpointerdown=e=>e.preventDefault();
$('#sf1').onclick=async()=>{if(!lastSel||!lastSel.length)return;
  lastSel.forEach(p=>{if(!cur.fav.some(f=>f.i===p.i&&f.a===p.a&&f.b===p.b))cur.fav.push(p)});
  getSelection().removeAllRanges();$('#sf').hidden=true;lastSel.forEach(p=>repaint(p.i));renderFav();try{await put(cur)}catch(e){}};
$('#q').oninput=()=>{const q=nz($('#q').value.trim()),r=$('#sr');r.innerHTML='';sres=[];if(q.length<2)return;let n=0;
  for(let i=0;i<cur.blocks.length&&n<80;i++){const k=cur.blocks[i];if(k.k==='f')continue;const a=nz(k.t).indexOf(q);if(a<0)continue;n++;
    const d=document.createElement('div'),sp=document.createElement('span');d.className='fv';
    sp.textContent=(a>30?'…':'')+k.t.slice(Math.max(0,a-30),a+q.length+50);d.append(sp);
    sres.push(i);const kk=sres.length-1;d.onclick=()=>{closeSheets();sq=q;showRes(kk)};r.append(d)}
  if(!n)r.innerHTML='<p style="opacity:.7">Nada encontrado.</p>'};
