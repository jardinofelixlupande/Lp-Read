/* DMRead – Rede de segurança: regista os erros e só avisa quando algo foi mesmo notado pelo utilizador.
   Nada de avisos no arranque nem por falhas de rede ou de plugins em segundo plano. */
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...n){while(this.firstChild)this.removeChild(this.firstChild);this.append(...n)};
const guardT0=Date.now();let guardAt=0;
const quiet=m=>/not implemented|Failed to fetch|NetworkError|network|offline|dynamically imported|ResizeObserver|timeout|AbortError|Script error/i.test(m||'');
addEventListener('error',e=>{console.error(e.error||e.message);if(quiet(e.message)||Date.now()-guardT0<8000||Date.now()-guardAt<6000)return;guardAt=Date.now();toast('Algo correu mal. Se se repetir, fecha e abre o app.',4000)});
addEventListener('unhandledrejection',e=>{console.error(e.reason)});
