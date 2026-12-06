/* DMRead – Destaques, seleção e busca */
/* destaques, favoritos de trecho e busca */
let hq=null,lastSel=null;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const nz=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function paint(e,k,i){const R=[];
  cur.fav.forEach(f=>{if(f.i===i){const a=f.a!=null?f.a:k.t.indexOf(f.s);if(a>=0)R.push([a,f.a!=null?f.b:a+f.s.length,''])}});
  if(hq&&hq.s.has(i)){const t=nz(k.t),q=hq.q;let a=t.indexOf(q);while(a>=0){R.push([a,a+q.length,'q']);a=t.indexOf(q,a+q.length)}}
  if(k.k==='p')R.push(...dictRanges(k.t,R));R.sort((x,y)=>x[0]-y[0]);let h='',p=0;
  for(const [a,b,c,w] of R){if(a<p)continue;h+=esc(k.t.slice(p,a))+(c==='d'?'<span class="dw" data-w="'+w+'">'+esc(k.t.slice(a,b))+'</span>':'<mark'+(c?' class="q"':'')+'>'+esc(k.t.slice(a,b))+'</mark>');p=b}
  e.innerHTML=h+esc(k.t.slice(p))}
const repaint=i=>{const e=blockEl(i);if(e&&cur.blocks[i].k!=='f')paint(e,cur.blocks[i],i)};
document.addEventListener('selectionchange',()=>{const s=getSelection(),t=s.toString().trim();
  if(!cur||!t||!s.anchorNode){$('#sf').hidden=true;return}
  const n=s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement,b=n&&n.closest('[data-i]');
  if(!b||!$('#txt').contains(b)){$('#sf').hidden=true;return}
  lastSel=selParts(s);$('#sf').hidden=!lastSel.length;if(!lastSel.length)return;
  $('#sf2').hidden=!(lastSel.length===1&&/^\p{L}{3,}$/u.test(lastSel[0].s));
  const rc=s.getRangeAt(0).getBoundingClientRect(),sf=$('#sf');let y=rc.bottom+56;if(y>innerHeight-90)y=rc.top-215;
  sf.style.top=Math.max(96,Math.min(y,innerHeight-90))+'px';sf.style.bottom='auto';sf.style.left=Math.max(110,Math.min(innerWidth-110,(rc.left+rc.right)/2))+'px'});
$('#sf').onpointerdown=e=>e.preventDefault();
$('#sf1').onclick=async()=>{if(!lastSel||!lastSel.length)return;
  lastSel.forEach(p=>{if(!cur.fav.some(f=>f.i===p.i&&f.a===p.a&&f.b===p.b))cur.fav.push(p)});
  getSelection().removeAllRanges();$('#sf').hidden=true;lastSel.forEach(p=>repaint(p.i));renderFav();try{await put(cur)}catch(e){}};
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
