/* LPRead – Dados do utilizador por documento (chave = SHA-256 do PDF).
   Ao reimportar o mesmo PDF recuperam-se trechos, notas, marcadores e a posição de leitura. */
const snipPos=(blocks,from,q,range)=>{for(let d=0;d<=range;d++)for(const i of d?[from-d,from+d]:[from]){const t=blocks[i]&&blocks[i].t;if(t&&t.startsWith(q))return i}return -1};
/* relocate() (confirma onde o trecho está agora, também se atravessa blocos) está em model.js */
async function restoreUser(b){const u0=await getUser(userKey(b));if(!u0)return false;const u=normUser(u0),n=b.blocks.length;
  b.fav=(u.fav||[]).map(f=>relocate(b.blocks,f));
  b.marks=(u.marks||[]).map(m=>{const r=relocate(b.blocks,{i:m.i,a:0,b:(m.s||'').length,s:m.s||''});return {...m,i:r.i,lost:r.lost}});
  let p=Math.max(0,Math.min(u.pos||0,n-1));const q=(u.ps||'').slice(0,50);
  if(q&&!(b.blocks[p]&&b.blocks[p].t&&b.blocks[p].t.startsWith(q))){const f=snipPos(b.blocks,p,q,400);if(f>=0)p=f}
  b.pos=p;return b.fav.length>0||b.marks.length>0||p>0}
async function migrateUserKey(from,to){if(from===to)return;const u=await getUser(from);if(!u)return;u.key=to;u.hash=to;u.sv=0;   // chave nova: ainda não existe na nuvem
  await tx('u','readwrite',s=>s.put(u));await tx('u','readwrite',s=>s.delete(from))}
/* altera um registo de utilizador e espelha a alteração no livro (se existir na biblioteca ou estiver aberto) */
async function editUser(key,fn){const u0=await getUser(key);if(!u0)return;const prev=normUser(u0),u=normUser(u0);u.sv=u0.sv||0;fn(u);const now=Date.now();trackChanges(prev,u,now);if(!sameUser(prev,u))u.t=now;
  await tx('u','readwrite',s=>s.put(u));if(!sameUser(prev,u)){try{Cloud.queueState(key,'s')}catch(e){}}
  const bs=await all(),b=bs.find(x=>userKey(x)===key);
  if(b){b.fav=u.fav;b.marks=u.marks;await tx('b','readwrite',s=>s.put(strip(b)))}
  if(cur&&userKey(cur)===key){cur.fav=u.fav;cur.marks=u.marks;renderFav();repaintAll()}}
async function savedPassages(){const us=await allUsers(),have=new Set((await all()).map(userKey));
  return us.map(u=>({u,have:have.has(u.key),items:(u.fav||[]).filter(f=>f.s)})).filter(x=>x.items.length).sort((a,b)=>(b.u.t||0)-(a.u.t||0))}
