/* DMRead – Rede: pedidos com tempo limite e mensagens curtas. Não depende de navigator.onLine (pouco fiável no WebView): tenta e classifica o erro. */
const netErr=e=>e&&(e.name==='AbortError'||e.name==='TimeoutError')?'Sem resposta do servidor.':e&&e.code==='http'?'Serviço indisponível.':'Sem ligação à internet.';
async function fetchT(url,o={},ms=10000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{...o,signal:c.signal})}finally{clearTimeout(t)}}
const tmo=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error(msg||'O processamento demorou demasiado.'),{name:'TimeoutError'})),ms))]);
