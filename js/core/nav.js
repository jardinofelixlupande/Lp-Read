/* DMRead – Navegação: cada camada aberta (leitor, painel, imagem) é uma "camada".
   No APK o botão voltar do Android fecha a camada do topo (e na biblioteca pede um segundo toque para sair).
   No navegador usa o histórico, para o voltar do browser funcionar do mesmo modo. */
const isApp=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const Nav={st:[],skip:0,
  push(name,close){this.st.push({name,close});if(!isApp)history.pushState({dm:this.st.length},'')},
  has(name){return this.st.some(l=>l.name===name)},
  pop(name){const t=this.st[this.st.length-1];if(t&&t.name===name){this.st.pop();if(!isApp){this.skip++;history.back()}}},
  closeTop(){const l=this.st.pop();if(l)l.close();return !!l},
  back(){if(isApp)this.closeTop();else if(this.st.length)history.back()}};
if(isApp){let last=0;try{const A=Capacitor.Plugins.App;
  A.addListener('backButton',()=>{if(Nav.closeTop())return;if(Date.now()-last<2000)A.exitApp();else{last=Date.now();toast('Toque novamente para sair')}})}catch(e){}}
else addEventListener('popstate',()=>{if(Nav.skip){Nav.skip--;return}Nav.closeTop()});
