/* LPRead – Painéis (bottom sheets): modais com fundo escurecido.
   Bloqueiam os gestos por baixo. Fecham ao tocar fora, ao arrastar para baixo em QUALQUER ponto do painel, em "Fechar" ou no botão voltar. */
const SHEETS='#sh,#fs,#ss,#mn,#ts,#wd,#vc,#ex,#nt,#ac,#cbk';
const hideSheets=()=>{document.querySelectorAll(SHEETS).forEach(s=>{s.hidden=true;s.style.transform='';s.style.transition=''});$('#scrim').hidden=true;document.documentElement.classList.remove('sh')};
const sheetOpen=()=>!$('#scrim').hidden;
const closeSheets=()=>{hideSheets();Nav.pop('sheet')};
const openSheet=id=>{hideSheets();$(id).hidden=false;$('#scrim').hidden=false;$('#scrim').classList.toggle('lite',id==='#ss');document.documentElement.classList.add('sh');if(!Nav.has('sheet'))Nav.push('sheet',hideSheets)};
$('#scrim').onclick=closeSheets;
document.querySelectorAll(SHEETS).forEach(s=>{const g=document.createElement('div');g.className='grab';s.prepend(g);let y0=0,drag=false,top0=0;
  s.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;drag=false;top0=s.scrollTop},{passive:true});
  s.addEventListener('touchmove',e=>{const dy=e.touches[0].clientY-y0;
    if(!drag&&dy>16&&top0<=0&&s.scrollTop<=0)drag=true;
    if(drag){if(e.cancelable)e.preventDefault();s.style.transition='none';s.style.transform='translateY('+Math.max(0,dy)+'px)'}},{passive:false});
  const end=e=>{if(!drag)return;drag=false;const dy=e.changedTouches[0].clientY-y0;s.style.transition='';s.style.transform='';if(dy>110)closeSheets()};
  s.addEventListener('touchend',end);s.addEventListener('touchcancel',end)});
