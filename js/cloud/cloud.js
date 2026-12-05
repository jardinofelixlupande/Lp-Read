/* LPRead – Nuvem (esboço). Ligue ao Firebase quando hospedar o app.
   Estrutura: Auth (login Google) · Firestore users/{uid}/books/{id} (progresso, favoritos) · Storage users/{uid}/books/{id}.json (conteúdo) */
const Cloud={
  on:false,user:null,
  async init(){/* TODO: carregar SDK do Firebase e firebase.initializeApp(window.FIREBASE_CONFIG) */},
  async signIn(){/* TODO: login com Google */},
  async pushState(book){/* TODO: salvar {pos,n,fav,t} no Firestore */},
  async pushBook(book){/* TODO: enviar book.blocks ao Storage */},
  async pullList(){return[]},
  async pullBook(id){return null}
};
