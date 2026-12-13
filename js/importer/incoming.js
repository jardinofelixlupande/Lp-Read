/* LPRead – PDFs recebidos do Android ("Abrir com" e "Partilhar") e gravação de ficheiros (backup).
   O plugin nativo copia o ficheiro (também content://) para a cache; aqui é lido sem Base64 e importado logo, com progresso.
   O plugin é obtido por nativePlugin() (js/core/native.js): não depende de Capacitor.registerPlugin, que não existe sem bundler. */
const INC_MSG={invalid:'O ficheiro não é um PDF válido ou está corrompido.',too_large:'O documento é demasiado grande (máximo 300 MB).',
  no_permission:'Sem permissão para ler este ficheiro. Tenta importá-lo dentro do LPRead.',not_found:'O documento já não está disponível.',empty:'O ficheiro está vazio.',
  read_failed:'Não foi possível ler o ficheiro.',no_space:'Sem espaço livre no aparelho para abrir este PDF.',
  timeout:'O ficheiro demorou demasiado a ser lido. Tenta de novo.',mem:'Sem memória para abrir este PDF. Fecha outras aplicações e tenta de novo.'};
const incSeen=new Set();let incQueue=Promise.resolve(),Incoming=null;
const incKey=f=>f.id||f.path||'';
/* 1) servidor local do Capacitor (sem Base64), confirmando o tamanho; 2) se falhar, em blocos pelo plugin */
async function readIncoming(f){
  try{const r=await tmo(fetch(Capacitor.convertFileSrc('file://'+f.path)),15000,'timeout');if(!r.ok)throw new Error('http');
    const b=await r.arrayBuffer();if(f.size&&b.byteLength!==f.size)throw new Error('tamanho');return b}
  catch(e){const size=f.size||0,out=new Uint8Array(size),N=1<<20;let off=0;
    while(off<size){const c=await nativeCall(Incoming,'readChunk',{path:f.path,offset:off,length:Math.min(N,size-off)},20000),bin=atob(c.data);
      for(let i=0;i<bin.length;i++)out[off+i]=bin.charCodeAt(i);off+=bin.length;if(!bin.length)break;Busy.progress(off/size,'A ler o PDF…')}
    if(off!==size)throw Object.assign(new Error('leitura incompleta'),{code:'read_failed'});
    return out.buffer}}
const discardIncoming=f=>Incoming?nativeCall(Incoming,'discard',{id:f.id||'',path:f.path||''},5000).catch(()=>{}):Promise.resolve();
async function handleIncoming(f){
  if(!f)return;const k=incKey(f);if(!k||incSeen.has(k))return;incSeen.add(k);
  if(f.error){Busy.fail(INC_MSG[f.error]||INC_MSG.read_failed);await discardIncoming(f);return}   // erro: mostra uma só vez e retira da fila nativa
  if(!f.path)return;
  Busy.show('A abrir o PDF…',cleanTitle(f.name||''));
  try{await intake(await readIncoming(f),f.name||'documento.pdf')}
  catch(e){console.error(e);Busy.fail(e&&e.name==='TimeoutError'?INC_MSG.timeout:e&&e.name==='RangeError'?INC_MSG.mem:INC_MSG[e&&e.code]||INC_MSG.read_failed)}
  finally{await discardIncoming(f)}}   // o ficheiro temporário é sempre apagado (sucesso, erro ou cancelamento)
const onIncoming=f=>{incQueue=incQueue.then(()=>handleIncoming(f)).catch(()=>{})};   // um documento de cada vez
async function pollIncoming(){if(!Incoming)return;try{((await nativeCall(Incoming,'getPending',{},6000)).files||[]).forEach(onIncoming)}catch(e){}}
/* estado real do plugin: faz uma chamada ao código nativo (ping) em vez de supor */
async function incPing(){
  if(!isApp)return 'PDF externo: só no APK';
  if(!Incoming)return 'PDF externo: indisponível (ponte nativa ausente)';
  try{const r=await nativeCall(Incoming,'ping',{},4000);return 'PDF externo: ativo'+(r.sig?' · assinatura '+r.sig:'')+(r.pending?' · '+r.pending+' na fila':'')}
  catch(e){const m=String((e&&(e.code||e.message))||e);
    return 'PDF externo: indisponível ('+(/UNIMPLEMENTED|not implemented/i.test(m)?'plugin nativo não registado':/timeout/i.test(m)?'sem resposta do plugin':m.slice(0,40))+')'}}
if(isApp){Incoming=nativePlugin('Incoming');
  if(Incoming){
    try{Promise.resolve(Incoming.addListener('fileReceived',onIncoming)).catch(()=>{})}catch(e){}
    pollIncoming();[600,1800,4000,9000].forEach(t=>setTimeout(pollIncoming,t));   // além do evento, verifica a fila do plugin
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(pollIncoming,300)});
    try{const A=nativePlugin('App');if(A)Promise.resolve(A.addListener('appStateChange',s=>{if(s.isActive)setTimeout(pollIncoming,300)})).catch(()=>{})}catch(e){}}}
