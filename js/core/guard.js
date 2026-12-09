/* DMRead – Rede de segurança: um erro inesperado nunca deixa o utilizador sem explicação */
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...n){while(this.firstChild)this.removeChild(this.firstChild);this.append(...n)};
let guardAt=0;
const guardShow=m=>{if(Date.now()-guardAt<4000)return;guardAt=Date.now();toast('Algo correu mal. '+m,4500)};
addEventListener('error',e=>{console.error(e.error||e.message);guardShow('Se se repetir, feche e abra o app.')});
addEventListener('unhandledrejection',e=>{console.error(e.reason);guardShow('Tente de novo.')});
