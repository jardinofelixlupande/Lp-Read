/* DMRead – Dados do utilizador por documento (chave = SHA-256 do PDF).
   Ao reimportar o mesmo PDF recuperam-se trechos, notas, marcadores e a posição de leitura. */
const snipPos=(blocks,from,q,range)=>{for(let d=0;d<=range;d++)for(const i of d?[from-d,from+d]:[from]){const t=blocks[i]&&blocks[i].t;if(t&&t.startsWith(q))return i}return -1};
/* confirma onde o trecho está agora (a estrutura do livro pode ter mudado); se não o encontra, mantém-no como "lost" (só deixa de ser destacado) */
function relocate(blocks,f){const t=i=>blocks[i]&&blocks[i].t;
  if(f.a!=null&&t(f.i)&&t(f.i).slice(f.a,f.b)===f.s)return {...f,lost:0};
  const key=f.s.slice(0,60);
  for(let d=0;d<=80;d++)for(const i of d?[f.i-d,f.i+d]:[f.i]){const x=t(i);if(x){const a=x.indexOf(key);if(a>=0&&x.slice(a,a+f.s.length)===f.s)return {...f,i,a,b:a+f.s.length,lost:0}}}
  return {...f,lost:1}}
async function restoreUser(b){const u=await getUser(userKey(b));if(!u)return false;const n=b.blocks.length;
  b.fav=(u.fav||[]).map(f=>relocate(b.blocks,f));
  b.marks=(u.marks||[]).map(m=>{const r=relocate(b.blocks,{i:m.i,a:0,b:(m.s||'').length,s:m.s||''});return {...m,i:r.i,lost:r.lost}});
  let p=Math.max(0,Math.min(u.pos||0,n-1));const q=(u.ps||'').slice(0,50);
  if(q&&!(b.blocks[p]&&b.blocks[p].t&&b.blocks[p].t.startsWith(q))){const f=snipPos(b.blocks,p,q,400);if(f>=0)p=f}
  b.pos=p;return b.fav.length>0||b.marks.length>0||p>0}
async function migrateUserKey(from,to){if(from===to)return;const u=await getUser(from);if(!u)return;u.key=to;u.hash=to;
  await tx('u','readwrite',s=>s.put(u));await tx('u','readwrite',s=>s.delete(from))}
/* altera um registo de utilizador e espelha a alteração no livro (se existir na biblioteca ou estiver aberto) */
async function editUser(key,fn){const u=await getUser(key);if(!u)return;fn(u);u.t=Date.now();await tx('u','readwrite',s=>s.put(u));
  const bs=await all(),b=bs.find(x=>userKey(x)===key);
  if(b){b.fav=u.fav;b.marks=u.marks;await tx('b','readwrite',s=>s.put(strip(b)))}
  if(cur&&userKey(cur)===key){cur.fav=u.fav;cur.marks=u.marks;renderFav();repaintAll()}}
async function savedPassages(){const us=await allUsers(),have=new Set((await all()).map(userKey));
  return us.map(u=>({u,have:have.has(u.key),items:(u.fav||[]).filter(f=>f.s)})).filter(x=>x.items.length).sort((a,b)=>(b.u.t||0)-(a.u.t||0))}
