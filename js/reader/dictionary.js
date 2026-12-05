/* LPRead – Palavras difíceis: sublinhado pontilhado, significado, "já conheço" e vocabulário */
const dn=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const DIDX=new Map(),DENT=new Map();
(function(){const V=w=>{const v=[w,w+'s',w+'es'];
  if(w.endsWith('o'))v.push(w.slice(0,-1)+'a',w.slice(0,-1)+'os',w.slice(0,-1)+'as');
  if(w.endsWith('ao'))v.push(w.slice(0,-2)+'oes',w.slice(0,-2)+'aes');
  if(w.endsWith('l'))v.push(w.slice(0,-1)+'is');
  if(w.endsWith('m'))v.push(w.slice(0,-1)+'ns');
  if(w.endsWith('or'))v.push(w+'a',w+'as');return v};
  for(const k in DICT_PT){const first=k.split('/')[0];DENT.set(first,DICT_PT[k]);
    k.split('/').forEach(a=>V(dn(a)).forEach(f=>{if(!DIDX.has(f))DIDX.set(f,first)}))}})();
const skipW=w=>S.known.includes(w)||S.vocab.some(v=>v.w===w);
function dictRanges(t,R){if(!S.dw)return[];const out=[],re=/\p{L}+/gu;let m;
  while((m=re.exec(t))){const key=DIDX.get(dn(m[0]));if(!key||skipW(key))continue;
    const a=m.index,b=a+m[0].length;if(R.some(r=>a<r[1]&&b>r[0]))continue;out.push([a,b,'d',key])}
  return out}
const repaintAll=()=>{if(cur)cur.blocks.forEach((k,i)=>repaint(i))};
let wcur=null;
function openWord(el){const key=el.dataset.w,[d,s]=DENT.get(key).split(' | '),b=el.closest('[data-i]'),i=+b.dataset.i,t=cur.blocks[i].t,
    a=Math.max(0,t.indexOf(el.textContent)),ctx=(a>60?'…':'')+t.slice(Math.max(0,a-60),a+el.textContent.length+60)+'…';
  wcur={key,ctx};$('#wt').textContent=key;$('#wdf').textContent=d;$('#wsy').textContent=s?'Sinónimo: '+s:'';$('#wcx').textContent=ctx;openSheet('#wd')}
const afterWord=()=>{closeSheets();repaintAll()};
$('#wk').onclick=()=>{S.known.push(wcur.key);saveS();afterWord()};
$('#ws').onclick=()=>{if(!S.vocab.some(v=>v.w===wcur.key))S.vocab.push({w:wcur.key,c:wcur.ctx,t:Date.now()});saveS();afterWord()};
function openVocab(){const l=$('#vl');l.innerHTML=S.vocab.length?'':'<p style="opacity:.7">Ainda não guardou nenhuma palavra. Toque numa palavra sublinhada e escolha Guardar.</p>';
  S.vocab.slice().reverse().forEach(v=>{const d=document.createElement('div'),[df,sy]=(DENT.get(v.w)||'').split(' | ');d.className='fv';d.style.flexDirection='column';d.style.alignItems='stretch';
    const h=document.createElement('b'),p=document.createElement('span'),c=document.createElement('i'),r=document.createElement('button');
    h.textContent=v.w;p.textContent=df+(sy?' ('+sy+')':'');c.textContent=v.c||'';c.style.opacity='.65';c.style.fontSize='.85em';r.textContent='Remover';
    r.onclick=()=>{S.vocab=S.vocab.filter(x=>x!==v);saveS();repaintAll();openVocab()};d.append(h,p,c,r);l.append(d)});
  openSheet('#vc')}
$('#mi-voc').onclick=openVocab;
$('#dwt').onchange=()=>{S.dw=+$('#dwt').value;saveS();repaintAll()};
$('#mi-rep').onclick=()=>{S.known=[];saveS();repaintAll();$('#mst').textContent='Palavras “já conheço” repostas.'};
