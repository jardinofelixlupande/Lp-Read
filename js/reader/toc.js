/* DMRead – Sumário (lista de títulos) */
function openToc(){const l=$('#tl');l.innerHTML='';
  const hs=cur.blocks.map((k,i)=>[k,i]).filter(([k])=>k.k==='h'&&!/^[IVXLC]+\.?$/.test(k.t));
  if(!hs.length)l.innerHTML='<p style="opacity:.7">Nenhum título detetado neste livro.</p>';
  hs.forEach(([k,i])=>{const b=document.createElement('button');b.className='ti l'+(k.lv||2);b.textContent=k.t;b.onclick=()=>{closeSheets();jump(i)};l.append(b)});
  openSheet('#ts')}
$('#ti').onclick=()=>{if(cur)openToc()};
