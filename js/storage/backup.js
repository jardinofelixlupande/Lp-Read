/* DMRead – Backup local (arquivo). A nuvem entra em js/cloud */
async function exportBackup(){const bs=await all();for(const b of bs)await ensureContent(b);
  const text=JSON.stringify({app:'DMRead',v:1,books:bs,settings:S,users:await allUsers()}),name='dmread-backup-'+new Date().toISOString().slice(0,10)+'.json';
  if(isApp&&Incoming){const r=await Incoming.saveFile({name,text});toast('Guardado em '+(r.where||'Transferências')+': '+name,4500);return bs.length}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return bs.length}
async function importBackup(file){const d=JSON.parse(await file.text());if(!['DMRead','LPRead'].includes(d.app)||!Array.isArray(d.books))throw Error('arquivo não é do DMRead');
  for(const u of d.users||[])await tx('u','readwrite',s=>s.put(u));
  const have=new Set((await all()).map(b=>b.id));let n=have.size,ok=0;
  for(const b of d.books){if(!have.has(b.id)){if(S.max&&n>=S.max)continue;n++}await putContent(b);await put(b);ok++}
  const s=Object.assign({},d.settings||{});delete s.max;Object.assign(S,s);saveS();apply();renderLib();return ok+(ok<d.books.length?' (limite atingido)':'')}
