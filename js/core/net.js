/* LPRead – Rede: pedidos com tempo limite e mensagens curtas. Não depende de navigator.onLine (pouco fiável no WebView): tenta e classifica o erro. */
const netErr=e=>e&&(e.name==='AbortError'||e.name==='TimeoutError')?'Sem resposta do servidor.':e&&e.code==='http'?'Serviço indisponível.':(typeof navigator!=='undefined'&&navigator.onLine===false)?'Sem ligação à internet.':'Não foi possível contactar o servidor.';
async function fetchT(url,o={},ms=10000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{...o,signal:c.signal})}finally{clearTimeout(t)}}
const tmo=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error(msg||'O processamento demorou demasiado.'),{name:'TimeoutError'})),ms))]);
/* pedido GET com plano B nativo: se o WebView falhar (rede/CORS) e existir o plugin CapacitorHttp, repete por HTTP nativo.
   (O patch global de fetch/XHR do CapacitorHttp está desligado em capacitor.config.json porque interfere com o Firebase.) */
async function fetchN(url,o={},ms=10000){
  try{return await fetchT(url,o,ms)}
  catch(e){if(e&&(e.name==='AbortError'||e.name==='TimeoutError'))throw e;
    const H=typeof nativePlugin==='function'&&nativePlugin('CapacitorHttp');if(!H||!H.get)throw e;
    const r=await tmo(H.get({url,headers:o.headers||{},readTimeout:ms,connectTimeout:ms}),ms+2000,'timeout'),
      body=r.data==null?'':typeof r.data==='string'?r.data:JSON.stringify(r.data);
    return new Response(r.status===204?null:body,{status:r.status,headers:r.headers||{}})}}
