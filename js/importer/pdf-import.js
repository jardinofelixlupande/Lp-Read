/* DMRead – Importação e processamento de PDF.
   Com progresso e cancelamento, tempo limite por passo, página com erro não deita a importação abaixo, orçamento de memória para imagens e "tentar de novo". */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const friendlyErr=err=>err&&err.name==='PasswordException'?'Este PDF está protegido por palavra-passe. Retire a proteção e tente de novo.':
  err&&err.name==='InvalidPDFException'?'O ficheiro está corrompido ou não é um PDF válido.':
  err&&err.name==='TimeoutError'?err.message+' Tente de novo; se se repetir, o PDF pode ser demasiado pesado para este aparelho.':
  'Não foi possível importar: '+((err&&err.message)||'erro desconhecido');
/* importa um PDF já lido em memória (ArrayBuffer). Chamado por intake.js, depois de verificar duplicados */
async function importPdf(data,fname,meta={}){
  const nb=(await all().catch(()=>[])).length;
  if(S.max&&nb>=S.max){Busy.fail('Limite de '+S.max+' livros atingido. Apague um livro ou aumente o limite em ⋮ → Limite de livros.');return}
  const keep=data.byteLength<150*1048576;   // guarda o original para poder tentar de novo
  Busy.show('A importar «'+cleanTitle(fname)+'»','A abrir o PDF…',{cancel:true});
  let pdf=null;
  try{
    pdf=await tmo(pdfjsLib.getDocument({data:keep?new Uint8Array(data.slice(0)):data}).promise,40000,'O PDF demorou demasiado a abrir.');
    const ol=await readOutline(pdf);
    let cover='';try{const p1=await pdf.getPage(1),v1=p1.getViewport({scale:1}),vp=p1.getViewport({scale:220/v1.width}),cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
      await p1.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;cover=cv.toDataURL('image/jpeg',.72)}catch(e){}
    const pages=[],hs=[];let bad=0,imgBytes=0,omitted=false;
    for(let n=1;n<=pdf.numPages;n++){
      if(Busy.cancelled)return;
      Busy.progress(n/pdf.numPages,'Página '+n+' de '+pdf.numPages);
      try{
        const pg=await tmo(pdf.getPage(n),25000),H=pg.getViewport({scale:1}).height,tc=await tmo(pg.getTextContent(),25000),lines=[];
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
        for(const r of bx){
          if(imgBytes>45e6){omitted=true;break}   // orçamento de memória: o texto continua completo
          const sc=Math.min(3,Math.max(1.6,1500/(r[2]-r[0]))),v0=pg.getViewport({scale:sc}),q=v0.convertToViewportRectangle(r),x=Math.max(0,Math.min(q[0],q[2])-8),y=Math.max(0,Math.min(q[1],q[3])-8),
            w=Math.min(v0.width-x,Math.abs(q[2]-q[0])+16),h=Math.min(v0.height-y,Math.abs(q[3]-q[1])+16),k=document.createElement('canvas');
          k.width=Math.round(w);k.height=Math.round(h);await pg.render({canvasContext:k.getContext('2d'),viewport:pg.getViewport({scale:sc,offsetX:-x,offsetY:-y})}).promise;
          const src=k.toDataURL('image/jpeg',.85);imgBytes+=src.length;imgs.push({src,cy:(r[1]+r[3])/2,lb:r[4]})}
        pages.push({n,ls,imgs,W,H,ml:marg(ls),mx:Math.max(0,...ls.map(l=>l.xe))});
      }catch(e){bad++;pages.push({n,ls:[],imgs:[],W:1,H:1,ml:0,mx:0})}
      if(n%8===0)await new Promise(r=>setTimeout(r,0));   // deixa o ecrã respirar
    }
    if(bad>pdf.numPages*.5)throw new Error('Não foi possível ler a maior parte das páginas.');
    const ec=new Map(),edge=(p,l)=>l.y<p.H*.1||l.y>p.H*.9;
    pages.forEach(p=>{const s=new Set();p.ls.forEach(l=>{if(edge(p,l)){const k=nzs(l.t);if(k&&!s.has(k)){s.add(k);ec.set(k,(ec.get(k)||0)+1)}}})});
    const lim=Math.max(3,pages.length*.05);pages.forEach(p=>{p.ls=p.ls.filter(l=>!(edge(p,l)&&(ec.get(nzs(l.t))||0)>=lim))});
    hs.sort((x,y)=>x-y);const med=hs[Math.floor(hs.length/2)]||10,blocks=buildBlocks(pages,ol,med);
    if(blocks.length<3)throw new Error('Pouco texto encontrado. O PDF pode ser digitalizado (imagens de páginas), e isso ainda não é suportado.');
    Busy.progress(1,'A guardar o livro…');
    const b={id:'b'+Date.now(),title:fname.replace(/\.pdf$/i,''),hash:meta.hash||'',size:meta.size||0,blocks,cover,pos:0,n:blocks.length,fav:[],marks:[],t:Date.now()};
    const rec=await restoreUser(b).catch(()=>false);
    await putContent(b);await put(b);Cloud.pushBook(b);
    Busy.hide();await renderLib();openBook(b);
    if(rec)toast('Recuperámos os seus trechos, notas e a posição de leitura.',4200);
    else if(bad)toast(bad+' página(s) não puderam ser lidas e foram ignoradas.',4500);
    else if(omitted)toast('Algumas imagens foram omitidas para poupar memória.',4500);
  }catch(err){console.error(err);Busy.fail(friendlyErr(err),keep?{retry:()=>importPdf(data,fname,meta)}:{})}
  finally{try{pdf&&pdf.destroy()}catch(e){}}}
