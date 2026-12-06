/* DMRead – Inicialização */
apply();renderLib();loadDict();
$("#cfgl").onclick=()=>openSheet("#sh");
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(S.theme==="auto")apply()});
addEventListener("resize",insets);addEventListener("load",insets);addEventListener("orientationchange",()=>setTimeout(insets,300));
[100,400,1000,2500].forEach(t=>setTimeout(insets,t));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)insets()});if(window.visualViewport)visualViewport.addEventListener("resize",insets);
Cloud.init();
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
