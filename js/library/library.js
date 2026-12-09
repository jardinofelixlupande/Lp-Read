/* DMRead – Biblioteca: cartões com a capa do livro, progresso e "continuar a ler" */
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const TRASH='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';
async function renderLib(){let bs=[];
  try{bs=await all();$('#msg').textContent=''}catch(e){$('#msg').textContent='O armazenamento do aparelho não está disponível. Pode ler, mas o progresso não será guardado.'}
  bs.sort((a,b)=>(b.t||0)-(a.t||0));const L=$('#list');L.innerHTML='';
  $('#empty').hidden=bs.length>0;$('#more').hidden=!bs.length;
  bs.forEach((b,i)=>{const p=b.n?Math.round(b.pos/b.n*100):0,tt=cleanTitle(b.title);
    if(!i&&p>0&&p<100){const l=document.createElement('p');l.className='lbl';l.textContent='Continuar a ler';L.append(l)}
    const d=document.createElement('article');d.className='bk';d.setAttribute('role','button');
    d.innerHTML='<div class="cv"></div><div class="t"><b></b><small></small><div class="bar"><i></i></div></div><button class="del" aria-label="Apagar livro">'+TRASH+'</button>';
    const cv=d.querySelector('.cv');
    if(b.cover){const im=new Image();im.src=b.cover;im.alt='';cv.append(im);cv.classList.add('img')}
    else{cv.textContent=(tt.match(/\p{L}/u)||['?'])[0].toUpperCase();cv.style.setProperty('--h',hue(tt))}
    d.querySelector('b').textContent=tt;d.querySelector('small').textContent=p+'% lido';d.querySelector('i').style.width=p+'%';
    const x=d.querySelector('.del');
    d.onclick=()=>openBook(b);
    x.onclick=async e=>{e.stopPropagation();
      if(x.dataset.c){await del(b.id);Cloud.remove(b.id);renderLib();toast('Livro removido. Os seus trechos e notas ficam guardados.',3600)}
      else{x.dataset.c=1;x.classList.add('ask');x.textContent='Apagar?';setTimeout(()=>{if(x.isConnected){delete x.dataset.c;x.classList.remove('ask');x.innerHTML=TRASH}},3000)}};
    L.append(d)});
  if(typeof renderCloudList==='function')renderCloudList()}
