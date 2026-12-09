/* DMRead – Entrada de PDFs. Todos os caminhos (importar na app, "Abrir com", "Partilhar") passam aqui:
   o conteúdo é identificado por SHA-256; se o livro já existe abre-se o existente (progresso, favoritos e vocabulário ficam intactos). */
async function hashBuf(buf){
  try{const d=await crypto.subtle.digest('SHA-256',buf);return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}
  catch(e){/* sem crypto.subtle: amostragem FNV-1a, junto com o tamanho */
    const u=new Uint8Array(buf);let h=2166136261;const st=Math.max(1,Math.floor(u.length/200000));for(let i=0;i<u.length;i+=st){h^=u[i];h=Math.imul(h,16777619)}
    return 'f'+u.length+'-'+(h>>>0).toString(16)}}
async function findDup(hash,name){const bs=await all();let b=bs.find(x=>x.hash===hash);if(b)return b;
  /* livros importados antes da versão 1.1 não têm hash: compara o nome e pede confirmação */
  const nm=cleanTitle(name).toLowerCase();b=bs.find(x=>!x.hash&&cleanTitle(x.title).toLowerCase()===nm);
  if(b&&confirm('Já existe «'+cleanTitle(b.title)+'» na biblioteca (importado antes da versão 1.1). Abrir esse livro e manter o progresso?')){await migrateUserKey(userKey(b),hash);b.hash=hash;await put(b);return b}
  return null}
async function leaveReader(){hideSheets();$('#iv').hidden=true;Nav.st.length=0;if(cur)await closeBook()}
async function reopen(meta){await leaveReader();openBook(meta)}
let exPend=null;
function askImport(buf,name,hash,size){exPend={buf,name,hash,size};$('#exn').textContent=cleanTitle(name);
  $('#exs').textContent=(size/1048576).toFixed(1)+' MB · Este PDF ainda não está na sua biblioteca.';openSheet('#ex')}
$('#exi').onclick=async()=>{const p=exPend;exPend=null;closeSheets();if(!p)return;await leaveReader();importPdf(p.buf,p.name,{hash:p.hash,size:p.size})};
/* ask=true: documento vindo de fora (Android) – pergunta antes de importar um livro novo */
async function intake(buf,name,{ask=false}={}){const hash=await hashBuf(buf),size=buf.byteLength,dup=await findDup(hash,name);Busy.hide();
  if(dup){toast('Este livro já está na biblioteca');return reopen(dup)}
  if(ask)return askImport(buf,name,hash,size);
  return importPdf(buf,name,{hash,size})}
$('#f').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;Busy.show('A ler o ficheiro…',cleanTitle(f.name));
  try{await intake(await f.arrayBuffer(),f.name)}catch(err){console.error(err);Busy.fail('Não foi possível ler o ficheiro. Se for muito grande, feche outras aplicações e tente de novo.')}};
