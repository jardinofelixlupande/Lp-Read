/* LPRead – Ponte nativa. Obtém os plugins do Capacitor SEM depender de um bundler.
   Numa página sem @capacitor/core, window.Capacitor tem nativePromise/addListener e Capacitor.Plugins.<nome> (gerado pelo código nativo),
   mas NÃO tem registerPlugin(). Por isso a ordem é: 1) Capacitor.Plugins  2) registerPlugin (se existir)  3) proxy próprio sobre nativePromise. */
const NativeInfo={};   // como cada plugin foi obtido (diagnóstico)
function nativePlugin(name){
  const C=window.Capacitor;if(!C||!(C.isNativePlatform&&C.isNativePlatform()))return null;
  try{if(C.Plugins&&C.Plugins[name]){NativeInfo[name]='Plugins';return C.Plugins[name]}}catch(e){}
  try{if(typeof C.registerPlugin==='function'){const p=C.registerPlugin(name);if(p){NativeInfo[name]='registerPlugin';return p}}}catch(e){}
  if(typeof C.nativePromise==='function'){NativeInfo[name]='nativePromise';
    return new Proxy({},{get:(_,m)=>m==='then'||typeof m!=='string'?undefined:m==='addListener'?(ev,cb)=>Promise.resolve(C.addListener(name,ev,cb)):o=>C.nativePromise(name,m,o||{})})}
  return null}
/* chamada ao plugin com tempo limite: a falta de resposta nunca deixa a interface pendurada */
const nativeCall=(p,m,o,ms=8000)=>tmo(Promise.resolve().then(()=>p[m](o||{})),ms,'timeout');
