# LPRead – Teu livro. Teu jeito

Leitor de PDF que transforma o livro em texto corrido, com fonte, tema, páginas, busca, favoritos, notas e imagens recortadas.
Funciona sem internet. A conta (Firebase) é opcional e serve para sincronizar entre aparelhos.

> **LPRead** é o novo nome do DMRead. O identificador da app Android (`app.dmread.reader`), a base de dados local, as contas e os backups mantêm-se,
> por isso a nova versão **atualiza por cima** da instalação anterior sem perder nada e os backups DMRead continuam a importar-se.

## Estrutura
```
index.html            página principal
manifest.webmanifest  nome, cores e ícones (instalação como app)
sw.js                 funcionamento offline (aumente V a cada nova versão)
css/app.css           estilos e temas
js/core/              estado, rede, ponte nativa (native.js), atualizações
js/storage/           IndexedDB, modelo de dados (model.js: trechos, ids, fusão), backups
js/library/           biblioteca e início
js/importer/          PDF → blocos; receção de PDFs enviados por outras apps (incoming.js)
js/reader/            leitor, anotações, navegação, dicionário, zoom de imagem
js/cloud/             conta e sincronização (cloud.js), livros na nuvem (books.js), interface (account.js)
android-src/          código nativo Android (receção de PDFs, atualizador)
scripts/              preparação do projeto Android (android-setup.py)
firebase/             regras do Firestore/Storage, configuração e testes das regras
tests/                testes (ver tests/README.md)
docs/                 auditoria técnica desta versão
```
Os scripts são carregados em ordem pelo `index.html` e partilham o mesmo escopo.

## Novidades da 1.3.0 (resumo; detalhe em `docs/AUDITORIA-LPREAD.md`)
* **PDFs de outras apps** ("Abrir com" e "Partilhar"): corrigida a ligação ao plugin nativo; o estado em ⋮ faz uma chamada real ao plugin.
* **Favoritos**: uma seleção contínua, mesmo atravessando parágrafos, é **um** favorito (guarda início, fim e o texto com as quebras de parágrafo).
* **Sincronização**: diagnóstico real da ligação, erros distintos (sem internet, servidor, sessão, permissões, tempo, quota), fila persistente de alterações,
  repetição automática com espera crescente, uma sincronização de cada vez, estado verdadeiro ("Sincronizado" só sem pendências).
* **Livros na nuvem**: até **5** por conta, escolhidos em Conta → *Livros na nuvem*. Só vai o texto processado (comprimido), nunca o PDF, imagens ou capa.
  O limite é imposto no servidor (regras do Firestore) e por transação. Livros já enviados por versões anteriores **não são apagados**.
* **Sincronização de definições, vocabulário, trechos, notas, marcadores e posição** com fusão entre aparelhos (o mais recente de cada item vence; apagar propaga).

## Firebase (conta e sincronização)
1. Projeto Firebase com **Authentication → E-mail/palavra-passe** e **Firestore** (modo produção). O app **não usa o Storage**.
2. `firebase/firebase-config.js` já tem os identificadores públicos do projeto `lpread`.
3. **Publicar as regras** `firebase/firestore.rules` (Consola → Firestore → Regras → colar → Publicar). É isto que impõe, no servidor, o máximo de 5 livros e os limites de tamanho.
   Publique-as **antes ou ao mesmo tempo** que a nova versão. Versões antigas do app deixam de conseguir enviar livros (o limite aplica-se-lhes também); definições e trechos continuam a funcionar.
4. Teste as regras no emulador antes de confiar nelas: `firebase/tests/firestore.rules.test.js` (instruções no cabeçalho). **Não foram executadas** no ambiente onde esta versão foi preparada.
5. Em Authentication → Settings → Authorized domains deve constar `localhost` (já vem por defeito). Se aparecer "A chave do Firebase recusou este pedido",
   confirme em Google Cloud → Credenciais que a chave não está restrita a outros sites.

### Estrutura no Firestore (`users/{uid}/…`)
| Caminho | Conteúdo | Quando é escrito |
|---|---|---|
| `meta/settings` | tema, fonte, tamanho, espaçamento, margens, cor, alinhamento, modo, vocabulário (+ datas por chave) | ao alterar uma definição (≥ 8 s depois) |
| `meta/cloud` | registo dos livros na nuvem: mapa com **no máximo 5** livros (título, hash, partes, estado) | ao ligar/desligar um livro |
| `data/{livro}` | trechos, notas, marcadores, posição de leitura de um livro | ao alterar (6 s depois); só a posição: ao fechar o livro ou ≤ 1 vez em 2 min |
| `parts/{livro}__000N` | texto do livro, comprimido (gzip) em partes ≤ 768 KiB, campo binário | uma vez por livro escolhido |
| `books/{livro}` | formato antigo (só leitura/remoção; migrado para `meta/cloud`) | nunca |

### Quotas do plano gratuito (Spark) – o app poupa, mas **não é ilimitado**
Valores de referência (confirme na consola, a Google pode alterá-los): 50 000 leituras, 20 000 escritas e 20 000 remoções por dia; 1 GiB armazenado; 10 GiB/mês de saída.
Consumo medido nos testes: sincronização sem alterações = **2 leituras, 0 escritas**; alterar uma definição = **1 escrita**; enviar um livro pequeno = 3 escritas;
descarregar = 1 leitura por parte (um livro típico tem 1 parte). Um livro de 3000 blocos (1,8 MB com imagens) ocupa ≈ 320 KB. No máximo 5 livros × 8 partes × 800 KB por conta.
Se a quota diária se esgotar, o app mostra "Limite diário gratuito da nuvem atingido" e tenta de novo mais tarde, sem perder alterações.

## Receção de PDFs no Android
Em ⋮ (menu), no rodapé, lê-se por exemplo `PDF externo: ativo · assinatura A1B2C3D4`: o app fez uma chamada real ao plugin nativo.
Mensagens possíveis: `indisponível (plugin nativo não registado)` = o APK foi compilado sem o código de `android-src/` (recompile com o workflow);
`indisponível (sem resposta do plugin)`; `indisponível (ponte nativa ausente)` = a página não está dentro do Capacitor.
O ficheiro recebido é copiado para a cache, importado pelo fluxo normal (com deteção de duplicados) e **sempre apagado** no fim (sucesso, erro ou cancelamento).

## Publicar pelo telemóvel (PWA)
O app precisa de HTTPS para instalar: Netlify Drop ou GitHub Pages. Depois, no Chrome: menu → **Instalar app**. Abra uma vez com internet para o modo offline funcionar.
Ao mudar qualquer ficheiro, aumente `V` em `sw.js`.

## Gerar o APK (GitHub Actions)
1. Suba o projeto completo (incluindo `package.json`, `capacitor.config.json`, `android-src/`, `android-res/`, `scripts/` e `.github/workflows/apk.yml`).
2. Em Settings → Secrets and variables → Actions crie o segredo `KEYSTORE_B64` com a chave de assinatura **que já usa** (base64). Sem a mesma chave o Android recusa atualizar por cima.
3. Actions → *Gerar APK* → Run workflow. O APK (`LPRead.apk`) fica em Releases; a app antiga oferece "Atualizar" ao detetar o novo *release*.
4. O workflow tem também um job `testes` (modelo de dados e código nativo contra stubs). O APK **só fica validado** quando o Gradle compila e o app é instalado e experimentado num aparelho.

Não altere `appId` em `capacitor.config.json`: mudá-lo cria uma app nova, sem os dados nem a possibilidade de atualizar por cima.

## Backups
⋮ → Exportar/Importar. Os backups novos chamam-se `lpread-backup-AAAA-MM-DD.json`; os `dmread-backup-*.json` antigos importam-se na mesma.
A importação **funde** os dados com os do aparelho (nunca substitui trechos ou posições mais recentes nem livros já existentes).
