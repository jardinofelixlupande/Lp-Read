/* DMRead – Importação e processamento de PDF */
/* importação */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
/* importa um PDF já lido em memória (ArrayBuffer). Chamado por intake.js, depois de verificar duplicados */
async function importPdf(data,fname,meta={}){
  const m=$('#msg');m.textContent='Lendo o PDF…';
  const nb=(await all().catch(()=>[])).length;if(S.max&&nb>=S.max){m.textContent='Limite de '+S.max+' livros atingido. Apague um livro ou aumente o limite no menu ⋮.';return}
  try{
    const pdf=await pdfjsLib.getDocument({data}).promise;
    const ol=await readOutline(pdf);
    let cover='';try{const p1=await pdf.getPage(1),v1=p1.getViewport({scale:1}),vp=p1.getViewport({scale:220/v1.width}),cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
      await p1.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;cover=cv.toDataURL('image/jpeg',.72)}catch(e){}
    const pages=[],hs=[];
    for(let n=1;n<=pdf.numPages;n++){
      m.textContent='Processando página '+n+' de '+pdf.numPages+'…';
      const pg=await pdf.getPage(n),H=pg.getViewport({scale:1}).height,tc=await pg.getTextContent(),lines=[];
      for(const i of tc.items){
        const y=i.transform[5];if(!i.str.trim()&&!lines.length)continue;
        if(y<H*.02||y>H*.985)continue;
        const h=Math.hypot(i.transform[2],i.transform[3])||i.height,L=lines[lines.length-1];
        if(L&&Math.abs(L.y-y)<h*.4){L.t+=i.str;L.h=Math.max(L.h,h);L.xe=Math.max(L.xe,i.transform[4]+i.width);if(i.str.trim())L.segs.push({x:i.transform[4],xe:i.transform[4]+i.width})}
        else lines.push({y,h,t:i.str,x:i.transform[4],xe:i.transform[4]+i.width,segs:i.str.trim()?[{x:i.transform[4],xe:i.transform[4]+i.width}]:[]})}
      let ls=lines.filter(l=>l.t.trim()&&!(/^\s*\d+\s*$/.test(l.t)&&(l.y<H*.1||l.y>H*.9)));
      ls.forEach(l=>hs.push(l.h));
      const ops=await pg.getOperatorList(),O=pdfjsLib.OPS,W=pg.getViewport({scale:1}).width,bx=[];
      const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
      let cm=[1,0,0,1,0,0];const st=[];
      ops.fnArray.forEach((f,j)=>{const a=ops.argsArray[j];
        if(f===O.save)st.push(cm);else if(f===O.restore)cm=st.pop()||cm;else if(f===O.transform)cm=mul(cm,a);
        else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintImageMaskXObject){
          const xs=[cm[4],cm[4]+cm[0],cm[4]+cm[2],cm[4]+cm[0]+cm[2]],ys=[cm[5],cm[5]+cm[1],cm[5]+cm[3],cm[5]+cm[1]+cm[3]],
            r=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
          if(r[2]-r[0]>W*.15&&r[3]-r[1]>W*.1&&r[2]-r[0]<W*.97&&!bx.some(q=>Math.abs(q[0]-r[0])<4&&Math.abs(q[1]-r[1])<4))bx.push(r)}});
      ls=splitBlocks(ls,bx);
      const imgs=[];
      if(bx.length){
        
        for(const r of bx){const sc=Math.min(5,Math.max(2,1800/(r[2]-r[0]))),v0=pg.getViewport({scale:sc}),q=v0.convertToViewportRectangle(r),x=Math.max(0,Math.min(q[0],q[2])-8),y=Math.max(0,Math.min(q[1],q[3])-8),
            w=Math.min(v0.width-x,Math.abs(q[2]-q[0])+16),h=Math.min(v0.height-y,Math.abs(q[3]-q[1])+16),k=document.createElement('canvas');
          k.width=Math.round(w);k.height=Math.round(h);await pg.render({canvasContext:k.getContext('2d'),viewport:pg.getViewport({scale:sc,offsetX:-x,offsetY:-y})}).promise;imgs.push({src:k.toDataURL('image/jpeg',.92),cy:(r[1]+r[3])/2,lb:r[4]})}}
      pages.push({n,ls,imgs,W,H,ml:marg(ls),mx:Math.max(0,...ls.map(l=>l.xe))})}
    const ec=new Map(),edge=(p,l)=>l.y<p.H*.1||l.y>p.H*.9;
    pages.forEach(p=>{const s=new Set();p.ls.forEach(l=>{if(edge(p,l)){const k=nzs(l.t);if(k&&!s.has(k)){s.add(k);ec.set(k,(ec.get(k)||0)+1)}}})});
    const lim=Math.max(3,pages.length*.05);pages.forEach(p=>{p.ls=p.ls.filter(l=>!(edge(p,l)&&(ec.get(nzs(l.t))||0)>=lim))});
    hs.sort((x,y)=>x-y);const med=hs[Math.floor(hs.length/2)]||10,blocks=buildBlocks(pages,ol,med);
    if(blocks.length<3)throw new Error('Pouco texto encontrado. O PDF pode ser escaneado.');
    const b={id:'b'+Date.now(),title:fname.replace(/\.pdf$/i,''),hash:meta.hash||'',size:meta.size||0,blocks,cover,pos:0,n:blocks.length,fav:[],t:Date.now()};
    const rec=await restoreUser(b).catch(()=>false);
    try{await putContent(b);await put(b)}catch(e){}Cloud.pushBook(b);
    m.textContent='';await renderLib();openBook(b);if(rec)toast('Recuperámos os seus trechos, notas e a posição de leitura.',4200)
  }catch(err){m.textContent=friendlyErr(err)}}
const friendlyErr=err=>err&&err.name==='PasswordException'?'Este PDF está protegido por palavra-passe. Retire a proteção e tente de novo.':err&&err.name==='InvalidPDFException'?'O ficheiro está corrompido ou não é um PDF válido.':'Não foi possível importar: '+((err&&err.message)||'erro desconhecido');
