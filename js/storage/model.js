/* LPRead – Modelo de dados do utilizador. Funções PURAS (sem DOM nem IndexedDB): identificadores estáveis, trechos que
   atravessam vários blocos e fusão de registos vindos de aparelhos diferentes.
   Trecho:    {id,i,a,b,s,t,m?,n?, ei?,eb?, lost?}
              i,a = bloco e deslocamento do INÍCIO · b = fim no bloco inicial (formato antigo; num trecho que atravessa blocos é o fim do 1.º bloco)
              ei,eb = bloco e deslocamento do FIM (só existem se o trecho atravessa blocos) · s = texto, parágrafos separados por \n\n
              t = criado · m = última alteração (notas) · lost = só neste aparelho: o texto já não foi encontrado (não se sincroniza)
   Marcador:  {id,i,s,t,m?,lost?}   (itens sem id, de versões antigas, recebem um id derivado do texto e da data: igual em todos os aparelhos)
   Registo u: {key,hash,title,fav,marks,pos,ps,pt,n,t,del,sv?}
              pt = quando a posição mudou · del = {id:quando foi apagado} (lápides, para o apagar chegar aos outros aparelhos) · sv = só local: t já enviado */
const FSEP='\n\n';
const cyrb53=(s,seed=0)=>{let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(let i=0,c;i<s.length;i++){c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0)};
const hashStr=s=>cyrb53(String(s)).toString(36);
/* identificadores deterministas: o mesmo trecho/marcador tem o mesmo id em todos os aparelhos (também nos dados antigos, que não tinham id) */
const favId=f=>'f'+hashStr([f.i,f.a,f.b,f.ei,f.eb,f.s].join('|'));      // trechos NOVOS: o mesmo trecho no mesmo sítio = o mesmo id (gravado logo, não muda mais)
const legId=(p,x)=>p+hashStr((x.s||'')+'|'+(x.t||0));                       // dados ANTIGOS sem id: texto + data de criação (a posição pode mudar ao reabrir o livro)
/* ---- trechos que atravessam blocos ---- */
const favSpan=f=>f.ei!=null&&f.ei>f.i?f.ei:f.i;          // último bloco do trecho
const favMulti=f=>favSpan(f)>f.i;
/* parte do bloco i (de texto k.t) que o trecho cobre: [início,fim] ou null */
function favRange(f,i,t){if(f.lost||i<f.i||i>favSpan(f)||t==null)return null;
  if(!favMulti(f)){const a=f.a!=null?f.a:t.indexOf(f.s);return a<0?null:[a,f.a!=null?f.b:a+f.s.length]}
  const a=i===f.i?f.a:0,b=i===favSpan(f)?f.eb:t.length;return b>a?[a,b]:null}
/* texto de um trecho num conjunto de blocos (os blocos sem texto, como figuras, não contam) */
function spanText(blocks,i,a,ei,eb){const o=[];for(let j=i;j<=ei;j++){const x=blocks[j]&&blocks[j].t;if(x==null)continue;o.push(j===i?x.slice(a):j===ei?x.slice(0,eb):x)}return o.join(FSEP)}
/* a partir das partes de uma seleção contínua [{i,a,b,s}] (uma por bloco, por ordem) cria UM só trecho */
function favFromParts(parts,now){if(!parts||!parts.length)return null;const p=parts[0],q=parts[parts.length-1],f={i:p.i,a:p.a,b:p.b,s:parts.map(x=>x.s).join(FSEP),t:now||Date.now()};
  if(q.i>p.i){f.ei=q.i;f.eb=q.b}f.id=favId(f);return f}
const sameFav=(x,y)=>x.id&&y.id?x.id===y.id:x.i===y.i&&x.a===y.a&&x.b===y.b&&x.ei===y.ei&&x.eb===y.eb&&x.s===y.s;
/* volta a encontrar o trecho nos blocos atuais (a estrutura do livro pode ter mudado); se não o encontra, fica "lost" (só deixa de ser destacado) */
function relocate(blocks,f){const t=i=>blocks[i]&&blocks[i].t;
  if(favMulti(f)){
    if(f.a!=null&&spanText(blocks,f.i,f.a,f.ei,f.eb)===f.s&&t(f.i)!=null&&t(f.i).length===f.b)return {...f,lost:0};
    const parts=f.s.split(FSEP),n=parts.length,tail=parts[0];
    for(let d=0;d<=80;d++)for(const i of d?[f.i-d,f.i+d]:[f.i]){const x=t(i);if(x==null||!x.endsWith(tail))continue;
      let j=i,ok=true,k=1;for(;k<n&&ok;k++){do j++;while(j<blocks.length&&t(j)==null);const y=t(j);ok=y!=null&&(k<n-1?y===parts[k]:y.startsWith(parts[k]))}
      if(ok&&n>1)return {...f,i,a:x.length-tail.length,b:x.length,ei:j,eb:parts[n-1].length,lost:0}}
    return {...f,lost:1}}
  if(f.a!=null&&t(f.i)&&t(f.i).slice(f.a,f.b)===f.s)return {...f,lost:0};
  const key=f.s.slice(0,60);
  for(let d=0;d<=80;d++)for(const i of d?[f.i-d,f.i+d]:[f.i]){const x=t(i);if(x){const a=x.indexOf(key);if(a>=0&&x.slice(a,a+f.s.length)===f.s)return {...f,i,a,b:a+f.s.length,lost:0}}}
  return {...f,lost:1}}
/* ---- normalização e comparação ---- */
const itT=x=>(x&&(x.m||x.t))||0;
const byPos=(x,y)=>(x.i-y.i)||((x.a||0)-(y.a||0))||(itT(x)-itT(y))||(x.id<y.id?-1:1);
function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';return JSON.stringify(v===undefined?null:v)}
function ensureIds(u){const seen=new Set();
  ['fav','marks'].forEach(k=>{if(!Array.isArray(u[k]))u[k]=[];u[k]=u[k].filter(x=>{if(!x)return false;if(!x.id)x.id=legId(k==='fav'?'F':'M',x);if(seen.has(x.id))return false;seen.add(x.id);return true})});
  if(!u.del||typeof u.del!=='object')u.del={};return u}
/* cópia normalizada de um registo (nunca altera o original) */
const normUser=u=>ensureIds({...u,fav:(u.fav||[]).map(x=>({...x})),marks:(u.marks||[]).map(x=>({...x})),del:{...(u.del||{})}});
/* as posições (i,a,b,ei,eb) são só indicativas: o texto é a verdade e cada aparelho volta a localizá-lo ao abrir o livro; por isso não contam para a igualdade */
const POS=['i','a','b','ei','eb'],noPos=(x,drop)=>{const r={};for(const k in x)if(!drop.includes(k))r[k]=x[k];return r};
const cmpItem=x=>stable(noPos(x,['m','lost',...POS]));
/* o que conta para saber se dois registos são iguais (ignora 'lost', 'sv' e a ordem das chaves) */
const canonUser=u=>{u=ensureIds({...u,fav:(u.fav||[]).slice(),marks:(u.marks||[]).slice()});
  const c=x=>noPos(x,['lost',...POS]),ord=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  return stable([u.fav.map(c).sort(ord),u.marks.map(c).sort(ord),u.pos||0,u.pt||0,Object.keys(u.del).sort().map(k=>[k,u.del[k]])])};
const sameUser=(a,b)=>canonUser(a)===canonUser(b);
/* ---- fusão ---- */
const DEL_KEEP=120*864e5,DEL_MAX=400;
function mergeDel(a,b){const o={...(a||{})};for(const k in (b||{}))if((o[k]||0)<b[k])o[k]=b[k];return o}
function pruneDel(del,now){const k=Object.keys(del).filter(id=>now-del[id]<DEL_KEEP).sort((x,y)=>del[y]-del[x]).slice(0,DEL_MAX),o={};k.forEach(id=>o[id]=del[id]);return o}
function mergeItems(a,b,del){const m=new Map();for(const x of [...(a||[]),...(b||[])]){const o=m.get(x.id);if(!o||itT(x)>itT(o))m.set(x.id,x)}
  return [...m.values()].filter(x=>!((del[x.id]||0)>=itT(x))).sort(byPos)}
/* junta o registo local com o remoto: união de trechos/marcadores por id (o mais recente de cada um vence), apagados propagam-se por lápide,
   a posição de leitura mais recente vence. Resultado igual em qualquer ordem (convergente) e idempotente. */
function mergeUser(l,r,now){l=normUser(l);r=normUser(r);now=now||Date.now();
  const del=mergeDel(l.del,r.del),fav=mergeItems(l.fav,r.fav,del),marks=mergeItems(l.marks,r.marks,del),
    lp=l.pt||l.t||0,rp=r.pt||r.t||0,P=rp>lp?r:l;
  return {key:l.key||r.key,hash:l.hash||r.hash||'',title:l.title||r.title||'',fav,marks,pos:P.pos||0,ps:P.ps||'',pt:Math.max(lp,rp),n:l.n||r.n||0,del:pruneDel(del,now),t:Math.max(l.t||0,r.t||0)}}
/* a alteração local de um registo: marca 'm' nos itens novos/alterados e lápides nos que desapareceram (prev = registo antes, next = depois) */
function trackChanges(prev,next,now){now=now||Date.now();next.del={...((prev&&prev.del)||{}),...(next.del||{})};
  [['fav'],['marks']].forEach(([k])=>{const p=new Map(((prev&&prev[k])||[]).map(x=>[x.id,x])),ids=new Set();
    (next[k]||[]).forEach(x=>{ids.add(x.id);const o=p.get(x.id);if(!o){if(!x.m)x.m=x.t||now}else if(cmpItem(o)!==cmpItem(x))x.m=now});
    p.forEach((x,id)=>{if(!ids.has(id))next.del[id]=now})});
  return next}
/* o que vai para a nuvem: sem 'lost' nem 'sv' (são só deste aparelho) */
function cloudUser(u){u=ensureIds({...u});const c=x=>{const {lost,...r}=x;return r};
  return JSON.parse(JSON.stringify({v:2,key:u.key,hash:u.hash||'',title:String(u.title||'').slice(0,300),fav:u.fav.map(c),marks:u.marks.map(c),pos:u.pos||0,ps:u.ps||'',pt:u.pt||0,n:u.n||0,t:u.t||0,del:pruneDel(u.del,Date.now())}))}   // sem 'undefined' (o Firestore rejeita-o)
/* ---- configurações: cada chave tem a sua data (a última alteração vence chave a chave); o vocabulário junta-se por palavra com lápides ---- */
function mergeSettings(L,R){const out={},stm={};let toLocal=false,toRemote=false;
  const lt=k=>(L.stm&&L.stm[k])||L.st||0,rt=k=>(R.stm&&R.stm[k])||R.st||0;
  for(const k of SYNC_KEYS){if(k==='vocab')continue;const lv=L[k],rv=R[k],a=lt(k),b=rt(k);
    if(rv!==undefined&&(lv===undefined||b>a)){out[k]=rv;stm[k]=b;if(stable(lv)!==stable(rv))toLocal=true}
    else{if(lv===undefined)continue;out[k]=lv;stm[k]=a;if(rv===undefined||stable(lv)!==stable(rv))toRemote=true}}
  const vdel=mergeDel(L.vdel,R.vdel),m=new Map();for(const v of [...(L.vocab||[]),...(R.vocab||[])]){if(!v||!v.w)continue;const o=m.get(v.w);if(!o||(v.t||0)>(o.t||0))m.set(v.w,v)}
  const vocab=[...m.values()].filter(v=>!((vdel[v.w]||0)>=(v.t||0))).sort((x,y)=>(x.t||0)-(y.t||0)||(x.w<y.w?-1:1));
  const vs=a=>stable((a||[]).map(v=>[v.w,v.c,v.d,v.t]).sort());if(vs(vocab)!==vs(L.vocab))toLocal=true;if(vs(vocab)!==vs(R.vocab))toRemote=true;
  return {vals:out,stm,vocab,vdel:pruneDel(vdel,Date.now()),st:Math.max(L.st||0,R.st||0),toLocal,toRemote}}
/* compatibilidade com o nome antigo */
const mergeDir=(l,r)=>!l?'pull':!r?'push':(r.t||0)>(l.t||0)?'pull':(r.t||0)<(l.t||0)?'push':'same';
const mergeVocab=(a,b)=>{const m=new Map((a||[]).map(v=>[v.w,v]));(b||[]).forEach(v=>{if(!m.has(v.w))m.set(v.w,v)});return [...m.values()]};
