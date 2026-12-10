/* DMRead – PDFs recebidos do Android ("Abrir com" e "Partilhar") e gravação de ficheiros (backup).
   O plugin nativo copia o ficheiro (também content://) para a cache; aqui é lido sem Base64 e importado logo, com progresso. */
const INC_MSG={invalid:'O ficheiro não é um PDF válido ou está corrompido.',too_large:'O documento é demasiado grande (máximo 300 MB).',
  no_permission:'Sem permissão para ler este ficheiro. Tenta importá-lo dentro do DMRead.',not_found:'O documento já não está disponível.',empty:'O ficheiro está vazio.',read_failed:'Não foi possível ler o ficheiro.'};
const incSeen=new Set();let incQueue=Promise.resolve(),Incoming=null;
/* 1) servidor local do Capacitor (sem Base64); 2) se falhar, em blocos pelo plugin */
async function readIncoming(f){
  try{const r=await fetch(Capacitor.convertFileSrc('file://'+f.path));if(!r.ok)throw new Error('http');return await r.arrayBuffer()}
  catch(e){const out=new Uint8Array(f.size),N=1<<20;let off=0;
    while(off<f.size){const c=await Incoming.readChunk({path:f.path,offset:off,length:Math.min(N,f.size-off)}),bin=atob(c.data);
      for(let i=0;i<bin.length;i++)out[off+i]=bin.charCodeAt(i);off+=bin.length;if(!bin.length)break;Busy.progress(off/f.size,'A ler o PDF…')}
    return out.buffer}}
async function handleIncoming(f){
  if(!f)return;if(f.error){Busy.fail(INC_MSG[f.error]||INC_MSG.read_failed);return}
  if(!f.path||incSeen.has(f.path))return;incSeen.add(f.path);
  Busy.show('A abrir o PDF…',cleanTitle(f.name||''));
  try{await intake(await readIncoming(f),f.name||'documento.pdf')}
  catch(e){console.error(e);Busy.fail(INC_MSG.read_failed)}
  finally{try{await Incoming.discard({path:f.path})}catch(e){}}}
const onIncoming=f=>{incQueue=incQueue.then(()=>handleIncoming(f)).catch(()=>{})};   // um documento de cada vez
async function pollIncoming(){if(!Incoming)return;try{((await Incoming.getPending()).files||[]).forEach(onIncoming)}catch(e){}}
async function incPing(){if(!Incoming)return 'PDF externo: indisponível';try{const r=await Incoming.ping();return 'PDF externo: ativo'+(r.sig?' · assinatura '+r.sig:'')}catch(e){return 'PDF externo: indisponível'}}
if(isApp){try{Incoming=Capacitor.registerPlugin('Incoming');
  try{Promise.resolve(Incoming.addListener('fileReceived',onIncoming)).catch(()=>{})}catch(e){}
  pollIncoming();[600,1800,4000].forEach(t=>setTimeout(pollIncoming,t));   // além do evento, verifica a fila do plugin
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(pollIncoming,300)});
  try{Promise.resolve(Capacitor.Plugins.App.addListener('appStateChange',s=>{if(s.isActive)setTimeout(pollIncoming,300)})).catch(()=>{})}catch(e){}}catch(e){}}
