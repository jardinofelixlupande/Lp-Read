/* DMRead – Leitor: abrir e fechar o livro, posição, rolagem e páginas (deslizar uma de cada vez) */
const paged=()=>S.mode==='pages';
let pg=0,tm;const sw={arm:false,on:false,x0:0,y0:0,dx:0,t0:0,id:0,end:0};
const strideW=()=>$('#sc').clientWidth;
const pageCount=()=>Math.max(1,Math.round(($('#txt').scrollWidth+2*S.mr)/strideW()));
function openBook(b){cur=b;hq=null;back=null;$('#sn').hidden=$('#jb').hidden=true;b.t=Date.now();
  $('#lib').hidden=true;$('#rd').hidden=false;$('#tt').textContent=cleanTitle(b.title);
  const c=$('#txt');c.innerHTML='';
  b.blocks.forEach((k,i)=>{const e=document.createElement(k.k==='f'?'figure':k.k==='h'?'h'+(k.lv||2):'p');e.dataset.i=i;
    if(k.k==='f'){e.className='fig';const im=new Image();im.src=k.src;im.loading='lazy';im.alt=k.lb||'Figura';
      const cp=document.createElement('span');cp.textContent=(k.lb||'Figura')+' · p. '+k.n+' · toque para ampliar';e.append(im,cp);
      e.onclick=ev=>{ev.stopPropagation();$('#im').src=k.src;resetZ();$('#iv').hidden=false;Nav.push('viewer',()=>{$('#iv').hidden=true})}}
    else paint(e,k,i);c.append(e)});
  Nav.push('reader',closeBook);
  requestAnimationFrame(()=>{goTo(b.pos);prog()});renderFav()}
async function closeBook(){try{await put(cur)}catch(e){}cur=null;hideSheets();$('#iv').hidden=true;$('#rd').hidden=true;$('#lib').hidden=false;renderLib()}
function topIdx(){const ch=$('#txt').children,p=paged(),y=p?pg*strideW()-2:$('#sc').scrollTop+80;let lo=0,hi=ch.length-1;
  while(lo<hi){const m=(lo+hi)>>1;(p?ch[m].offsetLeft:ch[m].offsetTop)<y?lo=m+1:hi=m}return lo}
const save=()=>{clearTimeout(tm);tm=setTimeout(async()=>{if(cur)try{await put(cur)}catch(e){}},400)};
function setPage(n,anim=true){const t=$('#txt');pg=Math.max(0,Math.min(n,pageCount()-1));
  t.style.transition=anim?'transform .28s cubic-bezier(.2,.8,.2,1)':'none';t.style.transform='translateX('+(-pg*strideW())+'px)';
  if(cur){cur.pos=topIdx();prog();save();if(back!=null&&Date.now()-jumpAt>900)clearBack()}}
function goTo(i){const e=$('#txt').children[i],sc=$('#sc'),t=$('#txt');if(!e)return;
  if(paged()){sc.scrollTop=0;setPage(Math.floor((e.offsetLeft+2)/strideW()),false)}
  else{t.style.transition='none';t.style.transform='';sc.scrollLeft=0;sc.scrollTop=e.offsetTop-80}}
function prog(){if(!cur)return;const p=Math.round(cur.pos/Math.max(1,cur.n-1)*100);
  $('#pb').style.width=p+'%';$('#pc').textContent=(paged()?'p. '+(pg+1)+'/'+pageCount()+' · ':'')+p+'%'}
$('#sc').addEventListener('scroll',()=>{const sc=$('#sc');if(paged()){if(sc.scrollLeft)sc.scrollLeft=0;return}if(!cur)return;cur.pos=topIdx();prog();save()},{passive:true});
/* deslizar: segue o dedo e, ao soltar, vira exatamente uma página (nunca várias) */
$('#sc').addEventListener('pointerdown',e=>{if(!paged()||!cur)return;Object.assign(sw,{arm:true,on:false,x0:e.clientX,y0:e.clientY,t0:Date.now(),id:e.pointerId,dx:0})});
$('#sc').addEventListener('pointermove',e=>{if(!sw.arm||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x0,dy=e.clientY-sw.y0;
  if(!sw.on){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4&&!getSelection().toString()){sw.on=true;$('#txt').style.transition='none'}else return}
  sw.dx=dx;const last=pageCount()-1,off=(pg===0&&dx>0)||(pg>=last&&dx<0)?dx*.3:dx;$('#txt').style.transform='translateX('+(-pg*strideW()+off)+'px)'});
const swEnd=e=>{if(!sw.arm)return;sw.arm=false;if(!sw.on)return;sw.on=false;sw.end=Date.now();
  const fast=Math.abs(sw.dx)/(Date.now()-sw.t0+1)>.4,n=Math.abs(sw.dx)>strideW()*.18||fast?pg+(sw.dx<0?1:-1):pg;setPage(n)};
$('#sc').addEventListener('pointerup',swEnd);$('#sc').addEventListener('pointercancel',swEnd);
$('#sc').onclick=ev=>{if(Date.now()-sw.end<350||getSelection().toString().trim())return;
  const dw=ev.target.closest&&ev.target.closest('.dw');if(dw){openWord(dw);return}
  if(sheetOpen()){closeSheets();return}
  if(paged()&&(ev.clientX<innerWidth*.22||ev.clientX>innerWidth*.78)){setPage(pg+(ev.clientX<innerWidth/2?-1:1));return}
  $('#bt').hidden=!$('#bt').hidden};
$('#bk').onclick=()=>Nav.back();
function renderFav(){const l=$('#fl');l.innerHTML=cur.fav.length?'':'<p style="opacity:.7">Selecione um trecho no texto (segure e arraste) e toque em Favoritar.</p>';
  cur.fav.forEach(f=>{const d=document.createElement('div');d.className='fv';d.innerHTML='<span></span><button>Ir</button><button>Remover</button>';
    d.querySelector('span').textContent=f.s;const [g,r]=d.querySelectorAll('button');
    g.onclick=()=>{closeSheets();jump(f.i)};
    r.onclick=async()=>{cur.fav=cur.fav.filter(x=>x!==f);try{await put(cur)}catch(e){}renderFav();repaint(f.i)};l.append(d)})}
