/* LPRead – Leitor: abrir livro, rolagem, progresso, favoritos */
/* leitor */
function openBook(b){cur=b;history.pushState({lp:1},'');hq=null;back=null;$('#sn').hidden=$('#jb').hidden=true;b.t=Date.now();$('#lib').hidden=true;$('#rd').hidden=false;$('#tt').textContent=b.title;
  const c=$('#txt');c.innerHTML='';
  b.blocks.forEach((k,i)=>{const e=document.createElement(k.k==='f'?'figure':k.k==='h'?'h'+(k.lv||2):'p');e.dataset.i=i;
    if(k.k==='f'){e.className='fig';const im=new Image();im.src=k.src;im.loading='lazy';im.alt=k.lb||'Figura';const cp=document.createElement('span');cp.textContent=(k.lb||'Figura')+' · p. '+k.n+' · toque para ampliar';e.append(im,cp);e.onclick=ev=>{ev.stopPropagation();$('#im').src=k.src;resetZ();$('#iv').hidden=false}}
    else paint(e,k,i);c.append(e)});
  requestAnimationFrame(()=>{goTo(b.pos);prog()});renderFav()}
function topIdx(){const sc=$('#sc'),ch=$('#txt').children,pg=S.mode==='pages',y=pg?sc.scrollLeft-2:sc.scrollTop+80;let lo=0,hi=ch.length-1;
  while(lo<hi){const m=(lo+hi)>>1;(pg?ch[m].offsetLeft:ch[m].offsetTop)<y?lo=m+1:hi=m}return lo}
function goTo(i){const e=$('#txt').children[i],sc=$('#sc');if(!e)return;
  if(S.mode==='pages'){sc.scrollTop=0;sc.scrollLeft=Math.floor((e.offsetLeft+2)/sc.clientWidth)*sc.clientWidth}else{sc.scrollLeft=0;sc.scrollTop=e.offsetTop-80}}
function prog(){if(!cur)return;const p=Math.round(cur.pos/Math.max(1,cur.n-1)*100);$('#pb').style.width=p+'%';$('#pc').textContent=p+'%'}
let tm;$('#sc').onscroll=()=>{clearTimeout(tm);tm=setTimeout(async()=>{const sc=$('#sc');
  if(S.mode==='pages'){const w=sc.clientWidth,t=Math.round(sc.scrollLeft/w)*w;if(Math.abs(t-sc.scrollLeft)>2)sc.scrollTo({left:t,behavior:'smooth'})}
  cur.pos=topIdx();prog();try{await put(cur)}catch(e){}},200)};
$('#sc').onclick=ev=>{if(getSelection().toString().trim())return;
  const dw=ev.target.closest&&ev.target.closest('.dw');if(dw){openWord(dw);return}
  if(document.querySelector('#sh:not([hidden]),#fs:not([hidden]),#ss:not([hidden]),#mn:not([hidden]),#ts:not([hidden]),#wd:not([hidden]),#vc:not([hidden])'))closeSheets();
  else if(S.mode==='pages'&&(ev.clientX<innerWidth*.22||ev.clientX>innerWidth*.78))$('#sc').scrollBy({left:(ev.clientX<innerWidth/2?-1:1)*$('#sc').clientWidth,behavior:'smooth'});
  else $('#bt').hidden=!$('#bt').hidden};
async function closeBook(){try{await put(cur)}catch(e){}cur=null;$('#rd').hidden=true;$('#lib').hidden=false;renderLib()}
$('#bk').onclick=()=>{if(history.state&&history.state.lp)history.back();else closeBook()};
addEventListener('popstate',()=>{if(!cur)return;
  if(!$('#iv').hidden){$('#iv').hidden=true;history.pushState({lp:1},'');return}
  if(document.querySelector('#sh:not([hidden]),#fs:not([hidden]),#ss:not([hidden]),#mn:not([hidden]),#ts:not([hidden]),#wd:not([hidden]),#vc:not([hidden])')){closeSheets();history.pushState({lp:1},'');return}
  closeBook()});

function renderFav(){const l=$('#fl');l.innerHTML=cur.fav.length?'':'<p style="opacity:.7">Selecione um trecho no texto (segure e arraste) e toque em Favoritar trecho.</p>';
  cur.fav.forEach(f=>{const d=document.createElement('div');d.className='fv';d.innerHTML='<span></span><button>Ir</button><button>Remover</button>';
    d.querySelector('span').textContent=f.s;const [g,r]=d.querySelectorAll('button');
    g.onclick=()=>{closeSheets();jump(f.i)};
    r.onclick=async()=>{cur.fav=cur.fav.filter(x=>x!==f);try{await put(cur)}catch(e){}renderFav();repaint(f.i)};l.append(d)})}
