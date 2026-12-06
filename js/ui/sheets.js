/* DMRead – Painéis (bottom sheets): modais com fundo escurecido.
   Bloqueiam os gestos por baixo; tocar fora, arrastar a pega para baixo, "Fechar" ou o botão voltar fecham. */
const SHEETS='#sh,#fs,#ss,#mn,#ts,#wd,#vc';
const hideSheets=()=>{document.querySelectorAll(SHEETS).forEach(s=>{s.hidden=true;s.style.transform=''});$('#scrim').hidden=true;document.documentElement.classList.remove('sh')};
const sheetOpen=()=>!$('#scrim').hidden;
const closeSheets=()=>{hideSheets();Nav.pop('sheet')};
const openSheet=id=>{hideSheets();$(id).hidden=false;$('#scrim').hidden=false;document.documentElement.classList.add('sh');if(!Nav.has('sheet'))Nav.push('sheet',hideSheets)};
$('#scrim').onclick=closeSheets;
document.querySelectorAll(SHEETS).forEach(s=>{const g=document.createElement('div');g.className='grab';s.prepend(g);let y0=null;
  g.addEventListener('pointerdown',e=>{y0=e.clientY;g.setPointerCapture(e.pointerId);s.style.transition='none'});
  g.addEventListener('pointermove',e=>{if(y0!=null)s.style.transform='translateY('+Math.max(0,e.clientY-y0)+'px)'});
  const up=e=>{if(y0==null)return;const dy=e.clientY-y0;y0=null;s.style.transition='';s.style.transform='';if(dy>90)closeSheets()};
  g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up)});
