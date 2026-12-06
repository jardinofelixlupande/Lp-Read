/* DMRead – Navegação: cada camada aberta (leitor, painel, imagem) ocupa uma entrada do histórico.
   O botão voltar do Android (ou do navegador) fecha sempre a camada do topo; na biblioteca sai do app. */
const Nav={st:[],skip:0,
  push(name,close){this.st.push({name,close});history.pushState({dm:this.st.length},'')},
  has(name){return this.st.some(l=>l.name===name)},
  pop(name){const t=this.st[this.st.length-1];if(t&&t.name===name){this.st.pop();this.skip++;history.back()}},
  back(){if(this.st.length)history.back()}};
addEventListener('popstate',()=>{if(Nav.skip){Nav.skip--;return}const l=Nav.st.pop();if(l)l.close()});
