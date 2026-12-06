/* DMRead – Inicialização */
apply();renderLib();loadDict();
$("#cfgl").onclick=()=>openSheet("#sh");
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(S.theme==="auto")apply()});
Cloud.init();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
