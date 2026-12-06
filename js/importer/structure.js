/* DMRead – Estrutura do livro: títulos (índice do PDF + regras), tabelas e fórmulas como imagem, parágrafos */
const nzs=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const KW1=/^(cap[ií]tulo|parte|livro)\s+([0-9]+|[ivxlc]+|um|dois|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez)(\s|$|[:.\-–—])/i,KW2=/^(pr[oó]logo|ep[ií]logo|introdu[cç][aã]o|conclus[aã]o|agradecimentos|pref[aá]cio|ap[eê]ndice|anexo|notas|refer[eê]ncias|bibliografia|sum[aá]rio|[ií]ndice)\s*$/i;
const marg=ls=>{const x=ls.filter(l=>l.t.length>40).map(l=>l.x).sort((a,b)=>a-b);return x.length?x[Math.floor(x.length*.2)]:Math.min(0,...ls.map(l=>l.x))};
async function readOutline(pdf){const ol=[];
  const walk=async(a,d)=>{for(const o of a||[]){let pi=-1;
    try{let dst=o.dest;if(typeof dst==='string')dst=await pdf.getDestination(dst);
      if(Array.isArray(dst)){const r=dst[0];pi=typeof r==='object'?await pdf.getPageIndex(r):r}}catch(e){}
    if(pi>=0&&o.title&&o.title.trim())ol.push({t:o.title.trim().replace(/\s+/g,' '),lv:Math.min(d,3),p:pi+1});
    await walk(o.items,d+1)}};
  try{await walk(await pdf.getOutline(),1)}catch(e){}return ol}
/* nível do título (0 = texto normal) sem índice: tamanho, palavra-chave, numeração, maiúsculas, centrado */
const NUM=/^(\d{1,3}|[IVXLC]{1,6})\.?$/;
function lvOf(l,t,med,W,ml){const r=l.h/med,len=t.length;if(len<1||len>90)return 0;
  const end=/[.,;:!?]$/.test(t),L=t.replace(/[^\p{L}]/gu,''),caps=L.length>=2&&L===L.toUpperCase(),
    ctr=Math.abs((l.x+l.xe)/2-W/2)<W*.05&&l.x-ml>W*.06&&(l.xe-l.x)<W*.85;
  if(NUM.test(t))return ctr?3:0;
  if(len<2)return 0;
  if(r>=1.9)return 1;if(r>=1.5)return 2;if(r>=1.25&&!end)return 3;
  if(t[0]!==t[0].toLowerCase()&&len<60&&(KW1.test(t)||KW2.test(t)))return 1;
  if(/^\d+(\.\d+)*[.)]?\s+\p{Lu}/u.test(t)&&!end&&len<60&&!/[,;—–]/.test(t)&&t.split(' ').length<=8)return t.match(/^\d+(\.\d+)*/)[0].split('.').length===1?2:3;
  if(caps&&!end&&len<70)return ctr?1:2;
  if(ctr&&!end&&len<70)return 2;return 0}
/* tabelas (3+ colunas) e fórmulas viram imagem recortada */
const GAP=l=>{const s=l.segs.slice().sort((a,b)=>a.x-b.x);let g=0;for(let j=1;j<s.length;j++)if(s[j].x-s[j-1].xe>l.h*1.5)g++;return g};
const MATH=t=>/[∑∫√∞≈≠≤≥±×÷∂∆]/.test(t)||(/=/.test(t)&&t.length<90&&(t.match(/[\d()+\-*\/^=]/g)||[]).length>t.length*.3);
function splitBlocks(ls,bx){const out=[],ty=ls.map(l=>/\.{4,}/.test(l.t)?'':GAP(l)>=2?'Tabela':MATH(l.t)?'Fórmula':'');let i=0;
  while(i<ls.length){const t=ty[i];if(!t){out.push(ls[i]);i++;continue}
    let j=i;while(j+1<ls.length&&ty[j+1]===t)j++;
    if(t==='Tabela'&&j===i){out.push(ls[i]);i++;continue}
    const g=ls.slice(i,j+1);
    bx.push([Math.min(...g.flatMap(l=>l.segs.map(s=>s.x)))-6,Math.min(...g.map(l=>l.y))-.3*g[g.length-1].h-4,Math.max(...g.map(l=>l.xe))+6,Math.max(...g.map(l=>l.y+l.h))+4,t]);i=j+1}
  return out}
function buildBlocks(pages,ol,med){const blocks=[],useOl=ol.length>=3;let c=null,prev=null,dc='';
  const flush=()=>{if(c&&c.t)blocks.push(c);c=null};
  for(const p of pages){let first=true;const ims=p.imgs.slice().sort((a,b)=>b.cy-a.cy),
      os=useOl?ol.filter(o=>o.p===p.n).map(o=>({...o,k:nzs(o.t),used:false})):[];
    const put=im=>{flush();blocks.push({k:'f',src:im.src,n:p.n,lb:im.lb});prev=null};
    for(const o of os){if(!p.ls.some(l=>{const k=nzs(l.t);return k&&(o.k===k||(k.length>3&&o.k.startsWith(k)))})){flush();blocks.push({k:'h',t:o.t,lv:o.lv});o.used=true;prev=null}}
    let skip=null;
    for(const l of p.ls){while(ims.length&&ims[0].cy>l.y)put(ims.shift());
      let t=l.t.replace(/\s+/g,' ').trim();const k=nzs(t);
      if(/^\p{L}$/u.test(t)&&l.h>med*1.4){dc=t;continue}
      if(skip){if(skip.full.startsWith(skip.acc+' '+k)){skip.acc+=' '+k;continue}skip=null}
      const lh=lvOf(l,t,med,p.W,p.ml);let lv=0,title=null;
      if(useOl){const o=os.find(o=>!o.used&&k&&(o.k===k||(k.length>3&&o.k.startsWith(k))));if(o){o.used=true;lv=o.lv;title=o.t;if(o.k!==k)skip={full:o.k,acc:k}}}
      else lv=lh;
      if(!lv&&lh&&c&&c.k==='h'&&prev&&prev.head&&(NUM.test(c.t)||c.m))lv=NUM.test(c.t)||lh===c.lv?lh:3;
      const head=lv>0;if(dc&&!head){t=dc+t;dc=''}const mergeNum=head&&c&&c.k==='h'&&NUM.test(c.t)&&prev&&prev.head;let np;
      if(!c)np=true;
      else if(mergeNum)np=false;
      else if(head||(prev&&prev.head))np=!(head&&prev&&prev.head&&!first&&prev.lv===lv&&Math.abs(l.h-prev.h)<prev.h*.1&&prev.y-l.y<prev.h*2);
      else if(first)np=/[.!?:”"…]$/.test(c.t);
      else np=(prev.y-l.y>prev.h*1.9)||(prev.xe<p.mx*.8&&/[.!?”"…]$/.test(c.t))||(l.x-p.ml>l.h*1.5&&/[.!?”"…]$/.test(c.t));
      if(np){flush();c={k:head?'h':'p',t:title||t,lv:head?lv:0}}
      else if(mergeNum){c.t+=' · '+(title||t);c.lv=Math.min(c.lv,lv);c.m=1}
      else if(c.t.endsWith('-')&&/^[a-zà-ú]/.test(t))c.t=c.t.slice(0,-1)+t;
      else c.t+=' '+t;
      prev={y:l.y,h:l.h,xe:l.xe,head,lv};first=false}
    for(const im of ims)put(im)}
  flush();return blocks}
