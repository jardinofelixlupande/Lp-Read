/* LPRead – Importação e processamento de PDF */
/* importação */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
$('#f').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;
  const m=$('#msg');m.textContent='Lendo o PDF…';
  const nb=(await all().catch(()=>[])).length;if(S.max&&nb>=S.max){m.textContent='Limite de '+S.max+' livros atingido. Apague um livro ou aumente o limite no menu ⋮.';return}
  try{
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    const pages=[],hs=[];
    for(let n=1;n<=pdf.numPages;n++){
      m.textContent='Processando página '+n+' de '+pdf.numPages+'…';
      const pg=await pdf.getPage(n),H=pg.getViewport({scale:1}).height,tc=await pg.getTextContent(),lines=[];
      for(const i of tc.items){
        const y=i.transform[5];if(!i.str.trim()&&!lines.length)continue;
        if(y<H*.06||y>H*.94)continue;
        const h=Math.hypot(i.transform[2],i.transform[3])||i.height,L=lines[lines.length-1];
        if(L&&Math.abs(L.y-y)<h*.4){L.t+=i.str;L.h=Math.max(L.h,h);L.xe=Math.max(L.xe,i.transform[4]+i.width)}
        else lines.push({y,h,t:i.str,x:i.transform[4],xe:i.transform[4]+i.width})}
      const ls=lines.filter(l=>l.t.trim()&&!/^\s*\d+\s*$/.test(l.t));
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
      const imgs=[];
      if(bx.length){
        
        for(const r of bx){const sc=Math.min(5,Math.max(2,1800/(r[2]-r[0]))),v0=pg.getViewport({scale:sc}),q=v0.convertToViewportRectangle(r),x=Math.max(0,Math.min(q[0],q[2])-8),y=Math.max(0,Math.min(q[1],q[3])-8),
            w=Math.min(v0.width-x,Math.abs(q[2]-q[0])+16),h=Math.min(v0.height-y,Math.abs(q[3]-q[1])+16),k=document.createElement('canvas');
          k.width=Math.round(w);k.height=Math.round(h);await pg.render({canvasContext:k.getContext('2d'),viewport:pg.getViewport({scale:sc,offsetX:-x,offsetY:-y})}).promise;imgs.push({src:k.toDataURL('image/jpeg',.92),cy:(r[1]+r[3])/2})}}
      pages.push({n,ls,imgs,mx:Math.max(0,...ls.map(l=>l.xe))})}
    hs.sort((a,b)=>a-b);const med=hs[Math.floor(hs.length/2)]||10,blocks=[];let c=null,prev=null;
    const flush=()=>{if(c&&c.t)blocks.push(c);c=null};
    for(const p of pages){let first=true;const im2=p.imgs.slice().sort((a,b)=>b.cy-a.cy);
      for(const l of p.ls){while(im2.length&&im2[0].cy>l.y){flush();const im=im2.shift();blocks.push({k:'f',src:im.src,n:p.n});prev=null}
        const t=l.t.replace(/\s+/g,' ').trim(),head=l.h>med*1.25&&t.length<120;
        let np;
        if(!c)np=true;
        else if(head||(prev&&prev.head))np=!(head&&prev&&prev.head&&!first&&Math.abs(l.h-prev.h)<prev.h*.1&&prev.y-l.y<prev.h*2);
        else if(first)np=/[.!?:”"…]$/.test(c.t);
        else np=(prev.y-l.y>prev.h*1.9)||(prev.xe<p.mx*.8&&/[.!?”"…]$/.test(c.t));
        if(np){flush();c={k:head?'h':'p',t,lv:head?(l.h>med*1.9?1:l.h>med*1.5?2:3):0}}
        else if(c.t.endsWith('-')&&/^[a-zà-ú]/.test(t))c.t=c.t.slice(0,-1)+t;
        else c.t+=' '+t;
        prev={y:l.y,h:l.h,xe:l.xe,head};first=false}
      for(const im of im2){flush();blocks.push({k:'f',src:im.src,n:p.n});prev=null}}
    flush();
    if(blocks.length<3)throw new Error('Pouco texto encontrado. O PDF pode ser escaneado.');
    const b={id:'b'+Date.now(),title:file.name.replace(/\.pdf$/i,''),blocks,pos:0,n:blocks.length,fav:[],t:Date.now()};
    try{await put(b)}catch(e){}
    m.textContent='';await renderLib();openBook(b)
  }catch(err){m.textContent='Não foi possível importar: '+err.message}};
