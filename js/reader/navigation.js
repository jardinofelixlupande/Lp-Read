/* DMRead – Voltar, navegar na busca, alinhamento */
/* v3: seleção por trechos, voltar, navegar na busca, zoom, alinhamento */
let sres=[],sq='',sk=0,back=null;
function selParts(s){if(!s.rangeCount)return[];const r=s.getRangeAt(0),ch=$('#txt').children,out=[];
  const blk=n=>{n=n.nodeType===1?n:n.parentElement;const b=n&&n.closest('[data-i]');return b&&$('#txt').contains(b)?+b.dataset.i:-1};
  let i0=blk(r.startContainer),i1=blk(r.endContainer);if(i0<0&&i1<0)return[];if(i0<0)i0=i1;if(i1<0)i1=i0;i1=Math.min(i1,i0+15);
  const off=(el,node,o)=>{const q=document.createRange();q.selectNodeContents(el);q.setEnd(node,o);return q.toString().length};
  for(let i=i0;i<=i1;i++){const k=cur.blocks[i],el=blockEl(i);if(!k||k.k==='f'||!el)continue;
    const a=i===blk(r.startContainer)?off(el,r.startContainer,r.startOffset):0,
      b=i===blk(r.endContainer)?off(el,r.endContainer,r.endOffset):k.t.length;
    if(b>a)out.push({i,a,b,s:k.t.slice(a,b)})}
  return out}
const setHq=h=>{const o=hq;hq=h;[...(o?o.s:[]),...(h?h.s:[])].forEach(i=>repaint(i))};
let jumpAt=0,bt;
function clearBack(){back=null;$('#jb').hidden=true;clearTimeout(bt)}
function jump(i){if(back==null)back=topIdx();$('#jb').hidden=false;jumpAt=Date.now();clearTimeout(bt);bt=setTimeout(clearBack,10000);goTo(i)}
$('#jb').onclick=()=>{goTo(back);clearBack()};
$('#sc').addEventListener('scroll',()=>{if(back!=null&&Date.now()-jumpAt>900)clearBack()},{passive:true});
function showRes(k){sk=k;setHq({q:sq,s:new Set(sres)});jump(sres[k]);$('#sn').hidden=false;$('#sc2').textContent=(k+1)+'/'+sres.length}
$('#snx').onclick=()=>showRes((sk+1)%sres.length);$('#sp').onclick=()=>showRes((sk-1+sres.length)%sres.length);
$('#sx').onclick=()=>{$('#sn').hidden=true;setHq(null)};
document.querySelectorAll('#al button').forEach(b=>b.onclick=()=>{S.al=b.dataset.a;saveS();apply()});
