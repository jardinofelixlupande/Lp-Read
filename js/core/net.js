/* DMRead – Rede: pedidos com tempo limite e erros explicados em português */
const netErr=e=>!navigator.onLine?'Sem ligação à internet.':e&&(e.name==='AbortError'||e.name==='TimeoutError')?'A ligação demorou demasiado.':e&&e.code==='http'?'O serviço respondeu com erro.':'Não foi possível contactar o servidor.';
async function fetchT(url,o={},ms=10000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{...o,signal:c.signal})}finally{clearTimeout(t)}}
const tmo=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error(msg||'O processamento demorou demasiado.'),{name:'TimeoutError'})),ms))]);
