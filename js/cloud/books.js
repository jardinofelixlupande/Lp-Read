/* LPRead – Livros na nuvem: formato compacto, compressão e verificação. Só vai TEXTO processado: nunca o PDF, imagens, capas ou binários.
   Formato v2: JSON {v,n,b:[{k:'p',t} | {k:'h',t,lv} | {k:'f',n,lb}]} → gzip (se reduzir mesmo o tamanho) → partes de ≤ PART bytes (campo Bytes do Firestore).
   Os blocos de figura vão como marcador (sem imagem) para os índices dos blocos, trechos, notas e posição continuarem válidos. */
const cerr=(k,msg,retry)=>Object.assign(new Error(msg),{cloud:{k,msg,retry:!!retry}});
const Pack={VER:2,PART:786432,MAXPARTS:8,MAXRAW:24e6,
  /* só o necessário para reconstruir o livro (sem 'src' das imagens) */
  strip(blocks){return blocks.map(k=>k.k==='f'?(k.lb?{k:'f',n:k.n,lb:k.lb}:{k:'f',n:k.n}):k.k==='h'?(k.m?{k:'h',t:k.t,lv:k.lv||2,m:1}:{k:'h',t:k.t,lv:k.lv||2}):{k:'p',t:k.t})},
  canon(blocks){return JSON.stringify({v:Pack.VER,n:blocks.length,b:Pack.strip(blocks)})},
  async sha(text){if(window.crypto&&crypto.subtle){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')}
    return 'f'+hashStr(text)+hashStr(text.length+text.slice(0,64))},
  async pipe(u8,Stream,kind){const s=new Stream(kind),w=s.writable.getWriter();w.write(u8).catch(()=>{});w.close().catch(()=>{});return new Uint8Array(await new Response(s.readable).arrayBuffer())},
  /* devolve {h,n,e,raw,z,parts[]}: h = SHA-256 do conteúdo (deteta alterações), e = 'gz' ou 'js' (sem compressão), z = bytes a enviar */
  async pack(b){const json=Pack.canon(b.blocks);if(json.length>Pack.MAXRAW)throw cerr('size','«'+cleanTitle(b.title)+'» é grande demais para a nuvem.',false);
    const raw=new TextEncoder().encode(json),h=await Pack.sha(json);let data=raw,e='js';
    if(typeof CompressionStream==='function'){try{const z=await Pack.pipe(raw,CompressionStream,'gzip');if(z.length<raw.length*.9){data=z;e='gz'}}catch(x){}}
    const parts=[];for(let o=0;o<data.length;o+=Pack.PART)parts.push(data.subarray(o,o+Pack.PART));
    if(parts.length>Pack.MAXPARTS)throw cerr('size','«'+cleanTitle(b.title)+'» é grande demais para a nuvem.',false);
    return {h,n:b.blocks.length,e,raw:raw.length,z:data.length,parts}},
  /* inverso de pack(): junta, descomprime, confirma o hash e o número de blocos e devolve os blocos para o leitor */
  async unpack(parts,e,h,n){const bad=()=>cerr('integrity','Os dados do livro na nuvem estão incompletos ou corrompidos.',false);
    try{let len=0;parts.forEach(p=>len+=p.length);let u8=new Uint8Array(len),o=0;parts.forEach(p=>{u8.set(p,o);o+=p.length});
      if(e==='gz'){if(typeof DecompressionStream!=='function')throw cerr('sdk','Este aparelho não consegue descomprimir o livro.',false);u8=await Pack.pipe(u8,DecompressionStream,'gzip')}
      const json=new TextDecoder().decode(u8);
      if(h&&(h[0]==='f'||(window.crypto&&crypto.subtle))&&(await Pack.sha(json))!==h)throw bad();
      const v=JSON.parse(json);if(!v||!Array.isArray(v.b)||(n&&v.b.length!==n))throw bad();
      return v.b.map(x=>x.k==='f'?{k:'f',src:'',n:x.n,lb:x.lb}:x.k==='h'?{k:'h',t:x.t,lv:x.lv,...(x.m?{m:1}:{})}:{k:'p',t:x.t,lv:0})}
    catch(x){throw x&&x.cloud?x:bad()}}};   // qualquer falha ao descomprimir/ler = integridade (nunca "sem internet")
const partId=(key,i)=>key+'__'+String(i).padStart(4,'0');
