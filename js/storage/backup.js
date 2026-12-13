/* LPRead – Backup local (arquivo). A nuvem entra em js/cloud */
async function exportBackup(){const bs=await all();for(const b of bs)await ensureContent(b);
  const text=JSON.stringify({app:'LPRead',v:1,books:bs,settings:S,users:(await allUsers()).map(({sv,...u})=>u)}),name='lpread-backup-'+new Date().toISOString().slice(0,10)+'.json';
  if(isApp&&Incoming){const r=await Incoming.saveFile({name,text});toast('Guardado em '+(r.where||'Transferências')+': '+name,4500);return bs.length}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return bs.length}
/* Importa um backup LPRead ou DMRead (antigo). Não destrói nada: os dados do utilizador FUNDEM-SE com os do aparelho (o mais recente de cada trecho vence),
   os livros que já existem ficam como estão e as definições do backup passam a ser as mais recentes (e sincronizam-se). */
async function importBackup(file){const d=JSON.parse(await file.text());if(!['DMRead','LPRead'].includes(d.app)||!Array.isArray(d.books))throw Error('arquivo não é do LPRead');
  for(const u0 of d.users||[]){if(!u0||!u0.key)continue;const {sv,...u}=u0,l=await getUser(u.key);
    if(!l){await tx('u','readwrite',s=>s.put({...normUser(u),sv:0}));continue}
    const nl=normUser(l),m=mergeUser(nl,u);if(sameUser(nl,m))continue;
    await tx('u','readwrite',s=>s.put({...m,sv:l.sv||0,t:Math.max(m.t,(l.sv||0)+1,Date.now())}))}
  const have=new Set((await all()).map(b=>b.id));let n=have.size,ok=0,lim=0;
  for(const b of d.books){if(have.has(b.id))continue;if(S.max&&n>=S.max){lim++;continue}n++;
    const u=await getUser(userKey(b));if(u){b.fav=u.fav||[];b.marks=u.marks||[];b.pos=u.pos||0}   // trechos e posição já fundidos acima
    await putContent(b);await put(b);ok++}
  const s=d.settings||{};SYNC_KEYS.forEach(k=>{if(k!=='vocab'&&s[k]!==undefined)S[k]=s[k]});
  S.vocab=mergeVocab(S.vocab,s.vocab);(s.vocab||[]).forEach(v=>{if(S.vdel)delete S.vdel[v.w]});   // palavras do backup voltam a existir
  saveS();apply();renderLib();return ok+(lim?' (limite atingido)':'')}
