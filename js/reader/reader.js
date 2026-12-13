/* LPRead – Leitor. Só uma "janela" do livro (≈100 blocos) fica no ecrã: abre depressa e não pesa.
   A posição é sempre o índice do bloco no livro; páginas por deslize viram exatamente uma de cada vez. */
const paged=()=>S.mode==='pages',CH=100,off=()=>Math.round($('#tb').getBoundingClientRect().bottom)+14;
let WIN={a:0,b:0},pg=0,tm,loading=false;const sw={arm:false,on:false,x0:0,y0:0,dx:0,t0:0,id:0,end:0};
const strideW=()=>$('#sc').clientWidth;
const pageCount=()=>Math.max(1,Math.round(($('#txt').scrollWidth+2*S.mr)/strideW()));
const padT=()=>parseFloat(getComputedStyle($('#sc')).paddingTop)||0;
const blockEl=i=>i>=WIN.a&&i<WIN.b?$('#txt').children[i-WIN.a]:null;
function mkBlock(i){const k=cur.blocks[i],e=document.createElement(k.k==='f'?'figure':k.k==='h'?'h'+(k.lv||2):'p');e.dataset.i=i;
  if(k.k==='f'&&!k.src){e.className='fig ph';e.append(elt('span','',(k.lb||'Figura')+' · p. '+k.n+' · imagem não incluída na cópia da nuvem'));return e}   // livro descarregado da nuvem: sem imagens
  if(k.k==='f'){e.className='fig';const im=new Image();im.src=k.src;im.loading='lazy';im.alt=k.lb||'Figura';
    const cp=document.createElement('span');cp.textContent=(k.lb||'Figura')+' · p. '+k.n+' · toque para ampliar';e.append(im,cp);
    e.onclick=ev=>{ev.stopPropagation();$('#im').src=k.src;resetZ();$('#iv').hidden=false;Nav.push('viewer',()=>{$('#iv').hidden=true})}}
  else paint(e,k,i);return e}
function fill(a,b){WIN={a,b};const f=document.createDocumentFragment();for(let i=a;i<b;i++)f.append(mkBlock(i));$('#txt').replaceChildren(f)}
function winFor(i){const n=cur.n;if(paged())return[i,Math.min(n,i+CH)];const a=Math.max(0,i-30);return[a,Math.min(n,Math.max(a+CH,i+1))]}
async function openBook(meta){const m=$('#msg');m.textContent='A abrir…';const old=!!meta.blocks;let b=null;
  try{b=await ensureContent(meta)}catch(e){}
  if(!b||!b.blocks){m.textContent='Não foi possível abrir este livro. Importe-o de novo.';return}
  m.textContent='';if(old){try{await putContent(b);await put(b)}catch(e){}}
  else{try{const fr=await tx('b','readonly',s=>s.get(b.id));if(fr){b.fav=fr.fav||[];b.marks=fr.marks||[];b.pos=fr.pos||0}}catch(e){}}   // dados mais recentes (a lista da biblioteca pode estar desatualizada após uma sincronização)
  if(!b.marks)b.marks=[];if(!b.fav)b.fav=[];
  b.fav=b.fav.map(f=>relocate(b.blocks,f));b.marks=b.marks.map(m=>{const r=relocate(b.blocks,{i:m.i,a:0,b:(m.s||'').length,s:m.s||''});return {...m,i:r.i,lost:r.lost}});   // cada aparelho volta a localizar o texto
  cur=b;hq=null;back=null;$('#sn').hidden=$('#jb').hidden=true;b.t=Date.now();
  $('#lib').hidden=true;$('#rd').hidden=false;$('#tt').textContent=cleanTitle(b.title);
  Nav.push('reader',closeBook);WIN={a:0,b:0};
  requestAnimationFrame(()=>{try{goTo(b.pos);prog()}catch(e){console.error(e);toast('Não foi possível abrir este livro. Importe-o de novo.',4500);Nav.back()}});renderFav()}
async function closeBook(){clearTimeout(tm);try{Cloud.flush()}catch(e){}try{await put(cur)}catch(e){}cur=null;WIN={a:0,b:0};$('#txt').replaceChildren();hideSheets();$('#iv').hidden=true;$('#rd').hidden=true;$('#lib').hidden=false;renderLib();if(typeof showPane==='function')showPane(tab)}
function topIdx(){const ch=$('#txt').children,p=paged();if(!ch.length)return WIN.a;
  const y=p?pg*strideW()-2:$('#sc').scrollTop-padT()+off();let lo=0,hi=ch.length-1;
  while(lo<hi){const m=(lo+hi)>>1;(p?ch[m].offsetLeft:ch[m].offsetTop)<y?lo=m+1:hi=m}return WIN.a+lo}
const save=()=>{clearTimeout(tm);tm=setTimeout(async()=>{if(cur)try{await put(cur)}catch(e){}},400)};
function after(){if(!cur)return;cur.pos=topIdx();prog();save();if(back!=null&&Date.now()-jumpAt>900)clearBack()}
function place(n,anim){const t=$('#txt');pg=n;t.style.transition=anim?'transform .28s cubic-bezier(.2,.8,.2,1)':'none';t.style.transform='translateX('+(-n*strideW())+'px)'}
function setPage(n,anim=true){if(!cur)return;const last=pageCount()-1;
  if(n>last){if(WIN.b<cur.n){fill(WIN.b,Math.min(cur.n,WIN.b+CH));place(0,false);return after()}n=last}
  if(n<0){if(WIN.a>0){fill(Math.max(0,WIN.a-CH),WIN.a);place(pageCount()-1,false);return after()}n=0}
  place(n,anim);after()}
function goTo(i){if(!cur)return;i=Math.max(0,Math.min(i,cur.n-1));if(!blockEl(i))fill(...winFor(i));
  const e=blockEl(i),sc=$('#sc'),t=$('#txt');
  if(paged()){sc.scrollTop=0;place(Math.floor((e.offsetLeft+2)/strideW()),false);after()}
  else{t.style.transition='none';t.style.transform='';sc.scrollLeft=0;sc.scrollTop=padT()+e.offsetTop-off()}}
function prog(){if(!cur)return;const p=Math.round(cur.pos/Math.max(1,cur.n-1)*100);$('#pb').style.width=p+'%';$('#pc').textContent=p+'%'}
/* rolagem: acrescenta/retira blocos nas pontas sem saltos */
function more(dir){if(loading||!cur)return;const sc=$('#sc'),t=$('#txt');let did=false;
  if(dir>0&&WIN.b<cur.n){const nb=Math.min(cur.n,WIN.b+50),f=document.createDocumentFragment();for(let i=WIN.b;i<nb;i++)f.append(mkBlock(i));t.append(f);WIN.b=nb;did=true;
    if(WIN.b-WIN.a>CH*3){const rm=WIN.b-WIN.a-CH*2,h0=t.offsetHeight;for(let j=0;j<rm;j++)t.firstChild.remove();WIN.a+=rm;sc.scrollTop-=h0-t.offsetHeight}}
  else if(dir<0&&WIN.a>0){const na=Math.max(0,WIN.a-50),f=document.createDocumentFragment();for(let i=na;i<WIN.a;i++)f.append(mkBlock(i));const h0=t.offsetHeight;t.prepend(f);sc.scrollTop+=t.offsetHeight-h0;WIN.a=na;did=true;
    if(WIN.b-WIN.a>CH*3){const rm=WIN.b-WIN.a-CH*2;for(let j=0;j<rm;j++)t.lastChild.remove();WIN.b-=rm}}
  if(did){loading=true;requestAnimationFrame(()=>loading=false)}}
$('#sc').addEventListener('scroll',()=>{const sc=$('#sc');if(paged()){if(sc.scrollLeft)sc.scrollLeft=0;return}if(!cur)return;
  if(!loading){if(sc.scrollTop+sc.clientHeight*2.5>sc.scrollHeight)more(1);else if(sc.scrollTop<sc.clientHeight*1.5)more(-1)}
  cur.pos=topIdx();prog();save()},{passive:true});
/* deslizar: segue o dedo e, ao soltar, vira exatamente uma página */
$('#sc').addEventListener('pointerdown',e=>{if(!paged()||!cur)return;Object.assign(sw,{arm:true,on:false,x0:e.clientX,y0:e.clientY,t0:Date.now(),id:e.pointerId,dx:0})});
$('#sc').addEventListener('pointermove',e=>{if(!sw.arm||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x0,dy=e.clientY-sw.y0;
  if(!sw.on){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4&&!getSelection().toString()){sw.on=true;$('#txt').style.transition='none'}else return}
  sw.dx=dx;const edge=(pg===0&&WIN.a===0&&dx>0)||(pg>=pageCount()-1&&WIN.b>=cur.n&&dx<0);$('#txt').style.transform='translateX('+(-pg*strideW()+(edge?dx*.3:dx))+'px)'});
const swEnd=()=>{if(!sw.arm)return;sw.arm=false;if(!sw.on)return;sw.on=false;sw.end=Date.now();
  const fast=Math.abs(sw.dx)/(Date.now()-sw.t0+1)>.4;setPage(Math.abs(sw.dx)>strideW()*.18||fast?pg+(sw.dx<0?1:-1):pg)};
$('#sc').addEventListener('pointerup',swEnd);$('#sc').addEventListener('pointercancel',swEnd);
$('#sc').onclick=ev=>{if(Date.now()-sw.end<350||getSelection().toString().trim())return;
  const dw=ev.target.closest&&ev.target.closest('.dw');if(dw){openWord(dw);return}
  if(sheetOpen()){closeSheets();return}
  if(paged()&&(ev.clientX<innerWidth*.22||ev.clientX>innerWidth*.78)){setPage(pg+(ev.clientX<innerWidth/2?-1:1));return}
  $('#bt').hidden=!$('#bt').hidden};
$('#bk').onclick=()=>Nav.back();
function renderFav(){const l=$('#fl');l.textContent='';const key=userKey(cur);
  if(cur.marks.length){l.append(elt('h3','bt','Marcadores'));
    cur.marks.forEach(m=>{const d=elt('div','fv');d.append(elt('span','',m.s||'(marcador)'));
      const g=elt('button','','Ir');g.onclick=()=>{closeSheets();jump(m.i)};
      const x=elt('button','','Remover');x.onclick=async()=>{cur.marks=cur.marks.filter(y=>y!==m);try{await put(cur)}catch(e){}renderFav()};
      d.append(g,x);l.append(d)})}
  l.append(elt('h3','bt','Trechos'));
  if(!cur.fav.length)l.append(elt('p','emp','Selecione um trecho no texto (segure e arraste) e toque em Favoritar.'));
  cur.fav.forEach(f=>{const d=elt('div','fv');d.style.flexWrap='wrap';d.append(elt('span','',f.s));
    if(f.n){const n=elt('span','nt',f.n);n.style.flexBasis='100%';d.append(n)}
    if(!f.lost){const g=elt('button','','Ir');g.onclick=()=>{closeSheets();jump(f.i)};d.append(g)}
    const nb=elt('button','',f.n?'Editar nota':'Nota');nb.onclick=()=>editNote(key,f);
    const r=elt('button','','Remover');r.onclick=async()=>{cur.fav=cur.fav.filter(x=>x!==f);try{await put(cur)}catch(e){}renderFav();repaintFav(f)};   // remove o trecho inteiro (todos os blocos)
    d.append(nb,r);l.append(d)})}
