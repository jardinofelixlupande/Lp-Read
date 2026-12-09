/* DMRead – PDFs recebidos do Android ("Abrir com" e "Partilhar").
   O plugin nativo "Incoming" copia o ficheiro (também content://) para a cache; aqui é lido por convertFileSrc, sem Base64. */
const INC_MSG={invalid:'O ficheiro não é um PDF válido ou está corrompido.',too_large:'O documento é demasiado grande (máximo 300 MB).',
  no_permission:'Sem permissão para ler este ficheiro. Tente abri-lo a partir de outra aplicação ou importe-o no DMRead.',
  not_found:'O documento já não está disponível.',empty:'O ficheiro está vazio.',read_failed:'Não foi possível ler o ficheiro.'};
const incSeen=new Set();let incQueue=Promise.resolve();
async function handleIncoming(f){
  if(!f)return;if(f.error){toast(INC_MSG[f.error]||INC_MSG.read_failed,4500);return}
  if(!f.path||incSeen.has(f.path))return;incSeen.add(f.path);
  Busy.show('A receber o PDF…',cleanTitle(f.name||''));
  try{const r=await fetch(Capacitor.convertFileSrc('file://'+f.path));if(!r.ok)throw new Error('leitura');
    await intake(await r.arrayBuffer(),f.name||'documento.pdf',{ask:true})}
  catch(e){console.error(e);Busy.fail(INC_MSG.read_failed)}
  finally{try{await Incoming.discard({path:f.path})}catch(e){}}}
const onIncoming=f=>{incQueue=incQueue.then(()=>handleIncoming(f)).catch(()=>{})};   // um documento de cada vez
let Incoming=null;
if(isApp){try{Incoming=Capacitor.registerPlugin('Incoming');Incoming.addListener('fileReceived',onIncoming);
  Incoming.getPending().then(r=>(r.files||[]).forEach(onIncoming)).catch(()=>{})}catch(e){}}
