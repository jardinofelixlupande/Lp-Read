/* LPRead – Destaques, seleção e busca */
/* destaques, favoritos de trecho e busca */
let hq=null,lastSel=null;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const nz=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function paint(e,k,i){const R=[];
  cur.fav.forEach(f=>{const r=favRange(f,i,k.t);if(r)R.push([r[0],r[1],''])});   // um trecho pode atravessar vários blocos
  if(hq&&hq.s.has(i)){const t=nz(k.t),q=hq.q;let a=t.indexOf(q);while(a>=0){R.push([a,a+q.length,'q']);a=t.indexOf(q,a+q.length)}}
  if(k.k==='p')R.push(...dictRanges(k.t,R));R.sort((x,y)=>x[0]-y[0]);let h='',p=0;
  for(const [a,b,c,w] of R){if(a<p)continue;h+=esc(k.t.slice(p,a))+(c==='d'?'<span class="dw" data-w="'+w+'">'+esc(k.t.slice(a,b))+'</span>':'<mark'+(c?' class="q"':'')+'>'+esc(k.t.slice(a,b))+'</mark>');p=b}
  e.innerHTML=h+esc(k.t.slice(p))}
const repaint=i=>{const e=blockEl(i);if(e&&cur.blocks[i].k!=='f')paint(e,cur.blocks[i],i)};
const repaintFav=f=>{for(let i=f.i;i<=favSpan(f);i++)repaint(i)};
/* ao tocar nos botões Favoritar/Significado a seleção não pode ser desfeita antes do toque ser tratado */
let sfLock=0,asLast=0,asT=0,asStart=0,selfExt=false;
const focusRect=s=>{if(!s.focusNode)return null;try{const r=document.createRange();r.setStart(s.focusNode,s.focusOffset);r.collapse(true);const b=r.getBoundingClientRect();return b.height?b:null}catch(e){return null}};
/* arrastar o seletor até à borda: a rolagem acompanha e a seleção cresce (modo rolagem) */
function autoScroll(){clearTimeout(asT);const s=getSelection();
  if(!cur||paged()||!s.rangeCount||s.isCollapsed||Date.now()-asLast>450){asStart=0;return}
  const fr=focusRect(s);if(!fr)return;const top=$('#tb').getBoundingClientRect().bottom+28,bot=innerHeight-110;let dy=0;
  if(fr.bottom>bot)dy=Math.min(16,(fr.bottom-bot)/5+3);else if(fr.top<top)dy=-Math.min(16,(top-fr.top)/5+3);
  if(!dy){asStart=0;return}if(!asStart)asStart=Date.now();if(Date.now()-asStart>2500)return;   // só rola, nunca altera a seleção; no máximo 2,5 s por gesto
  $('#sc').scrollTop+=dy;asT=setTimeout(autoScroll,16)}
document.addEventListener('selectionchange',()=>{if(Date.now()<sfLock)return;if(!selfExt)asLast=Date.now();const s=getSelection(),t=s.toString().trim();
  if(!cur||!t||!s.anchorNode){$('#sf').hidden=true;return}
  const n=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,b=n&&n.closest('[data-i]');
  if(!b||!$('#txt').contains(b)){$('#sf').hidden=true;return}
  lastSel=selParts(s);$('#sf').hidden=!lastSel.length;if(!lastSel.length)return;
  $('#sf2').hidden=!(lastSel.length===1&&/^\p{L}{3,}$/u.test(lastSel[0].s));
  const rc=s.getRangeAt(0).getBoundingClientRect(),sf=$('#sf');let y=rc.bottom+56;if(y>innerHeight-90)y=rc.top-215;
  sf.style.top=Math.max(96,Math.min(y,innerHeight-90))+'px';sf.style.bottom='auto';sf.style.left=Math.max(110,Math.min(innerWidth-110,(rc.left+rc.right)/2))+'px';
  autoScroll()});
$('#sf').onpointerdown=e=>{e.preventDefault();sfLock=Date.now()+1500};
$('#sf1').onclick=async()=>{if(!lastSel||!lastSel.length)return;
  const tot=lastSel.reduce((n,p)=>n+p.s.length,0);if(lastSel.length>40||tot>15000){sfLock=0;getSelection().removeAllRanges();$('#sf').hidden=true;toast('Seleção demasiado longa. Escolhe um trecho menor (até cerca de 15 000 caracteres).',4000);return}
  const f=favFromParts(lastSel);   // uma seleção contínua = UM favorito, mesmo que atravesse vários parágrafos/blocos
  if(!cur.fav.some(x=>sameFav(x,f)))cur.fav.push(f);
  sfLock=0;getSelection().removeAllRanges();$('#sf').hidden=true;repaintFav(f);renderFav();try{await put(cur)}catch(e){}};
/* busca: o texto normalizado de cada bloco é preparado uma vez por livro; a pesquisa espera o fim da escrita */
let sIdx=null,sT;
const searchIndex=()=>{if(!sIdx||sIdx.id!==cur.id)sIdx={id:cur.id,t:cur.blocks.map(k=>k.k==='f'?'':nz(k.t))};return sIdx.t};
$('#q').oninput=()=>{clearTimeout(sT);sT=setTimeout(runSearch,220)};
function runSearch(){const q=nz($('#q').value.trim()),r=$('#sr');r.innerHTML='';sres=[];if(q.length<2||!cur)return;
  const T=searchIndex(),f=document.createDocumentFragment();
  for(let i=0;i<T.length&&sres.length<100;i++){const a=T[i].indexOf(q);if(a<0)continue;
    const k=cur.blocks[i],d=document.createElement('div'),sp=document.createElement('span'),idx=sres.length;sres.push(i);d.className='fv';
    sp.textContent=(a>30?'…':'')+k.t.slice(Math.max(0,a-30),a+q.length+50);d.append(sp);d.onclick=()=>{closeSheets();sq=q;showRes(idx)};f.append(d)}
  r.append(f);if(!sres.length)r.innerHTML='<p style="opacity:.7">Nada encontrado.</p>'}
