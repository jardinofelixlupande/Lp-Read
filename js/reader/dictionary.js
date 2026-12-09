/* DMRead – Palavras difíceis: dicionário embutido (data/dict-pt.txt), sublinhado pontilhado, significado, "já conheço" e vocabulário */
const dn=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const DIDX=new Map(),DENT=new Map(),DINFO={n:0,bad:0};let DREADY=false;
const variants=w=>{const v=[w,w+'s',w+'es'];
  if(w.endsWith('o'))v.push(w.slice(0,-1)+'a',w.slice(0,-1)+'os',w.slice(0,-1)+'as');
  if(w.endsWith('ao'))v.push(w.slice(0,-2)+'oes',w.slice(0,-2)+'aes');
  if(w.endsWith('l'))v.push(w.slice(0,-1)+'is');
  if(w.endsWith('m'))v.push(w.slice(0,-1)+'ns');
  if(w.endsWith('or'))v.push(w+'a',w+'as');return v};
/* uma linha por palavra: uma linha com erro é ignorada e não estraga as outras */
function parseDict(txt){txt.split(/\r?\n/).forEach(line=>{line=line.trim();if(!line||line[0]==='#')return;
  const [k,d,s]=line.split('|').map(x=>x.trim());if(!k||!d){DINFO.bad++;return}
  if(/^palavra(\/variante)?$/i.test(k)&&/^defini/i.test(d))return;   // linha-modelo, não é uma entrada
  const first=k.split('/')[0].trim();if(DENT.has(first))return;DENT.set(first,d+(s?' | '+s:''));DINFO.n++;
  k.split('/').forEach(a=>{a=dn(a.trim()).replace(/\s+/g,' ');(a.includes(' ')?[a]:variants(a)).forEach(f=>{if(!DIDX.has(f))DIDX.set(f,first)})})});DREADY=true}
async function loadDict(){try{const r=await fetch('data/dict-pt.txt');if(!r.ok)throw 0;parseDict(await r.text());repaintAll()}catch(e){}}
const skipW=w=>S.vocab.some(v=>v.w===w);
/* percorre as palavras do parágrafo; tenta primeiro expressões de até 4 palavras */
function dictRanges(t,R){if(!S.dw||!DREADY)return[];const tk=[],re=/\p{L}+/gu,out=[];let m;
  while((m=re.exec(t)))tk.push([m.index,m.index+m[0].length,dn(m[0])]);
  for(let i=0;i<tk.length;i++){let hit=null;
    for(let n=Math.min(4,tk.length-i);n>=1&&!hit;n--){
      if(n>1&&!tk.slice(i+1,i+n).every((x,j)=>/^\s+$/.test(t.slice(tk[i+j][1],x[0]))))continue;
      const key=DIDX.get(tk.slice(i,i+n).map(x=>x[2]).join(' '));if(key)hit=[n,key]}
    if(!hit)continue;const a=tk[i][0],b=tk[i+hit[0]-1][1];i+=hit[0]-1;
    if(skipW(hit[1])||R.some(r=>a<r[1]&&b>r[0]))continue;out.push([a,b,'d',hit[1]])}
  return out}
const repaintAll=()=>{if(cur)for(let i=WIN.a;i<WIN.b;i++)repaint(i)};
let wcur=null;
function openWord(el){const key=el.dataset.w,[d,s]=DENT.get(key).split(' | '),b=el.closest('[data-i]'),i=+b.dataset.i,t=cur.blocks[i].t,
    a=Math.max(0,t.indexOf(el.textContent)),ctx=(a>60?'…':'')+t.slice(Math.max(0,a-60),a+el.textContent.length+60)+'…';
  wcur={key,ctx,d:''};$('#ws').disabled=false;$('#wr').hidden=true;$('#wt').textContent=key;$('#wdf').textContent=d;$('#wsy').textContent=s?'Sinónimo: '+s:'';$('#wcx').textContent=ctx;openSheet('#wd')}
const afterWord=()=>{closeSheets();repaintAll()};
$('#ws').onclick=()=>{if(!S.vocab.some(v=>v.w===wcur.key))S.vocab.push({w:wcur.key,c:wcur.ctx,d:wcur.d||'',t:Date.now()});saveS();afterWord()};
function openVocab(){const l=$('#vl');l.innerHTML=S.vocab.length?'':'<p style="opacity:.7">Ainda não guardou nenhuma palavra. Toque numa palavra sublinhada e escolha Guardar.</p>';
  S.vocab.slice().reverse().forEach(v=>{const d=document.createElement('div'),[df,sy]=(DENT.get(v.w)||v.d||'').split(' | ');d.className='fv';d.style.flexDirection='column';d.style.alignItems='stretch';
    const h=document.createElement('b'),p=document.createElement('span'),c=document.createElement('i'),r=document.createElement('button');
    h.textContent=v.w;p.textContent=df+(sy?' ('+sy+')':'');c.textContent=v.c||'';c.style.opacity='.65';c.style.fontSize='.85em';r.textContent='Remover';
    r.onclick=()=>{S.vocab=S.vocab.filter(x=>x!==v);saveS();repaintAll();openVocab()};d.append(h,p,c,r);l.append(d)});
  openSheet('#vc')}
$('#mi-voc').onclick=openVocab;
$('#dwt').onchange=()=>{S.dw=+$('#dwt').value;saveS();repaintAll()};

/* Significado de qualquer palavra: Dicionário Aberto (online, domínio público), com cache no aparelho */
/* Significado de qualquer palavra: Dicionário Aberto (online, domínio público), com cache no aparelho */
async function lookup(w){const k='dc_'+dn(w);try{const c=JSON.parse(localStorage.getItem(k)||'null');if(c)return c}catch(e){}
  if(!navigator.onLine)throw Object.assign(new Error('offline'),{code:'offline'});
  const r=await fetchT('https://api.dicionario-aberto.net/word/'+encodeURIComponent(w.toLowerCase()),{},9000);
  if(!r.ok)throw Object.assign(new Error('http '+r.status),{code:'http'});
  const j=await r.json(),defs=[];(Array.isArray(j)?j:[]).forEach(e=>((e.xml||'').match(/<def>[\s\S]*?<\/def>/g)||[]).forEach(x=>defs.push(x.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim())));
  const c=defs.filter(Boolean).slice(0,3);if(c.length)try{localStorage.setItem(k,JSON.stringify(c))}catch(e){}return c}
function showLookup(w){$('#wdf').style.whiteSpace='pre-line';$('#wdf').textContent='A procurar…';$('#wr').hidden=true;$('#ws').disabled=true;
  lookup(w).then(d=>{wcur.d=d.join(' ');
    if(d.length){$('#wdf').textContent=d.map((x,n)=>(d.length>1?(n+1)+'. ':'')+x).join('\n');$('#ws').disabled=false}
    else $('#wdf').textContent='Este dicionário não tem a palavra «'+w+'». Não é possível guardá-la sem definição.'})
  .catch(e=>{$('#wdf').textContent=netErr(e)+' Verifique a ligação e toque em «Tentar novamente». Só é possível guardar a palavra depois de obter a definição.';$('#wr').hidden=false})}
$('#wr').onclick=()=>showLookup(wcur.word);
$('#sf2').onclick=()=>{const w=lastSel&&lastSel[0]&&lastSel[0].s;if(!w)return;const bt=cur.blocks[lastSel[0].i].t,a=Math.max(0,bt.indexOf(w));
  getSelection().removeAllRanges();$('#sf').hidden=true;
  wcur={key:w.toLowerCase(),word:w,ctx:(a>60?'…':'')+bt.slice(Math.max(0,a-60),a+w.length+60)+'…',d:''};
  $('#wt').textContent=w;$('#wsy').textContent='';$('#wcx').textContent=wcur.ctx;openSheet('#wd');showLookup(w)};
