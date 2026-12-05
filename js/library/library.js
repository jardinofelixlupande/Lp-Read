/* LPRead – Biblioteca de livros */
async function renderLib(){
  let bs=[];try{bs=await all()}catch(e){$('#msg').textContent='O armazenamento do navegador não está disponível aqui. Você ainda pode ler, mas o progresso não será salvo.'}
  bs.sort((a,b)=>(b.t||0)-(a.t||0));
  $('#list').innerHTML='';
  $('#empty').hidden=bs.length>0;$('#more').hidden=!bs.length;
  bs.forEach(b=>{const d=document.createElement('div');d.className='bk';
    const p=b.n?Math.round(b.pos/b.n*100):0;
    d.innerHTML='<div class="t"><b></b><small>'+p+'% lido</small><div class="bar"><i style="width:'+p+'%"></i></div></div><button>Abrir</button><button>Apagar</button>';
    d.querySelector('b').textContent=b.title;
    const [o,x]=d.querySelectorAll('button');
    o.onclick=()=>openBook(b);x.onclick=async()=>{if(x.dataset.c){await del(b.id);renderLib()}else{x.dataset.c=1;x.textContent='Confirmar'}};
    $('#list').append(d)})}
